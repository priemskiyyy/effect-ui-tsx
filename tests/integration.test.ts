import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import test from "node:test"
import { setTimeout as wait } from "node:timers/promises"
import { build } from "esbuild"
import { GlobalRegistrator } from "@happy-dom/global-registrator"
import type { FilterField as ExampleFilter } from "../examples/filter-field/module"
import { Effect } from "effect"
import { BrowserHost } from "@effect/ui/html"
import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/esbuild"

test("the public module and standalone controller load, and DOM events update the real Effect UI model", async (t) => {
  const directory = mkdtempSync(join(process.cwd(), ".integration-"))
  t.after(() => rmSync(directory, { recursive: true, force: true }))
  const compile = async (source: string, file: string, feature: string) => {
    const outfile = join(directory, file + ".mjs")
    await build({
      stdin: { contents: source, resolveDir: process.cwd() },
      outfile,
      format: "esm",
      bundle: true,
      platform: "node",
      packages: "external",
      plugins: [effectUiTsx([feature])],
    })
    return import(pathToFileURL(outfile).href)
  }
  const copyFilter = (feature: string) =>
    cpSync("examples/filter-field", feature, {
      recursive: true,
      filter: (path) => !path.endsWith(".effect-ui.ts"),
    })
  const standaloneRoot = join(directory, "standalone-feature")
  copyFilter(standaloneRoot)
  const standalone = await compile(
    "export { filterController } from " +
      JSON.stringify(join(standaloneRoot, "controller/filterController")),
    "standalone",
    standaloneRoot,
  )
  assert.deepEqual(
    standalone.filterController.operations.changeText.update(
      { text: "" },
      { value: "alone" },
      { placeholder: "" },
    ),
    { text: "alone" },
  )
  const loadModes = async () => {
    const components: (typeof ExampleFilter)[] = []
    for (const mode of ["discover", "controller", "controllerAndView"]) {
      const feature = join(directory, mode)
      copyFilter(feature)
      if (mode !== "discover") {
        mkdirSync(join(feature, "logic"))
        const custom = join(feature, "logic/selected.ts")
        cpSync(join(feature, "controller/filterController.ts"), custom)
        rmSync(join(feature, "controller/filterController.ts"))
        const includesView = mode === "controllerAndView"
        const viewImport = includesView ? 'import { Compact as view } from "./compact"' : ""
        if (includesView) {
          const ordinary = join(feature, "view/FilterFieldView.tsx")
          writeFileSync(
            join(feature, "compact.tsx"),
            readFileSync(ordinary, "utf8")
              .replace("../module", "./module")
              .replace("FilterFieldView", "Compact"),
          )
          rmSync(ordinary)
        }
        writeFileSync(
          join(feature, "module.ts"),
          `import { module } from "effect-ui-tsx"
          import { filterController as controller } from "./logic/selected"
          ${viewImport}
          module({name:"FilterField", controller${includesView ? ", view" : ""}})`,
        )
      }
      const source = "export { FilterField } from " + JSON.stringify(join(feature, "module"))
      components.push((await compile(source, mode, feature)).FilterField)
    }
    return components
  }
  const components = await loadModes()
  const project = join(directory, "tsconfig.json")
  writeFileSync(
    project,
    JSON.stringify({ extends: "../tsconfig.json", include: ["**/*.ts", "**/*.tsx"] }),
  )
  const types = spawnSync(
    process.execPath,
    ["node_modules/typescript-check/bin/tsc", "-p", project],
    { encoding: "utf8" },
  )
  assert.equal(types.status, 0, types.stdout + types.stderr)
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = window.document.createElement("main")
  window.document.body.append(container)
  async function until(check: () => unknown) {
    const deadline = Date.now() + 3000
    while (!check()) {
      assert.ok(Date.now() < deadline, "DOM commit did not arrive: " + container.innerHTML)
      await wait(5)
    }
  }
  for (const FilterField of components) {
    await Effect.runPromise(
      Effect.scoped(
        Effect.gen(function* () {
          const root = yield* BrowserHost.mountEffect(
            FilterField,
            { placeholder: "Filter" },
            container,
          )
          yield* Effect.promise(() => until(() => container.querySelector("input")))
          const input = container.querySelector("input")
          const button = container.querySelector("button")
          assert.ok(input && button)
          assert.equal(button.disabled, true)
          input.value = "needle"
          input.dispatchEvent(new window.Event("input", { bubbles: true }))
          yield* Effect.promise(() => until(() => !button.disabled))
          assert.deepEqual(root.model(), { text: "needle" })
          button.click()
          yield* Effect.promise(() => until(() => input.value === ""))
          assert.equal(button.disabled, true)
          assert.deepEqual(root.model(), { text: "" })
        }),
      ),
    )
  }
})
