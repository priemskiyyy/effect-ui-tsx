import assert from "node:assert/strict"
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"
import test, { type TestContext } from "node:test"
import { setTimeout as delay } from "node:timers/promises"
import { discoverFeatures } from "../packages/compiler/dist/feature/discover.js"
import { effectUiTsx as forEsbuild } from "@priemskiyyy/effect-ui-tsx-compiler/esbuild"
import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/vite"
import { build as esbuild } from "esbuild"
import { build, createLogger, createServer } from "vite"

// A small project: one feature in a folder, and an entry that imports its module.
function project(t: TestContext) {
  const dir = mkdtempSync(join(process.cwd(), "vite-test-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const root = join(dir, "src/filter")
  cpSync("examples/filter-field", root, {
    recursive: true,
    filter: (path) => !path.endsWith(".effect-ui.ts"),
  })
  const entry = join(dir, "src/entry.ts")
  writeFileSync(entry, 'export { FilterField } from "./filter/module"')
  return {
    dir,
    root,
    entry,
    view: join(root, "view/FilterFieldView.tsx"),
    controller: join(root, "controller/filterController.ts"),
    companion: join(root, "controller/filterController.effect-ui.ts"),
  }
}
const library = (entry: string) => ({
  write: false,
  lib: { entry, formats: ["es" as const] },
  rollupOptions: { external: [/^effect/, /^@effect/] },
})
async function until(check: () => unknown) {
  const deadline = Date.now() + 8000
  while (!check()) {
    assert.ok(Date.now() < deadline, "Timed out waiting for the Vite plugin")
    await delay(30)
  }
}

test("features are found by their declaration, not by a file name alone", (t) => {
  const { dir, root } = project(t)
  // A module.ts that declares nothing, one in build output and one in a hidden folder.
  mkdirSync(join(dir, "src/other"))
  writeFileSync(join(dir, "src/other/module.ts"), "export const unrelated = 1")
  for (const ignored of ["dist/copy", ".cache/copy"]) {
    mkdirSync(join(dir, ignored), { recursive: true })
    cpSync(join(root, "module.ts"), join(dir, ignored, "module.ts"))
  }
  // A declaration may import module under another name.
  mkdirSync(join(dir, "src/aliased"))
  writeFileSync(
    join(dir, "src/aliased/module.ts"),
    'import { model, module as feature } from "effect-ui-tsx"\nfeature({ name: "Aliased" })',
  )
  assert.deepEqual(discoverFeatures(dir), [join(dir, "src/aliased"), root])
})

test("a Vite build finds, compiles and bundles a feature with no configuration", async (t) => {
  const { dir, entry, companion } = project(t)
  const result = await build({
    root: dir,
    configFile: false,
    logLevel: "silent",
    plugins: [effectUiTsx()],
    build: library(entry),
  })
  const [{ output }] = [result].flat() as unknown as [{ output: [{ code: string }] }]
  assert.match(output[0].code, /FilterField/)
  assert.match(output[0].code, /effect-ui-tsx\/jsx-runtime/)
  assert.ok(existsSync(companion))
  // esbuild finds the same feature when it is given none.
  const bundled = await esbuild({
    entryPoints: [entry],
    absWorkingDir: dir,
    bundle: true,
    write: false,
    format: "esm",
    packages: "external",
    plugins: [forEsbuild()],
  })
  assert.match(bundled.outputFiles[0]?.text ?? "", /FilterField/)
})

test("a Vite build reports a mistake in a feature, with its position when it has one", async (t) => {
  const { dir, entry, view, controller } = project(t)
  // The project names its feature and sets its own extensions, which stay behind the generated one.
  const run = () =>
    build({
      root: dir,
      configFile: false,
      logLevel: "silent",
      resolve: { extensions: [".ts", ".tsx", ".js"] },
      plugins: [effectUiTsx({ features: ["src/filter"] })],
      build: library(entry),
    })
  const source = readFileSync(controller, "utf8")
  writeFileSync(controller, source.replace("clear:", "match:"))
  const line = source.split("\n").findIndex((text) => text.includes("clear:")) + 1
  await assert.rejects(run(), (error: Error) => {
    // Vite prints the plugin, the authored file and the position ahead of the message.
    // Vite and TypeScript write a path with forward slashes, on Windows too.
    assert.ok(
      error.message
        .replaceAll("\\", "/")
        .includes(`[plugin effect-ui-tsx] ${controller.replaceAll("\\", "/")}:${line}:`),
      error.message,
    )
    assert.match(error.message, /\[EUI102\] Action "match" is reserved by Effect UI/)
    return true
  })
  writeFileSync(controller, source)
  rmSync(view)
  await assert.rejects(run(), /Missing view/)
})

test("the Vite dev server recompiles a feature when one of its files changes", async (t) => {
  const { dir, view, controller, companion } = project(t)
  const errors: string[] = []
  const server = await createServer({
    root: dir,
    configFile: false,
    server: { middlewareMode: true, ws: false },
    appType: "custom",
    customLogger: { ...createLogger("silent"), error: (message) => errors.push(message) },
    plugins: [effectUiTsx()],
  })
  t.after(() => server.close())
  // Compiling once is what Vite does before it serves the first module.
  await server.environments.client.pluginContainer.buildStart()
  assert.match(readFileSync(companion, "utf8"), /changeText:/)
  writeFileSync(controller, readFileSync(controller, "utf8").replace("changeText:", "typeText:"))
  await until(() => readFileSync(companion, "utf8").includes("typeText:"))
  // A broken feature is logged, and the server keeps running.
  rmSync(view)
  await until(() => errors.some((message) => message.includes("Missing view")))
})
