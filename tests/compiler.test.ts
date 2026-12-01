import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test, { type TestContext } from "node:test"
import { fileURLToPath } from "node:url"
import type { PluginBuild, OnLoadArgs } from "esbuild"
import type ts from "typescript"
import { Effect, Exit, FileSystem, PlatformError } from "effect"
import { NodeFileSystem } from "@effect/platform-node"
import {
  compileFeature,
  compileFeatureEffect,
  InvalidSourceException,
  OutputConflictException,
} from "@priemskiyyy/effect-ui-tsx-compiler"
import { assertUnreachable } from "../packages/compiler/dist/exhaustive/assertUnreachable.js"
import { banner } from "../packages/compiler/dist/output/publish.js"
import { controllerInfo } from "../packages/compiler/dist/source/controller.js"
import { inspectSource } from "../packages/compiler/dist/source/inspect.js"
import { modelExport } from "../packages/compiler/dist/source/model.js"
import { moduleDeclaration } from "../packages/compiler/dist/source/module.js"
import { parseFile } from "../packages/compiler/dist/source/syntax.js"
import { requireViewExport } from "../packages/compiler/dist/source/view.js"

const featureName = (source: ts.SourceFile) => moduleDeclaration(source).name
const example = new URL("../examples/filter-field/", import.meta.url)
const cli = fileURLToPath(new URL("../packages/compiler/dist/cli/cli.js", import.meta.url))
function fixture(t: TestContext) {
  const path = mkdtempSync(join(tmpdir(), "effect-ui-tsx-"))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  cpSync(example, path, { recursive: true, filter: (name) => !name.endsWith(".effect-ui.ts") })
  return path
}

test("a match that reaches its end at run time is a defect", () => {
  assert.throws(() => assertUnreachable("case" as never), /Unreachable/)
})

test("generation is idempotent and cleans only owned outputs when the controller moves", async (t) => {
  const root = fixture(t)
  const first = await compileFeature(root)
  assert.equal(first.name, "FilterField")
  assert.equal(first.outputs.length, 3)
  const times = first.outputs.map((file) => statSync(file).mtimeMs)
  assert.deepEqual(
    (await compileFeature(root)).outputs.map((file) => statSync(file).mtimeMs),
    times,
  )
  const old = join(root, "controller/filterController.effect-ui.ts")
  const userFile = join(root, "controller/otherController.effect-ui.ts")
  writeFileSync(userFile, "user file")
  renameSync(
    join(root, "controller/filterController.ts"),
    join(root, "controller/searchController.ts"),
  )
  assert.equal(spawnSync(process.execPath, [cli, root]).status, 0)
  assert.equal(existsSync(old), false)
  assert.equal(readFileSync(userFile, "utf8"), "user file")
  writeFileSync(first.outputs[2], "mine")
  await assert.rejects(compileFeature(root), /Refusing to overwrite/)
  assert.equal(readFileSync(first.outputs[2], "utf8"), "mine")
})

test("invalid layout produces actionable errors through the CLI and API", async (t) => {
  const root = fixture(t)
  rmSync(join(root, "view/FilterFieldView.tsx"))
  const result = spawnSync(process.execPath, [cli, root], { encoding: "utf8" })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Missing view: .*FilterFieldView.tsx/)
  assert.match(spawnSync(process.execPath, [cli], { encoding: "utf8" }).stderr, /Usage/)
  writeFileSync(join(root, "view/FilterFieldView.tsx"), "export {}")
  rmSync(join(root, "controller/filterController.ts"))
  await assert.rejects(compileFeature(root), /expected one \*Controller.ts/)
})

const parse = (text: string) => parseFile("feature.ts", text)
const input = (name: string, body: string) =>
  parse(`import { ${name} } from "effect-ui-tsx"; ${body}`)
test("module syntax resolves the imported symbol and enforces an unambiguous name", () => {
  assert.throws(() => parse("export const ="), /feature.ts:/)
  for (const code of [
    "module()",
    "module(2)",
    "module({})",
    "module({foo: 2})",
    "module({name: value})",
    "module({name:'lower'})",
    "module({name:'X', extra:1})",
  ]) {
    assert.throws(
      () => featureName(input("module", code)),
      /literal PascalCase|module options|unknown or duplicate/,
    )
  }
  assert.throws(() => featureName(input("module", "other()")), /one module/)
  assert.throws(() => featureName(input("module", "obj.module()")), /one module/)
  assert.equal(
    featureName(
      parse(
        'import "elsewhere"; import "effect-ui-tsx"; import * as FX from "effect-ui-tsx"; import { model } from "effect-ui-tsx"; import {module as define} from "effect-ui-tsx"; define({ name: "Page2" })',
      ),
    ),
    "Page2",
  )
  for (const statement of [
    'import { model } from "other"',
    'import type { model } from "effect-ui-tsx"',
    'import { type model } from "effect-ui-tsx"',
  ]) {
    assert.throws(() => modelExport(parse(statement)), /expected a named import/)
  }
  assert.throws(
    () => modelExport(input("model", "export const unrelated = 1")),
    /one exported declaration/,
  )
  assert.equal(
    modelExport(input("model", "const ignored = model({}); export const entry = model({})")),
    "entry",
  )
})

test("controller declarations support aliases and reject dynamic action keys", () => {
  const source = (expression: string) =>
    parse(
      `import {controller as configure} from "../module"; export const actions = configure().actions(${expression})`,
    )
  for (const expression of ["", "myFactory", "() => {return {}}"]) {
    assert.throws(() => controllerInfo(source(expression)), /object literal/)
  }
  for (const expression of ["() => ({ ...more })", "() => ({ ['dynamic']: 2 })"]) {
    assert.throws(() => controllerInfo(source(expression)), /explicit identifier/)
  }
  for (const expression of ["() => ({})", "() => ({ a: 1, a: 2 })"]) {
    assert.throws(() => controllerInfo(source(expression)), /unique action names/)
  }
  assert.throws(
    () =>
      controllerInfo(
        parse(
          'import {controller} from "../module"; export const actions = controller().props({})',
        ),
      ),
    /name the controller's actions with \.actions/,
  )
  const info = controllerInfo(source("({reset}) => ({clear:reset('text')})"))
  assert.deepEqual(info.actions, ["clear"])
  // Subscriptions follow the actions, and the compiler still finds them.
  assert.deepEqual(
    controllerInfo(
      parse(
        'import {controller} from "../module"; export const actions = controller().slots("a").actions(({set}) => ({change:set("text")})).subscriptions(() => [])',
      ),
    ).actions,
    ["change"],
  )
  assert.match(info.implementation, /controller as configure.+bindings\.effect-ui/)
})

test("rewriting a controller import preserves type imports from the public module", () => {
  const info = controllerInfo(
    parse(
      'import { controller, type View as LocalView } from "../module"; export const entry = controller().props({}).actions(({set}) => ({change:set("text")}))',
    ),
  )
  assert.match(info.implementation, /import \{ type View as LocalView \} from "\.\.\/module"/)
  assert.match(info.implementation, /import \{ controller \} from "\.\.\/bindings\.effect-ui"/)
})

test("explicit options resolve local value imports, including aliases", () => {
  const prefix = `import {module} from "effect-ui-tsx"
    import "./unused"; import type { Action } from "./types"
    import * as names from "./names"; import {type Ignored, selected as choice} from "./custom"
    import { Page as layout, Simple } from "./layout"; `
  const read = (options: string) => moduleDeclaration(parse(prefix + "module(" + options + ")"))
  assert.deepEqual(read("{ name:'Page', controller:choice }"), {
    _tag: "Controller",
    name: "Page",
    controller: { name: "selected", path: "./custom" },
  })
  const simple = read("{view: Simple, name:'Page', controller:choice}")
  assert.equal(simple._tag, "ControllerAndView")
  assert.equal(simple.view.name, "Simple")
  const layout = read("{view: layout, name:'Page', controller:choice}")
  assert.equal(layout._tag, "ControllerAndView")
  assert.equal(layout.view.name, "Page")
  for (const options of [
    "{name:'Page', view:layout}",
    "{name:'Page',controller:make()}",
    "{name:'Page',controller:choice,view:make()}",
    "{name:'Page',controller:local}",
    "{name:'Page',controller:Ignored}",
    "{name:'Page', ...other}",
    "{name:'A',name:'B'}",
  ]) {
    assert.throws(() => read(options), SyntaxError)
  }
})

test("explicit choices support different folders and report incompatible controller and view references", async (t) => {
  const root = fixture(t)
  const entry = join(root, "module.ts")
  const chosen = (imports: string, options: string) =>
    writeFileSync(
      entry,
      `import {module} from "effect-ui-tsx"; ${imports}; module({name:"FilterField", ${options}})`,
    )
  const controllerImport =
    'import {filterController as controller} from "./controller/filterController.ts"'
  chosen(controllerImport, "controller")
  await compileFeature(root)
  chosen(
    controllerImport + '; import {FilterFieldView as view} from "./view/FilterFieldView.tsx"',
    "controller,view",
  )
  await compileFeature(root)
  chosen('import {other as controller} from "./controller/filterController"', "controller")
  await assert.rejects(compileFeature(root), /Expected .* to export controller other/)
  chosen('import {a as controller} from "./../outside"', "controller")
  await assert.rejects(compileFeature(root), /inside the feature/)
  chosen('import {a as controller} from "./bindings.effect-ui"', "controller")
  await assert.rejects(compileFeature(root), /authored file/)
})

test("generation respects an edited or removed old companion when a controller moves", async (t) => {
  for (const edit of ["replace", "remove"] as const) {
    const root = fixture(t)
    const first = await compileFeature(root)
    const old = first.outputs[1]
    renameSync(
      join(root, "controller/filterController.ts"),
      join(root, "controller/customController.ts"),
    )
    const edits = {
      replace: () => writeFileSync(old, "manually owned"),
      remove: () => rmSync(old),
    }
    edits[edit]()
    await compileFeature(root)
    assert.equal(existsSync(old), edit === "replace")
  }
})

test("esbuild regenerates changed source and exposes author files as watch dependencies", async (t) => {
  const { effectUiTsx } = await import("@priemskiyyy/effect-ui-tsx-compiler/esbuild")
  const root = fixture(t)
  let start: Parameters<PluginBuild["onStart"]>[0] | undefined
  let load: Parameters<PluginBuild["onLoad"]>[1] | undefined
  const request = (path: string): OnLoadArgs => ({
    path,
    namespace: "file",
    suffix: "",
    pluginData: undefined,
    with: {},
  })
  const options = { absWorkingDir: root, resolveExtensions: [".ts", ".js"] }
  effectUiTsx(["."]).setup({
    initialOptions: options,
    onResolve() {},
    onEnd() {},
    onStart(fn) {
      start = fn
    },
    onLoad(_filter, fn) {
      load = fn
    },
  })
  assert.ok(start && load)
  await start()
  const first = await load(request(join(root, "module.effect-ui.ts")))
  assert.ok(first)
  assert.ok(first.watchFiles?.includes(join(root, "controller/filterController.ts")))
  assert.deepEqual(first.watchDirs, [join(root, "controller")])
  assert.deepEqual(options.resolveExtensions, [".effect-ui.ts", ".ts", ".js"])
  const input = join(root, "controller/filterController.ts")
  writeFileSync(input, readFileSync(input, "utf8").replace("changeText:", "typeText:"))
  await start()
  assert.match(
    String((await load(request(join(root, "controller/filterController.effect-ui.ts"))))?.contents),
    /typeText/,
  )
  assert.equal(await load(request(join(root, "unknown.effect-ui.ts"))), undefined)
})

test("missing and type-only view exports report the authored file", () => {
  for (const text of [
    "const named = 1; export {named as Card}",
    "export function Card() {}",
    "export const Card = () => 1",
  ]) {
    assert.doesNotThrow(() => requireViewExport(parse(text), "Card"))
  }
  for (const text of [
    "export * from './other'",
    "export type {Card} from './other'",
    "export {type Card} from './other'",
    "export * as Kit from './other'",
    "export default function () {}",
    "export class Other {}",
    "export const Other = 1",
    "import {Card} from './other'",
  ]) {
    assert.throws(
      () => requireViewExport(parse(text), "Card"),
      /feature.ts:\d+:\d+ \[EUI103\] expected a named view export "Card"/,
    )
  }
})

test("the Effect entry point is lazy and returns typed errors with source paths", async (t) => {
  const root = fixture(t)
  const file = join(root, "module.ts")
  const program = compileFeatureEffect(root)
  writeFileSync(file, "export const =")
  const error = await Effect.runPromise(
    program.pipe(Effect.flip, Effect.provide(NodeFileSystem.layer)),
  )
  assert.ok(error instanceof InvalidSourceException)
  assert.equal(error.path, file)
  assert.match(error.message, /module.ts:/)
  assert.equal(existsSync(join(root, "module.effect-ui.ts")), false)

  const defect = new TypeError("parser defect")
  const exit = Effect.runSyncExit(
    inspectSource(file, () => {
      throw defect
    }),
  )
  assert.ok(Exit.hasDies(exit))

  rmSync(file)
  const missing = await Effect.runPromise(
    program.pipe(Effect.flip, Effect.provide(NodeFileSystem.layer)),
  )
  assert.equal(missing._tag, "PlatformError")
})

test("a held feature lock survives a competing compiler, and invalid metadata cannot remove files", async (t) => {
  const root = fixture(t)
  const lock = join(root, ".effect-ui-tsx.lock")
  mkdirSync(lock)
  writeFileSync(join(lock, "owner"), "running")
  await assert.rejects(compileFeature(root), OutputConflictException)
  assert.equal(readFileSync(join(lock, "owner"), "utf8"), "running")
  rmSync(lock, { recursive: true })
  const { outputs } = await compileFeature(root)
  const file = outputs[2]
  const generated = readFileSync(file, "utf8")
  for (const marker of [
    "invalid",
    JSON.stringify("../escape.effect-ui.ts"),
    JSON.stringify("./model/model.ts"),
  ]) {
    const edited = generated.replace(
      /^\/\/ Controller companion: .*$/m,
      "// Controller companion: " + marker,
    )
    writeFileSync(file, edited)
    await assert.rejects(compileFeature(root), OutputConflictException)
    assert.equal(readFileSync(file, "utf8"), edited)
    assert.ok(existsSync(join(root, "model/model.ts")))
  }
  rmSync(file)
  mkdirSync(file)
  await assert.rejects(compileFeature(root), { _tag: "PlatformError" })
})

test("a publish failure restores previous files, removes new files and permits a retry", async (t) => {
  const root = fixture(t)
  const { outputs } = await compileFeature(root)
  writeFileSync(outputs[0], banner + "old bindings")
  rmSync(outputs[1])
  writeFileSync(outputs[2], banner + "old module")
  const error = PlatformError.systemError({
    _tag: "PermissionDenied",
    module: "FileSystem",
    method: "rename",
    pathOrDescriptor: outputs[2],
  })
  const failure = await Effect.runPromise(
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      return yield* compileFeatureEffect(root).pipe(
        Effect.provideService(FileSystem.FileSystem, {
          ...fs,
          rename: (from, to) => (to === outputs[2] ? Effect.fail(error) : fs.rename(from, to)),
        }),
        Effect.flip,
      )
    }).pipe(Effect.provide(NodeFileSystem.layer)),
  )
  assert.equal(failure, error)
  assert.equal(readFileSync(outputs[0], "utf8"), banner + "old bindings")
  assert.equal(existsSync(outputs[1]), false)
  assert.equal(readFileSync(outputs[2], "utf8"), banner + "old module")
  for (const directory of [root, join(root, "controller")]) {
    assert.ok(readdirSync(directory).every((name) => !name.startsWith(".effect-ui-")))
  }
  assert.deepEqual((await compileFeature(root)).outputs, outputs)
})

test("interruption during staging preserves authored files and releases temporary resources", async (t) => {
  const root = fixture(t)
  const result = await Effect.runPromise(
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem
      return yield* compileFeatureEffect(root).pipe(
        Effect.provideService(FileSystem.FileSystem, {
          ...fs,
          writeFileString: () => Effect.interrupt,
        }),
        Effect.exit,
      )
    }).pipe(Effect.provide(NodeFileSystem.layer)),
  )
  assert.ok(Exit.hasInterrupts(result))
  assert.deepEqual(readdirSync(root).sort(), ["controller", "model", "module.ts", "view"])
  assert.equal((await compileFeature(root)).name, "FilterField")
})

test("a lock left by a killed process is taken over, and a fresh one is respected", async (t) => {
  const root = fixture(t)
  const lock = join(root, ".effect-ui-tsx.lock")
  mkdirSync(lock)
  await assert.rejects(compileFeature(root), OutputConflictException)
  // A compilation takes milliseconds, so a lock this old has no owner.
  const longAgo = new Date(Date.now() - 60_000)
  utimesSync(lock, longAgo, longAgo)
  assert.equal((await compileFeature(root)).name, "FilterField")
  assert.equal(existsSync(lock), false)
})

test("a controller in a folder that starts with a dot is imported by a relative path", async (t) => {
  const root = fixture(t)
  mkdirSync(join(root, ".internal"))
  renameSync(
    join(root, "controller/filterController.ts"),
    join(root, ".internal/filterController.ts"),
  )
  writeFileSync(
    join(root, "module.ts"),
    'import { module } from "effect-ui-tsx"; import { filterController as controller } from "./.internal/filterController"; module({ name: "FilterField", controller })',
  )
  const { outputs } = await compileFeature(root)
  assert.match(
    readFileSync(outputs[2] ?? "", "utf8"),
    /from "\.\/\.internal\/filterController\.effect-ui"/,
  )
})

// Both used to be reported at line 1, column 1.
test("a declaration's diagnostics point at the option that is wrong", () => {
  const read = (options: string) => () =>
    moduleDeclaration(
      parse(
        `import {module} from "effect-ui-tsx"\nimport {V} from "./views"\nimport {C} from "./logic"\nmodule(${options})`,
      ),
    )
  assert.throws(read("{name:'Page', view:V}"), /feature\.ts:4:\d+ .* provide a controller/)
  assert.throws(
    read("{name:'Page', controller:C, view:make()}"),
    /feature\.ts:4:\d+ .* view must reference/,
  )
})
