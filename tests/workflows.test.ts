import assert from "node:assert/strict"
import { once } from "node:events"
import ts from "typescript"
import { spawn, spawnSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import test, { type TestContext } from "node:test"
import { setTimeout as delay } from "node:timers/promises"
import { build, context, type BuildResult } from "esbuild"
import { NodeFileSystem } from "@effect/platform-node"
import { Deferred, Effect, FileSystem, PlatformError } from "effect"
import {
  compileFeature,
  compileFeatureEffect,
  InvalidSourceException,
} from "@priemskiyyy/effect-ui-tsx-compiler"
import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/esbuild"
import { diagnostics } from "../packages/compiler/dist/source/diagnostics.js"
import { featureWatcher } from "../packages/compiler/dist/watch/watcher.js"
import { GlobalRegistrator } from "@happy-dom/global-registrator"
import { BrowserHost } from "@effect/ui/html"
import type { Preferences as ExamplePreferences } from "../examples/preferences/module"
import type { FilterField as ExampleFilter } from "../examples/filter-field/module"

function fixture(t: TestContext) {
  const dir = mkdtempSync(join(process.cwd(), ".review-test-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const root = join(dir, "filter")
  cpSync("examples/filter-field", root, {
    recursive: true,
    filter: (path) => !path.endsWith(".effect-ui.ts") && !path.includes(".effect-ui-"),
  })
  return {
    root,
    dir,
    controller: join(root, "controller/filterController.ts"),
    view: join(root, "view/FilterFieldView.tsx"),
    output: join(root, "module.effect-ui.ts"),
    companion: join(root, "controller/filterController.effect-ui.ts"),
  }
}
async function until(check: () => unknown) {
  const deadline = Date.now() + 8000
  while (!check()) {
    assert.ok(Date.now() < deadline, "Timed out waiting for a feature update")
    await delay(30)
  }
}

test("the feature lock serializes source snapshots across concurrent writers", async (t) => {
  const { root, controller, companion } = fixture(t)
  const started = Deferred.makeUnsafe<undefined>()
  const resume = Deferred.makeUnsafe<undefined>()
  const first = Effect.runPromise(
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      return yield* compileFeatureEffect(root).pipe(
        Effect.provideService(FileSystem.FileSystem, {
          ...fs,
          makeDirectory: (...args) =>
            Effect.gen(function* () {
              yield* Deferred.succeed(started, undefined)
              yield* Deferred.await(resume)
              return yield* fs.makeDirectory(...args)
            }),
        }),
      )
    }).pipe(Effect.provide(NodeFileSystem.layer)),
  )
  await Effect.runPromise(Deferred.await(started))
  try {
    writeFileSync(controller, readFileSync(controller, "utf8").replace("changeText:", "updated:"))
    await compileFeature(root)
  } finally {
    Effect.runSync(Deferred.succeed(resume, undefined))
  }
  await first
  assert.match(readFileSync(companion, "utf8"), /updated:/)
})

test("colliding output paths, reserved actions and default exports report authored files", async (t) => {
  const { root, controller, view, output } = fixture(t)
  const model = join(root, "model/model.ts")
  writeFileSync(model, readFileSync(model, "utf8").replace("filterModel", "controller"))
  const sameLine = readFileSync(controller, "utf8").replace('"../module"\n\n', '"../module"; ')
  writeFileSync(controller, sameLine)
  const generated = await compileFeature(root)
  assert.match(readFileSync(generated.outputs[0], "utf8"), /controller as featureModel/)
  assert.match(readFileSync(generated.outputs[1], "utf8"), /bindings.effect-ui"; export/)
  const original = readFileSync(output, "utf8")
  writeFileSync(controller, sameLine.replace("changeText:", "match:"))
  await assert.rejects(compileFeature(root), (error) => {
    assert.ok(error instanceof InvalidSourceException)
    assert.equal(error.code, "EUI102")
    // Every code the compiler reports is described in its diagnostics table.
    assert.ok(error.code in diagnostics)
    // esbuild writes a path with forward slashes, on Windows too.
    assert.equal(error.location.file.replaceAll("\\", "/"), controller.replaceAll("\\", "/"))
    assert.ok(error.location.lineText.slice(error.location.column).startsWith("match"))
    return true
  })
  writeFileSync(controller, sameLine)
  const validView = readFileSync(view, "utf8")
  writeFileSync(view, "\nexport default function FilterFieldView() { return <div/> }")
  await assert.rejects(compileFeature(root), /FilterFieldView.tsx:2:1 \[EUI103\]/)
  writeFileSync(view, validView)
  writeFileSync(join(root, "bindings.ts"), sameLine.replace("../module", "./module"))
  writeFileSync(
    join(root, "module.ts"),
    'import {module} from "effect-ui-tsx"; import {filterController as controller} from "./bindings"; module({name:"FilterField",controller})',
  )
  const relocated = await compileFeature(root)
  assert.equal(new Set(relocated.outputs).size, 3)
  const project = join(root, "tsconfig.json")
  writeFileSync(
    project,
    JSON.stringify({
      extends: join(process.cwd(), "tsconfig.json"),
      include: ["**/*.ts", "**/*.tsx"],
    }),
  )
  const check = spawnSync(
    process.execPath,
    ["node_modules/typescript-check/bin/tsc", "-p", project],
    { encoding: "utf8" },
  )
  assert.equal(check.status, 0, check.stdout + check.stderr)
  const factory = relocated.outputs[0]
  writeFileSync(
    join(root, "module.ts"),
    'import {module} from "effect-ui-tsx"; module({name:"FilterField"})',
  )
  await compileFeature(root)
  assert.equal(existsSync(factory), false)
  assert.equal(readFileSync(output, "utf8"), original)
  writeFileSync(
    join(root, "module.ts"),
    'import { module } from "effect-ui-tsx"; import {filterController as selected, controller} from "./module"; module({name:"FilterField",controller:selected}); export const filterController=controller().actions(({set})=>({changeText:set("text")}))',
  )
  await assert.rejects(compileFeature(root), /collides with a generated module/)
  assert.equal(readFileSync(output, "utf8"), original)
})

test("feature cache reuses stable compilations, repairs missing outputs and notices controller renames", async (t) => {
  const { root, output, controller } = fixture(t)
  const watcher = featureWatcher(root)
  const refresh = () => Effect.runPromise(watcher.pipe(Effect.provide(NodeFileSystem.layer)))
  mkdirSync(join(root, ".effect-ui-tsx.lock"))
  const busy = await refresh()
  assert.equal(busy._tag, "Failed")
  assert.equal(await refresh(), busy)
  rmSync(join(root, ".effect-ui-tsx.lock"), { recursive: true })
  assert.equal((await refresh())._tag, "Ready")
  const racing = featureWatcher(root)
  const released = await Effect.runPromise(
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      return yield* racing.pipe(
        Effect.provideService(FileSystem.FileSystem, {
          ...fs,
          makeDirectory: (path) =>
            Effect.fail(
              PlatformError.systemError({
                _tag: "AlreadyExists",
                module: "FileSystem",
                method: "makeDirectory",
                pathOrDescriptor: path,
              }),
            ),
        }),
      )
    }).pipe(Effect.provide(NodeFileSystem.layer)),
  )
  assert.equal(released._tag, "Failed")
  assert.equal(
    (await Effect.runPromise(racing.pipe(Effect.provide(NodeFileSystem.layer))))._tag,
    "Ready",
  )
  const stable = await refresh()
  assert.equal(await refresh(), stable)
  renameSync(controller, join(root, "controller/renamedController.ts"))
  await refresh()
  assert.match(readFileSync(output, "utf8"), /renamedController/)
  rmSync(output)
  await refresh()
  assert.ok(existsSync(output))
})

test("real esbuild watch recovers from a missing view and reports positioned syntax errors", async (t) => {
  const { root, dir, view, controller } = fixture(t)
  const source = readFileSync(view, "utf8")
  rmSync(view)
  const results: BuildResult[] = []
  const entry = join(dir, "entry.ts")
  writeFileSync(entry, 'export {FilterField} from "./filter/module"')
  const ctx = await context({
    entryPoints: [entry],
    write: false,
    bundle: true,
    logLevel: "silent",
    packages: "external",
    plugins: [
      effectUiTsx([root]),
      {
        name: "observe",
        setup(b) {
          b.onEnd((r) => {
            results.push(r)
          })
        },
      },
    ],
  })
  try {
    await ctx.watch()
    await until(() => results.some((r) => r.errors.some((e) => e.text.includes("Missing view"))))
    writeFileSync(view, source)
    await until(() => results.some((r) => r.errors.length === 0))
    const original = readFileSync(controller, "utf8")
    writeFileSync(controller, original.replace("clear:", "/* Ω */ match:"))
    await until(() =>
      results.some((r) =>
        r.errors.some(
          (e) => e.location?.file.endsWith("filterController.ts") && e.text.includes("EUI102"),
        ),
      ),
    )
    const location = results.at(-1)?.errors[0]?.location
    assert.ok(location)
    assert.equal(location.column, Buffer.byteLength(location.lineText.split("match:")[0]))
    writeFileSync(controller, original)
    await until(() => results.at(-1)?.errors.length === 0)
  } finally {
    await ctx.dispose()
  }
  rmSync(view)
  await assert.rejects(
    build({
      stdin: { contents: "export const other=1" },
      write: false,
      logLevel: "silent",
      plugins: [effectUiTsx([root])],
    }),
    /Missing view/,
  )
})

test("esbuild watches an unimported feature throughout failure, repair and subsequent edits", async (t) => {
  const { root, dir, view, controller } = fixture(t)
  const source = readFileSync(view, "utf8")
  rmSync(view)
  const shim = join(dir, "injected.ts")
  writeFileSync(shim, "export const injected = 123")
  const results: BuildResult[] = []
  const ctx = await context({
    stdin: { contents: "export const unrelated = injected", resolveDir: dir },
    bundle: true,
    write: false,
    format: "esm",
    logLevel: "silent",
    inject: [shim],
    plugins: [
      effectUiTsx([root]),
      {
        name: "observe",
        setup(build) {
          build.onEnd((result) => {
            results.push(result)
          })
        },
      },
    ],
  })
  try {
    await ctx.watch()
    await until(() => results.at(-1)?.errors.some((e) => e.text.includes("Missing view")))
    writeFileSync(view, source)
    await until(() => results.at(-1)?.errors.length === 0)
    const bundle = results.at(-1)?.outputFiles?.[0].text
    assert.ok(bundle)
    assert.ok(bundle.includes("123"))
    assert.ok(!bundle.includes("FilterField"))
    const original = readFileSync(controller, "utf8")
    writeFileSync(controller, original.replace("clear:", "match:"))
    await until(() => results.at(-1)?.errors.some((e) => e.text.includes("EUI102")))
    writeFileSync(controller, original)
    await until(() => results.at(-1)?.errors.length === 0)
  } finally {
    await ctx.dispose()
  }
})

function editorCompletions(root: string, controller: string, view: string) {
  const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile)
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd())
  const service = ts.createLanguageService({
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
    useCaseSensitiveFileNames: () => ts.sys.useCaseSensitiveFileNames,
    getCompilationSettings: () => options,
    getCurrentDirectory: () => root,
    getDefaultLibFileName: ts.getDefaultLibFilePath,
    getScriptFileNames: () => [controller, view],
    getScriptVersion: (path) =>
      String(statSync(path, { throwIfNoEntry: false, bigint: true })?.mtimeNs),
    getScriptSnapshot(path) {
      const text = ts.sys.readFile(path)
      return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text)
    },
  })
  return {
    service,
    names(file: string, marker: string) {
      const offset = readFileSync(file, "utf8").indexOf(marker)
      assert.ok(offset >= 0)
      return (
        service
          .getCompletionsAtPosition(file, offset + marker.length, {})
          ?.entries.map((e) => e.name) ?? []
      )
    },
  }
}
test("the editor watcher bootstraps, recovers, and updates inferred actions on save", async (t) => {
  const { root, view, controller, output, companion } = fixture(t)
  const source = readFileSync(view, "utf8")
  rmSync(view)
  const cli = new URL("../packages/compiler/dist/cli/cli.js", import.meta.url)
  const proc = spawn(process.execPath, [fileURLToPath(cli), "--watch", root], {
    stdio: ["ignore", "pipe", "pipe"],
  })
  const exited = once(proc, "exit")
  let diagnostics = "",
    log = ""
  proc.stderr.setEncoding("utf8").on("data", (s) => {
    diagnostics += s
  })
  proc.stdout.setEncoding("utf8").on("data", (s) => {
    log += s
  })
  try {
    await until(() => diagnostics.includes("Missing view"))
    writeFileSync(view, source)
    await until(() => log.includes("Generated FilterField"))
    const editor = editorCompletions(root, controller, view)
    t.after(() => editor.service.dispose())
    assert.ok(editor.names(controller, 'set("').includes("text"))
    assert.ok(editor.names(view, "action.").includes("clear"))
    const initial = statSync(output).mtimeMs
    await delay(500)
    assert.equal(statSync(output).mtimeMs, initial)
    writeFileSync(controller, readFileSync(controller, "utf8").replace("clear:", "clearField:"))
    await until(() => readFileSync(companion, "utf8").includes("clearField:"))
    // The module only connects the parts, so an action rename leaves it untouched.
    assert.equal(statSync(output).mtimeMs, initial)
    const actions = editor.names(view, "action.")
    assert.ok(actions.includes("clearField"))
    assert.ok(!actions.includes("clear"))
  } finally {
    proc.kill("SIGINT")
    await exited
  }
})

test("mixed application builds retain the host JSX runtime in production and development", async (t) => {
  const { root, dir } = fixture(t)
  for (const dev of [false, true]) {
    const result = await build({
      stdin: {
        contents:
          'export {FilterField} from "./filter/module"; export const Outside=()=> <section/>',
        resolveDir: dir,
        loader: "tsx",
      },
      bundle: true,
      format: "esm",
      write: false,
      jsx: "automatic",
      jsxDev: dev,
      jsxImportSource: "react",
      tsconfigRaw: {},
      packages: "external",
      plugins: [effectUiTsx([root])],
    })
    const suffix = dev ? "jsx-dev-runtime" : "jsx-runtime"
    const text = result.outputFiles[0].text
    assert.ok(text.includes('"react/' + suffix + '"'))
    assert.ok(text.includes('"effect-ui-tsx/' + suffix + '"'))
  }
  // A second TSX file inside the feature is a view of it too. One outside it is the application's.
  const { view } = fixture(t)
  const feature = join(view, "../..")
  writeFileSync(join(feature, "view/Hint.tsx"), "export const Hint = () => <small>hint</small>")
  writeFileSync(
    view,
    'import { Hint } from "./Hint"\n' +
      readFileSync(view, "utf8").replace("Filter items", "Filter items<Hint />"),
  )
  const outside = join(feature, "../outside.tsx")
  writeFileSync(outside, "export const Outside = () => <section />")
  const bundle = (contents: string) =>
    build({
      stdin: { contents, resolveDir: join(feature, ".."), loader: "ts" },
      bundle: true,
      format: "esm",
      write: false,
      jsx: "automatic",
      jsxImportSource: "react",
      tsconfigRaw: {},
      packages: "external",
      plugins: [effectUiTsx([feature])],
    }).then((result) => result.outputFiles[0]?.text ?? "")
  const alone = await bundle('export { FilterField } from "./filter/module"')
  assert.ok(alone.includes("<small>") === false && alone.includes('"small"'))
  assert.ok(!alone.includes("react/"), "a feature's own views never use the host runtime")
  assert.ok((await bundle('export { Outside } from "./outside"')).includes('"react/jsx-runtime"'))
})

test("features built by the plugin run on the browser host in development JSX", async (t) => {
  const { root, dir } = fixture(t)
  const preferences = join(dir, "preferences")
  cpSync("examples/preferences", preferences, {
    recursive: true,
    filter: (path) => !path.endsWith(".effect-ui.ts"),
  })
  const file = join(dir, "bundle.mjs")
  await build({
    stdin: {
      contents:
        'export {FilterField} from "./filter/module";export {Preferences} from "./preferences/module"',
      resolveDir: dir,
    },
    outfile: file,
    bundle: true,
    format: "esm",
    platform: "node",
    packages: "external",
    jsxDev: true,
    plugins: [effectUiTsx([root, preferences])],
  })
  const {
    FilterField,
    Preferences,
  }: { FilterField: typeof ExampleFilter; Preferences: typeof ExamplePreferences } = await import(
    pathToFileURL(file).href
  )
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  await Effect.runPromise(
    Effect.scoped(
      Effect.gen(function* () {
        const container = document.createElement("main")
        document.body.append(container)
        const instance = yield* BrowserHost.mountEffect(
          FilterField,
          { placeholder: "Find" },
          container,
        )
        yield* Effect.promise(() => until(() => container.querySelector("input")))
        const input = container.querySelector("input")
        assert.ok(input)
        assert.equal(input.placeholder, "Find")
        input.value = "valid"
        input.dispatchEvent(new Event("input", { bubbles: true }))
        yield* Effect.promise(() => until(() => instance.model()?.text === "valid"))
        const controls = document.createElement("section")
        document.body.append(controls)
        const prefs = yield* BrowserHost.mountEffect(Preferences, {}, controls)
        yield* Effect.promise(() => until(() => controls.querySelector("form")))
        const checkbox = controls.querySelector<HTMLInputElement>('input[type="checkbox"]')
        const name = controls.querySelector<HTMLInputElement>('input[name="displayName"]')
        const form = controls.querySelector("form")
        assert.ok(checkbox && name && form)
        checkbox.checked = true
        checkbox.dispatchEvent(new Event("input", { bubbles: true }))
        yield* Effect.promise(() => until(() => prefs.model()?.subscribed))
        name.value = "Ada"
        form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
        yield* Effect.promise(() => until(() => prefs.model()?.savedName === "Ada"))
      }),
    ),
  )
})

test("watching a path the filesystem cannot stat returns a stable diagnostic", async (t) => {
  const { root } = fixture(t)
  const watcher = featureWatcher(join(root, "x".repeat(4100)))
  const refresh = () => Effect.runPromise(watcher.pipe(Effect.provide(NodeFileSystem.layer)))
  const failed = await refresh()
  assert.equal(failed._tag, "Failed")
  assert.equal(await refresh(), failed)
})
