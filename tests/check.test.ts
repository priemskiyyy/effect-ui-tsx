import assert from "node:assert/strict"
import { spawn, spawnSync } from "node:child_process"
import { globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { createRequire } from "node:module"
import { join } from "node:path"
import test, { type TestContext } from "node:test"
import { setTimeout as delay } from "node:timers/promises"
import { fileURLToPath, pathToFileURL } from "node:url"
import { Cause, Effect, Exit, Result } from "effect"
import ts from "typescript"
import {
  checkProject,
  checkProjectEffect,
  ConfigException,
  DiagnosticsException,
  Engine,
  engineFor,
  EngineException,
  formatDiagnostics,
  formatWatched,
  isError,
  summary,
  toSource,
  translate,
  typescript6,
  typescript7,
  type Mapping,
  type TypeScript7,
} from "@priemskiyyy/effect-ui-tsx-check"
import { parseArguments } from "../packages/check/dist/cli/arguments.js"
import { stopped } from "../packages/check/dist/cli/stopped.js"
import { UsageException } from "../packages/check/dist/exceptions/UsageException.js"
import { assertUnreachable } from "../packages/check/dist/exhaustive/assertUnreachable.js"
import { isIdentifierName } from "../packages/check/dist/predicates/identifiers.js"
import {
  isProjectSource,
  isWatched,
  jsxSourceOf,
  usesEffectUiJsx,
} from "../packages/check/dist/predicates/sources.js"
import { toDiagnostic } from "../packages/check/dist/engine/typescript7.js"
import { sourceDiagnostics } from "../packages/check/dist/program/diagnostics.js"
import { jsxText } from "../packages/check/dist/translate/text.js"
import { Writer } from "../packages/check/dist/translate/writer.js"

const cli = fileURLToPath(new URL("../packages/check/dist/cli/cli.js", import.meta.url))
const fixture = (name: string) =>
  fileURLToPath(new URL(`fixtures/check/${name}/tsconfig.json`, import.meta.url))
// The code added after the last line of a translation.
const added = (names = { jsx: "__jsx", context: "__context" }, loose = true) =>
  `\nimport * as ${names.jsx} from "effect-ui-tsx/checked/jsx-runtime"\n` +
  (loose ? `declare const ${names.context}: ${names.jsx}.Loose\n` : "")
const jsx = { jsxImportSource: "effect-ui-tsx" }
const translated = (text: string) => translate("view.tsx", text, jsx).code

// The repository has TypeScript 6 as `typescript` and TypeScript 7 as `typescript-check`. Each test
// of a project runs on both.
const require = createRequire(import.meta.url)
const typescript6Version: string = require("typescript/package.json").version
const typescript7Version: string = require("typescript-check/package.json").version
const typescript7Api: TypeScript7 = await import(
  pathToFileURL(require.resolve("typescript-check/unstable/sync")).href
)
const engines = [
  { name: "TypeScript 6", version: typescript6Version, typescript: undefined, layer: typescript6 },
  {
    name: "TypeScript 7",
    version: typescript7Version,
    typescript: "typescript-check",
    layer: typescript7(typescript7Api, typescript7Version),
  },
] as const

function temporary(t: TestContext) {
  const path = mkdtempSync(join(tmpdir(), "effect-ui-tsx-check-"))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  return path
}

test("a translation keeps each copied piece of a view on the line it was written on", () => {
  const views = globSync(["examples/**/*.tsx", "apps/tasks/src/**/*.tsx", "tests/**/*.tsx"])
  assert.ok(views.length > 30)
  const line = (content: string, offset: number) => content.slice(0, offset).split("\n").length
  for (const file of views) {
    const written = readFileSync(file, "utf8")
    // As written, and with Windows line endings.
    for (const text of [written, written.replaceAll("\n", "\r\n")]) {
      const { code, mappings } = translate(file, text, jsx)
      for (const mapping of mappings) {
        assert.equal(
          line(code, mapping.generatedStart),
          line(text, mapping.sourceStart),
          `${file} at ${mapping.sourceStart}`,
        )
      }
    }
  }
})

test("each attribute becomes a property of the element's props", () => {
  assert.equal(
    translated(
      `const a = <div class="x" id={y} disabled aria-busy={busy} xlink:href="#a" title="a\\b" {...rest} slot=<b /> />`,
    ),
    `const a = __jsx.el(__context, "div", { class: "x", id: y, disabled: true, "aria-busy": busy, "xlink:href": "#a", title: "a\\\\b", ...rest, slot: __jsx.el(__context, "b", {}),})` +
      added(),
  )
  // TypeScript itself reports the empty expression.
  assert.equal(
    translated(`const a = <div title={} />`),
    `const a = __jsx.el(__context, "div", { title: undefined,})` + added(),
  )
})

test("children become arguments, and a comment between them stays on its line", () => {
  const text = [
    "const a = (",
    "  <p>",
    "    Hello {name}",
    "    {/* @ts-expect-error note */}",
    "    <b>!</b>",
    "    {...items}",
    '    {(host) => host.em("x")}',
    "  </p>",
    ")",
  ].join("\n")
  assert.equal(
    translated(text),
    [
      "const a = (",
      '  __jsx.el(__context, "p", {}',
      ', "Hello ", name',
      "/* @ts-expect-error note */",
      ', __jsx.el(__context, "b", {}, "!")',
      ", ...items",
      ', __jsx.build(__context, (host) => host.em("x"))',
      ")",
      ")",
    ].join("\n") + added(),
  )
})

test("a component or function view is called with its props, its children among them", () => {
  assert.equal(
    translated(
      'const a = <Panel title="t">\n  <p>one</p>\n</Panel>\nconst b = <Panel>\n  one {two}\n</Panel>\nconst c = <Panel />\nconst d = <Panel>{...rest}</Panel>',
    ),
    'const a = __jsx.tag(__context, Panel)({ title: "t",\n children: __jsx.el(__context, "p", {}, "one")\n})\n' +
      'const b = __jsx.tag(__context, Panel)({\n children: ["one ", two\n]})\n' +
      "const c = __jsx.tag(__context, Panel)({})\n" +
      "const d = __jsx.tag(__context, Panel)({ children: [...rest]})" +
      added(),
  )
})

test("the key of a component or function view is checked apart from its props", () => {
  assert.equal(
    translated(
      'const a = <Panel key="p" title="t" />\nconst b = <Row key={id} />\nconst c = <Row key />\nconst d = <p key={id} />',
    ),
    'const a = __jsx.tag(__context, Panel)({ ...__jsx.key("p"), title: "t",})\n' +
      "const b = __jsx.tag(__context, Row)({ ...__jsx.key(id),})\n" +
      "const c = __jsx.tag(__context, Row)({ ...__jsx.key(true),})\n" +
      'const d = __jsx.el(__context, "p", { key: id,})' +
      added(),
  )
})

test("a tag name chooses the element function", () => {
  assert.equal(
    translated(
      `const a = <><my-element a="1" /><svg:rect /><this /><this.Item /><parts.Item x={1} /><List<string> items={[]} /></>`,
    ),
    `const a = __jsx.fragment(__context, __jsx.custom(__context, "my-element", { a: "1",}), __jsx.el(__context, "svg:rect", {}), __jsx.tag(__context, this)({}), __jsx.tag(__context, this.Item)({}), __jsx.tag(__context, parts.Item)({ x: 1,}), __jsx.tag(__context, List<string>)({ items: [],}))` +
      added(),
  )
})

test("a feature's view gains its context, and keeps its annotation on its line", () => {
  assert.equal(
    translated(
      'import { type View } from "./module"\nexport const V: View<typeof c> = ({ state }) => <p>{state.x}</p>',
    ),
    'import { type View } from "./module"\n' +
      'export const V = __jsx.view<View<typeof c>>()( ({ state }, __context) => __jsx.el(__context, "p", {}, state.x))' +
      added(undefined, false),
  )
  assert.equal(
    translated(
      [
        'import { component as make, type View as Shown } from "effect-ui-tsx"',
        'export const C = make({ name: "C", controller: c, view: () => <p /> })',
        'export const D = make({ name: "D", controller: c, view: props => <p /> })',
        'export const E = make({ name: "E", controller: c, view: function (props) { return <p /> } })',
        "export const F: Shown<",
        "  typeof c",
        "> = function () { return <p /> }",
      ].join("\n"),
    ),
    [
      'import { component as make, type View as Shown } from "effect-ui-tsx/checked"',
      'export const C = make({ name: "C", controller: c, view: (__props, __context) => __jsx.el(__context, "p", {}) })',
      'export const D = make({ name: "D", controller: c, view: (props, __context) => __jsx.el(__context, "p", {}) })',
      'export const E = make({ name: "E", controller: c, view: function (props, __context) { return __jsx.el(__context, "p", {}) } })',
      "export const F = __jsx.view<Shown<",
      "  typeof c",
      '>>()( function (__props, __context) { return __jsx.el(__context, "p", {}) })',
    ].join("\n") + added(undefined, false),
  )
})

test("other functions keep their parameters, and markup in them is loose", () => {
  const text = [
    'import { component } from "effect-ui-tsx"',
    'import { View } from "elsewhere"',
    "const a = component({ view: (props, host) => <p /> })",
    "const b = component({ view: (...all) => <p /> })",
    "const c = other({ view: () => <p /> })",
    "const d = component(options, { view: () => <p /> })",
    'const e = component({ "view": () => <p /> })',
    "const f: View = () => <p />",
    "const g: Other.View = () => <p />",
  ].join("\n")
  assert.equal(
    translated(text),
    text
      .replace('"effect-ui-tsx"', '"effect-ui-tsx/checked"')
      .replaceAll("<p />", '__jsx.el(__context, "p", {})') + added(),
  )
})

test("a file that does not parse keeps its JSX, and its imports are still read as checked", () => {
  const broken = 'import { component } from "effect-ui-tsx"\nconst a = <div'
  assert.equal(
    translate("view.tsx", broken, jsx).code,
    broken.replace('"effect-ui-tsx"', '"effect-ui-tsx/checked"'),
  )
  // An unterminated specifier stays, so TypeScript reports it as it was written.
  const unterminated = 'import { component } from "effect-ui-tsx'
  assert.equal(translate("view.tsx", unterminated, jsx).code, unterminated)
})

test("a file without JSX, or that does not parse and imports nothing to check, is left as it is", () => {
  for (const text of ["const a = 1", "const a = <div"]) {
    assert.deepEqual(translate("view.tsx", text, jsx), {
      code: text,
      mappings: [{ _tag: "Copy", sourceStart: 0, generatedStart: 0, length: text.length }],
      namespace: undefined,
    })
  }
})

test("a translation names the namespace it imports the checked JSX types as, if it imports it", () => {
  assert.equal(translate("view.tsx", "const a = <p />", jsx).namespace, "__jsx")
  // A name the file uses already is not taken.
  assert.equal(translate("view.tsx", "const __jsx = 1\nconst a = <p />", jsx).namespace, "__jsx1")
  // A file whose imports alone are read as checked imports nothing more.
  const imports = translate("model.ts", 'import { model } from "effect-ui-tsx"', jsx)
  assert.notEqual(imports.code, 'import { model } from "effect-ui-tsx"')
  assert.equal(imports.namespace, undefined)
})

test("added names never collide with the file's own", () => {
  assert.equal(
    translated("const __jsx = 1, __jsx1 = 2, __context = 3\nconst a = <p />"),
    'const __jsx = 1, __jsx1 = 2, __context = 3\nconst a = __jsx2.el(__context1, "p", {})' +
      added({ jsx: "__jsx2", context: "__context1" }),
  )
})

test("a match that reaches its end at run time is a defect", () => {
  assert.throws(() => assertUnreachable("case" as never), /Unreachable/)
})

test("JSX text renders as JSX compilers render it", () => {
  assert.equal(jsxText("Hello"), "Hello")
  assert.equal(jsxText("Hello "), "Hello ")
  assert.equal(jsxText("\n    Clicked "), "Clicked ")
  assert.equal(jsxText("one\n   two  \n\n  three"), "one two three")
})

test("a property name is quoted unless it is an identifier name", () => {
  for (const name of ["onClick", "$x", "_y", "ünïcode"]) {
    assert.ok(isIdentifierName(name), name)
  }
  for (const name of ["", "aria-busy", "xlink:href", "1st"]) {
    assert.ok(!isIdentifierName(name), name)
  }
})

test("a range of a translation maps back to where it came from", () => {
  const mappings: ReadonlyArray<Mapping> = [
    { _tag: "Copy", sourceStart: 100, generatedStart: 0, length: 10 },
    { _tag: "Span", sourceStart: 50, sourceLength: 4, generatedStart: 10, generatedLength: 30 },
    { _tag: "Span", sourceStart: 60, sourceLength: 2, generatedStart: 15, generatedLength: 5 },
    { _tag: "Span", sourceStart: 70, sourceLength: 3, generatedStart: 12, generatedLength: 20 },
  ]
  assert.deepEqual(toSource(mappings, { start: 2, length: 3 }), { start: 102, length: 3 })
  // A range that runs past its copy is cut at the copy's end.
  assert.deepEqual(toSource(mappings, { start: 8, length: 9 }), { start: 108, length: 2 })
  // Written code maps to the innermost stretch it replaced, whichever order they were recorded in.
  assert.deepEqual(toSource(mappings, { start: 16, length: 1 }), { start: 60, length: 2 })
  assert.deepEqual(toSource(mappings, { start: 13, length: 1 }), { start: 70, length: 3 })
  assert.deepEqual(toSource(mappings, { start: 11, length: 1 }), { start: 50, length: 4 })
  assert.equal(toSource(mappings, { start: 45, length: 1 }), undefined)
})

test("a copy that continues the last one extends it", () => {
  const writer = new Writer("abcdef")
  writer.copy(0, 2)
  writer.copy(2, 2)
  writer.copy(2, 4)
  writer.write("-")
  writer.copy(4, 6)
  assert.deepEqual(writer.result(), {
    code: "abcd-ef",
    mappings: [
      { _tag: "Copy", sourceStart: 0, generatedStart: 0, length: 4 },
      { _tag: "Copy", sourceStart: 4, generatedStart: 5, length: 2 },
    ],
  })
})

test("only effect-ui-tsx's JSX is translated, and only in the project's own files", () => {
  assert.ok(usesEffectUiJsx("a.tsx", "<p />", jsx))
  assert.ok(!usesEffectUiJsx("a.ts", "", jsx))
  assert.ok(!usesEffectUiJsx("a.tsx", "/** @jsxImportSource react */", jsx))
  assert.ok(usesEffectUiJsx("a.tsx", "/** @jsxImportSource effect-ui-tsx */", {}))
  assert.ok(!usesEffectUiJsx("a.tsx", "", {}))
  for (const file of ["/a/view.tsx", "/a/model.ts", "/a/b.mts", "/a/c.cts"]) {
    assert.ok(isProjectSource(file), file)
  }
  for (const file of [
    "/a/lib.d.ts",
    "/a/lib.d.mts",
    "/a/lib.d.cts",
    "/a/styles.d.css.ts",
    "/a/node_modules/x/index.ts",
    "/a/script.js",
  ]) {
    assert.ok(!isProjectSource(file), file)
  }
  // Watch mode checks again when any file TypeScript could read changes, outside node_modules.
  for (const file of ["view.tsx", "/a/lib.d.ts", "/a/script.mjs", "tsconfig.json"]) {
    assert.ok(isWatched(file), file)
  }
  for (const file of ["/a/notes.md", "/a/node_modules/x/index.ts", "node_modules/x/package.json"]) {
    assert.ok(!isWatched(file), file)
  }
  // A React view keeps its JSX, though its imports of effect-ui-tsx are still read as checked.
  const react =
    '/** @jsxImportSource react */\nimport { Counter } from "effect-ui-tsx"\nconst a = <p />'
  assert.equal(
    translate("island.tsx", react, jsx).code,
    react.replace('"effect-ui-tsx"', '"effect-ui-tsx/checked"'),
  )
})

test("every import of effect-ui-tsx names the entry point its checked types are in", () => {
  const text = [
    'import { component, type View } from "effect-ui-tsx"',
    "import type { JSX } from 'effect-ui-tsx/jsx-runtime'",
    'export { controller } from "effect-ui-tsx"',
    'import runtime = require("effect-ui-tsx/jsx-dev-runtime")',
    'type Props = import("effect-ui-tsx").ViewProps<C>',
    'const later = import("effect-ui-tsx")',
    'declare module "effect-ui-tsx" {}',
    'import { Effect } from "effect"',
    'const text = "effect-ui-tsx"',
    'export * from "./elsewhere"',
  ].join("\n")
  assert.equal(
    translate("model.ts", text).code,
    [
      'import { component, type View } from "effect-ui-tsx/checked"',
      "import type { JSX } from 'effect-ui-tsx/checked/jsx-runtime'",
      'export { controller } from "effect-ui-tsx/checked"',
      'import runtime = require("effect-ui-tsx/checked/jsx-runtime")',
      'type Props = import("effect-ui-tsx/checked").ViewProps<C>',
      'const later = import("effect-ui-tsx/checked")',
      'declare module "effect-ui-tsx/checked" {}',
      'import { Effect } from "effect"',
      'const text = "effect-ui-tsx"',
      'export * from "./elsewhere"',
    ].join("\n"),
  )
  assert.equal(
    translate("model.ts", 'import { Effect } from "effect"').code,
    'import { Effect } from "effect"',
  )
})

test("a native view's JSX is translated into calls of the native element functions", () => {
  const native = { jsxImportSource: "effect-ui-tsx/native" }
  assert.equal(jsxSourceOf("a.tsx", "<view />", native), "effect-ui-tsx/native")
  assert.equal(jsxSourceOf("a.tsx", "<p />", jsx), "effect-ui-tsx")
  assert.equal(jsxSourceOf("a.ts", "", native), undefined)
  // A file's pragma chooses its element set, whatever the project's is.
  const pragma = "/** @jsxImportSource effect-ui-tsx/native */\n"
  assert.equal(jsxSourceOf("a.tsx", pragma, jsx), "effect-ui-tsx/native")
  assert.ok(usesEffectUiJsx("a.tsx", pragma, {}))
  const view = [
    'import { type View } from "effect-ui-tsx/native"',
    'import { Pressable } from "effect-ui-tsx/native/kit"',
    "const V: View<typeof c> = ({ action }) => (",
    "  <Pressable onPress={action.save}>",
    "    <text>Save</text>",
    "  </Pressable>",
    ")",
  ].join("\n")
  assert.equal(
    translate("view.tsx", view, native).code,
    [
      'import { type View } from "effect-ui-tsx/native/checked"',
      'import { Pressable } from "effect-ui-tsx/native/checked/kit"',
      "const V = __jsx.view<View<typeof c>>()( ({ action }, __context) => (",
      "  __jsx.tag(__context, Pressable)({ onPress: action.save,",
      ' children: __jsx.el(__context, "text", {}, "Save")',
      "})",
      "))",
      'import * as __jsx from "effect-ui-tsx/native/checked/jsx-runtime"',
      "",
    ].join("\n"),
  )
  // The runtime's own entry points are read as checked too.
  assert.equal(
    translate("jsx.ts", 'import type { JSX } from "effect-ui-tsx/native/jsx-dev-runtime"').code,
    'import type { JSX } from "effect-ui-tsx/native/checked/jsx-runtime"',
  )
})

for (const engine of engines) {
  const options = { typescript: engine.typescript }

  test(`requirements are inferred through views, with nothing declared (${engine.name})`, async () => {
    const result = await checkProject(fixture("inferred"), options)
    assert.equal(result.typescript, engine.version)
    assert.deepEqual(result.diagnostics, [])
    assert.ok(result.translated.some((file) => file.endsWith("inferred/page.tsx")))
    assert.ok(result.translated.some((file) => file.endsWith("search/view/SearchView.tsx")))
  })

  test(`without inferred requirements, every rule of JSX still applies (${engine.name})`, async () => {
    // The fixture writes each rule as a @ts-expect-error, so a clean check proves each one.
    const result = await checkProject(fixture("strict"), options)
    assert.deepEqual(result.diagnostics, [])
    assert.ok(result.translated.some((file) => file.endsWith("strict/page.tsx")))
  })

  test(`each mistake is reported where it was written (${engine.name})`, async () => {
    const { diagnostics } = await checkProject(fixture("mistakes"), options)
    const reported = diagnostics.map((diagnostic) => {
      const { line, character } = diagnostic.file!.getLineAndCharacterOfPosition(diagnostic.start!)
      const text = ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n")
      return {
        at: `${line + 1}:${character + 1}`,
        code: diagnostic.code,
        ends: text.split("\n").at(-1)!.trim(),
      }
    })
    assert.deepEqual(reported, [
      {
        at: "15:13",
        code: 2322,
        ends: `Type '"increment"' is not assignable to type '"setText"'.`,
      },
      {
        at: "16:13",
        code: 2561,
        ends: reported[1]!.ends.startsWith(
          "Object literal may only specify known properties, but 'onClik'",
        )
          ? reported[1]!.ends
          : "",
      },
      { at: "17:24", code: 2339, ends: "Property 'valeu' does not exist on type 'InputPayload'." },
      { at: "30:16", code: 2379, ends: "Type 'SearchCatalog' is not assignable to type 'never'." },
    ])
    assert.match(reported[1]!.ends, /Did you mean to write 'onClick'\?$/)
    assert.equal(diagnostics[0]!.file!.text, readFileSync(diagnostics[0]!.file!.fileName, "utf8"))
  })

  test(`each mistake in a native view is reported where it was written (${engine.name})`, async () => {
    const { diagnostics } = await checkProject(fixture("native"), options)
    const reported = diagnostics.map((diagnostic) => {
      const { line, character } = diagnostic.file!.getLineAndCharacterOfPosition(diagnostic.start!)
      return {
        at: `${line + 1}:${character + 1}`,
        code: diagnostic.code,
        text: ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"),
      }
    })
    assert.deepEqual(
      reported.map(({ at, code }) => ({ at, code })),
      [
        // Another feature's action, on a kit tag.
        { at: "16:16", code: 2322 },
        // A misspelled event.
        { at: "19:11", code: 2561 },
        // A field the payload does not have.
        { at: "20:24", code: 2339 },
        // Bare text in a view.
        { at: "21:11", code: 2345 },
        // A page whose child needs Save, mounted without it.
        { at: "54:20", code: 2379 },
      ],
    )
    const [action, event, payload, text, mount] = reported.map(({ text }) => text)
    assert.match(action!, /Type '"increment"' is not assignable to type '"setText"'\.$/)
    assert.match(event!, /'onLayot' does not exist/)
    assert.match(payload!, /Property 'valeu' does not exist on type 'ValuePayload'\.$/)
    assert.match(text!, /Type '"Bare text in a view"' is not assignable to type 'ViewContent'\.$/)
    assert.match(mount!, /Type 'Save \| Surface' is not assignable to type 'Surface'\./)
  })

  test(`a project that cannot be read fails with a ConfigException (${engine.name})`, async (t) => {
    const root = temporary(t)
    const failure = async (config: string) => {
      const exit = await Effect.runPromiseExit(
        checkProjectEffect(config).pipe(Effect.provide(engine.layer)),
      )
      assert.ok(Exit.isFailure(exit), config)
      const error = exit.cause.reasons.find((reason) => reason._tag === "Fail")
      assert.ok(
        error?._tag === "Fail" && error.error instanceof ConfigException,
        `${config}: ${Cause.pretty(exit.cause)}`,
      )
      return error.error.message
    }
    assert.match(await failure(join(root, "missing.json")), /missing\.json/)
    writeFileSync(join(root, "options.json"), '{ "compilerOptions": { "strictest": true } }')
    assert.match(await failure(join(root, "options.json")), /options\.json\(1,24\).*strictest/)
    writeFileSync(join(root, "unclosed.json"), "{\n")
    assert.match(await failure(join(root, "unclosed.json")), /unclosed\.json\(2,1\).*TS1005/)
    writeFileSync(join(root, "solution.json"), '{ "files": [], "references": [{ "path": "./a" }] }')
    assert.match(await failure(join(root, "solution.json")), /has no files of its own/)
  })

  test(`a file outside the views, or one that does not exist, is reported as tsc reports it (${engine.name})`, async (t) => {
    const root = temporary(t)
    writeFileSync(join(root, "plain.ts"), "export const count: string = 1\n")
    writeFileSync(join(root, "tsconfig.json"), '{ "files": ["plain.ts", "missing.tsx"] }')
    const { diagnostics } = await Effect.runPromise(
      checkProjectEffect(join(root, "tsconfig.json")).pipe(Effect.provide(engine.layer)),
    )
    assert.deepEqual(
      diagnostics.map((diagnostic) => [
        diagnostic.code,
        diagnostic.file?.fileName.endsWith("plain.ts"),
      ]),
      [
        [6053, undefined],
        [2322, true],
      ],
    )
  })
}

test("a project is checked with its own TypeScript 7, or with the checker's TypeScript 6", async (t) => {
  const engine = Effect.gen(function* () {
    return yield* Engine
  })
  const version = (layer: ReturnType<typeof engineFor>) =>
    Effect.runPromise(Effect.map(engine, ({ version }) => version).pipe(Effect.provide(layer)))
  // The repository's `typescript` is TypeScript 6, which the checker runs itself.
  assert.equal(await version(engineFor(fixture("inferred"))), ts.version)
  assert.equal(await version(engineFor(fixture("inferred"), "typescript")), ts.version)
  assert.equal(
    await version(engineFor(fixture("inferred"), "typescript-check")),
    typescript7Version,
  )
  // A project without a TypeScript of its own is checked with the checker's.
  const root = temporary(t)
  const project = join(root, "tsconfig.json")
  assert.equal(await version(engineFor(project)), ts.version)
  const failure = async (layer: ReturnType<typeof engineFor>) => {
    const exit = await Effect.runPromiseExit(engine.pipe(Effect.provide(layer)))
    assert.ok(Exit.isFailure(exit))
    const error = exit.cause.reasons.find((reason) => reason._tag === "Fail")
    assert.ok(error?._tag === "Fail" && error.error instanceof EngineException)
    return error.error.message
  }
  // A package that is named must be there, and be one the checker can run.
  assert.match(await failure(engineFor(project, "typescript-next")), /Cannot find typescript-next/)
  // A directory of its own, since Node remembers where it found no package before.
  const later = join(root, "later")
  mkdirSync(join(later, "node_modules/typescript"), { recursive: true })
  writeFileSync(
    join(later, "node_modules/typescript/package.json"),
    '{ "name": "typescript", "version": "7.1.0" }',
  )
  const unusable = join(later, "tsconfig.json")
  assert.match(await failure(engineFor(unusable)), /typescript 7\.1\.0 has no API/)
  await assert.rejects(checkProject(unusable), EngineException)
})

test("a TypeScript 7 whose API answers otherwise fails with an EngineException that says so", async (t) => {
  const root = temporary(t)
  const project = join(root, "tsconfig.json")
  writeFileSync(project, "{}")
  writeFileSync(join(root, "a.ts"), "export const a = 1\n")
  const failure = async (api: unknown) => {
    const exit = await Effect.runPromiseExit(
      checkProjectEffect(project).pipe(
        Effect.provide(typescript7(api as TypeScript7, "7.3.0", "typescript-next")),
      ),
    )
    assert.ok(Exit.isFailure(exit))
    const error = exit.cause.reasons.find((reason) => reason._tag === "Fail")
    assert.ok(error?._tag === "Fail" && error.error instanceof EngineException)
    return error.error.message
  }
  let closed = 0
  const answering = (answers: object) => ({
    API: class {
      close() {
        closed++
        throw new Error("Already closed.")
      }
      parseConfigFile() {
        return { fileNames: ["a.ts"], options: {} }
      }
      constructor() {
        Object.assign(this, answers)
      }
    },
  })
  // A method that is gone, and one that answers with nothing.
  assert.match(
    await failure({ API: class {} }),
    /^typescript-next 7\.3\.0 did not answer as effect-ui-tsx-check expects: .*parseConfigFile/,
  )
  assert.match(
    await failure(answering({ updateSnapshot: () => ({ getProject: () => undefined }) })),
    /it opened no project for .*tsconfig\.json/,
  )
  // The process is closed however it answers.
  assert.equal(closed, 1)
})

test("a diagnostic of TypeScript 7's API is one of TypeScript 6's", () => {
  const file = ts.createSourceFile("/a/view.ts", "const a = 1", ts.ScriptTarget.Latest)
  const files = (fileName: string) => (fileName === file.fileName ? file : undefined)
  const found = {
    fileName: "/a/view.ts",
    pos: 6,
    end: 7,
    code: 2322,
    category: ts.DiagnosticCategory.Error,
    text: "Type 'number' is not assignable to type 'string'.",
  }
  assert.deepEqual(toDiagnostic(found, files), {
    file,
    start: 6,
    length: 1,
    category: ts.DiagnosticCategory.Error,
    code: 2322,
    messageText: found.text,
  })
  // A chain of messages, related locations, and a file TypeScript did not read.
  const chained = toDiagnostic(
    {
      ...found,
      messageChain: [{ ...found, text: "Because." }],
      relatedInformation: [{ ...found, fileName: "/lib.d.ts", text: "Declared here." }],
    },
    files,
  )
  assert.equal(
    ts.flattenDiagnosticMessageText(chained.messageText, "\n"),
    `${found.text}\n  Because.`,
  )
  assert.deepEqual(
    chained.relatedInformation?.map(({ file, start, messageText }) => [file, start, messageText]),
    [[undefined, undefined, "Declared here."]],
  )
  const global = toDiagnostic({ ...found, fileName: undefined, messageChain: [] }, files)
  assert.deepEqual(
    [global.file, global.start, global.messageText],
    [undefined, undefined, found.text],
  )
})

test("diagnostics outside a translation keep their place, and inside one move back", () => {
  const text = "const a = <p />"
  const translation = translate("/a/view.tsx", text, jsx)
  const file = ts.createSourceFile("/a/view.tsx", translation.code, ts.ScriptTarget.Latest)
  const other = ts.createSourceFile("/a/other.ts", "const b = 1", ts.ScriptTarget.Latest)
  const diagnostic = (at: ts.SourceFile | undefined, start: number | undefined) => ({
    category: ts.DiagnosticCategory.Error,
    code: 1,
    messageText: "message",
    file: at,
    start,
    length: 1,
  })
  const translated = new Map([["/a/view.tsx", { text, translation }]])
  const [global, elsewhere, inside, added, positionless, lengthless] = sourceDiagnostics(
    [
      diagnostic(undefined, undefined),
      diagnostic(other, 6),
      {
        ...diagnostic(file, translation.code.indexOf('"p"')),
        relatedInformation: [diagnostic(file, 0), diagnostic(other, 0)],
      },
      diagnostic(file, translation.code.indexOf("import")),
      diagnostic(file, undefined),
      { ...diagnostic(file, translation.code.indexOf('"p"')), length: undefined },
    ],
    translated,
  )
  assert.equal(global!.file, undefined)
  assert.equal(elsewhere!.file, other)
  assert.equal(elsewhere!.start, 6)
  assert.equal(inside!.file!.text, text)
  assert.deepEqual([inside!.start, inside!.length], [11, 1])
  assert.equal(inside!.relatedInformation![0]!.file!.text, text)
  assert.equal(inside!.relatedInformation![1]!.file, other)
  // Code the checker added has no source, so it is reported at the start of the file.
  assert.deepEqual([added!.start, added!.length], [0, 0])
  assert.equal(added!.file, inside!.file)
  assert.equal(positionless!.start, undefined)
  // A position in written code maps to the whole stretch it replaced, here the tag name.
  assert.deepEqual([lengthless!.start, lengthless!.length], [11, 1])
})

test("diagnostics print as tsc prints them", () => {
  const file = ts.createSourceFile("/a/view.tsx", "const a = 1\n", ts.ScriptTarget.Latest)
  const error = (at: ts.SourceFile | undefined, code = 2322): ts.Diagnostic => ({
    category: ts.DiagnosticCategory.Error,
    code,
    messageText: "Wrong.",
    file: at,
    start: at && 6,
    length: at && 1,
  })
  const other = ts.createSourceFile("/a/src/other.ts", "\nconst b = 1\n", ts.ScriptTarget.Latest)
  const warning: ts.Diagnostic = { ...error(file), category: ts.DiagnosticCategory.Warning }
  const plain = { pretty: false, currentDirectory: "/a" }
  const colored = { pretty: true, currentDirectory: "/a" }
  assert.equal(summary([], plain), "")
  assert.equal(summary([warning], plain), "")
  // tsc's summary names where the errors are, from the current directory.
  assert.equal(summary([error(file)], plain), "\nFound 1 error in view.tsx:1\n")
  assert.equal(summary([error(undefined)]), "\nFound 1 error.\n")
  assert.equal(summary([error(undefined), error(undefined)], plain), "\nFound 2 errors.\n")
  assert.equal(
    summary([error(file), warning, error(file)], plain),
    "\nFound 2 errors in the same file, starting at: view.tsx:1\n",
  )
  // Pretty, a table of the files follows, each with its first error's line in grey.
  const errors = [error(other), error(file), ...Array.from({ length: 12 }, () => error(other))]
  const grey = (line: number) => `\u001b[90m:${line}\u001b[0m`
  assert.equal(summary(errors, plain), "\nFound 14 errors in 2 files.\n")
  assert.equal(
    summary(errors, colored),
    `\nFound 14 errors in 2 files.\n\nErrors  Files\n    13  src/other.ts${grey(2)}\n     1  view.tsx${grey(1)}\n`,
  )
  assert.ok(isError(error(file)) && !isError(warning))
  assert.equal(
    formatDiagnostics([error(file)], plain),
    "view.tsx(1,7): error TS2322: Wrong.\n\nFound 1 error in view.tsx:1\n",
  )
  const pretty = formatDiagnostics([error(file)], colored)
  // Pretty output is colored, with ANSI escapes, and shows the code each diagnostic is about.
  assert.ok(pretty.includes("\u001b["))
  assert.match(pretty, /const a = 1/)
})

test("the checker prints what tsc prints, for a project it reads as tsc does", () => {
  const project = fileURLToPath(new URL("fixtures/check/plain", import.meta.url))
  const run = (...args: ReadonlyArray<string>) =>
    spawnSync(process.execPath, args, { cwd: project, encoding: "utf8" })
  const checked = run(cli, "--pretty")
  const plain = run(cli, "--no-pretty")
  assert.equal(checked.status, 1)
  // tsc writes its platform's line endings, and the checker "\n". TypeScript 7 ends its table with
  // an empty line, which 6 does not.
  const lines = (text: string) => text.replaceAll("\r\n", "\n").trimEnd()
  for (const typescript of ["typescript", "typescript-check"]) {
    const root = fileURLToPath(new URL(`../node_modules/${typescript}/`, import.meta.url))
    const tsc = join(root, JSON.parse(readFileSync(join(root, "package.json"), "utf8")).bin.tsc)
    const expected = run(tsc, "--pretty")
    assert.match(expected.stdout, /Found 3 errors in 2 files\.\r?\n\r?\nErrors {2}Files\r?\n/)
    assert.equal(lines(checked.stdout), lines(expected.stdout), typescript)
    // Each fails. The checker exits with 1, where tsc 6 exits with 2 for errors with noEmit.
    assert.notEqual(expected.status, 0, typescript)
    // Plain, tsc prints no summary, and the checker prints its lines and then the same summary.
    const unsummarized = lines(run(tsc, "--pretty", "false").stdout)
    assert.equal(lines(plain.stdout), `${unsummarized}\n\nFound 3 errors in 2 files.`, typescript)
  }
})

test("watch mode prints as tsc --watch does, for an editor's tsc-watch problem matcher", () => {
  const file = ts.createSourceFile("/a/view.tsx", "const a = 1\n", ts.ScriptTarget.Latest)
  const error: ts.Diagnostic = {
    category: ts.DiagnosticCategory.Error,
    code: 2322,
    messageText: "Wrong.",
    file,
    start: 6,
    length: 1,
  }
  const options = { pretty: false, currentDirectory: "/a" }
  const checked = (diagnostics: ReadonlyArray<ts.Diagnostic>) =>
    formatWatched(
      {
        _tag: "Checked",
        outcome: Result.succeed({ diagnostics, translated: [], typescript: "6.0.3" }),
      },
      options,
      "1:02:03 PM",
    )
  const started = formatWatched({ _tag: "Started", change: false }, options, "1:02:03 PM")
  const changed = formatWatched({ _tag: "Started", change: true }, options, "1:02:03 PM")
  const unreadable = formatWatched(
    {
      _tag: "Checked",
      outcome: Result.fail(new ConfigException({ path: "/a/x.json", message: "Cannot read x." })),
    },
    options,
    "1:02:03 PM",
  )
  assert.equal(started, "[1:02:03 PM] Starting compilation in watch mode...\n")
  assert.equal(changed, "[1:02:03 PM] File change detected. Starting incremental compilation...\n")
  assert.equal(
    checked([error]),
    "view.tsx(1,7): error TS2322: Wrong.\n\n[1:02:03 PM] Found 1 error. Watching for file changes.\n",
  )
  assert.equal(checked([]), "[1:02:03 PM] Found 0 errors. Watching for file changes.\n")
  // Once a check finishes, tsc --watch names no files, however many the errors are in.
  const other = ts.createSourceFile("/a/other.tsx", "const b = 1\n", ts.ScriptTarget.Latest)
  const twoFiles = checked([error, { ...error, file: other }])
  assert.ok(twoFiles.endsWith("\n\n[1:02:03 PM] Found 2 errors. Watching for file changes.\n"))
  // Pretty, the empty line after each diagnostic is the one before the summary.
  const pretty = formatWatched(
    {
      _tag: "Checked",
      outcome: Result.succeed({ diagnostics: [error], translated: [], typescript: "6.0.3" }),
    },
    { pretty: true, currentDirectory: "/a" },
    "1:02:03 PM",
  )
  assert.ok(
    pretty.endsWith("~\u001b[0m\n\n[1:02:03 PM] Found 1 error. Watching for file changes.\n"),
    JSON.stringify(pretty),
  )
  assert.equal(
    unreadable,
    "Cannot read x.\n\n[1:02:03 PM] Found 1 error. Watching for file changes.\n",
  )
  // The patterns VS Code's $tsc-watch problem matcher waits for between checks.
  const begins =
    /^\s*(?:message TS6032:|\[?\D*.{1,2}[:.].{1,2}[:.].{1,2}\D*(├\D*\d{1,2}\D+┤)?(?:\]| -)) (Starting compilation in watch mode|File change detected\. Starting incremental compilation)\.\.\./
  const ends =
    /^\s*(?:message TS6042:|\[?\D*.{1,2}[:.].{1,2}[:.].{1,2}\D*(├\D*\d{1,2}\D+┤)?(?:\]| -)) (?:Compilation complete\.|Found \d+ errors?\.) Watching for file changes\./m
  assert.ok(begins.test(started) && begins.test(changed))
  assert.ok(ends.test(checked([error])) && ends.test(checked([])) && ends.test(unreadable))
  assert.ok(ends.test(twoFiles) && ends.test(pretty))
})

test("the command line takes a project and how to print", async () => {
  const parse = (args: ReadonlyArray<string>, terminal = false) =>
    Effect.runPromiseExit(parseArguments(args, terminal))
  const parsed = (project: string, pretty: boolean, typescript?: string, watch = false) =>
    Exit.succeed({ project, pretty, typescript, watch })
  assert.deepEqual(await parse([]), parsed("tsconfig.json", false))
  assert.deepEqual(await parse([], true), parsed("tsconfig.json", true))
  assert.deepEqual(await parse(["-p", "a.json", "--pretty"]), parsed("a.json", true))
  assert.deepEqual(
    await parse(["--project", "b.json", "--no-pretty"], true),
    parsed("b.json", false),
  )
  assert.deepEqual(
    await parse(["--typescript", "typescript-check", "-p", "c.json"]),
    parsed("c.json", false, "typescript-check"),
  )
  assert.deepEqual(await parse(["--watch"]), parsed("tsconfig.json", false, undefined, true))
  assert.deepEqual(await parse(["-w", "-p", "d.json"]), parsed("d.json", false, undefined, true))
  for (const args of [["--project"], ["--typescript"], ["--build"]]) {
    const exit = await parse(args)
    assert.ok(Exit.isFailure(exit))
    assert.match(String(exit.cause), /UsageException/)
  }
})

test("the CLI explains why it stops, and asks for a report of an error it did not expect", () => {
  assert.equal(stopped(Cause.fail(new UsageException({ message: "Usage." }))), "Usage.")
  assert.equal(stopped(Cause.fail(new DiagnosticsException({ errors: 1 }))), undefined)
  assert.equal(stopped(Cause.interrupt()), undefined)
  const crash = stopped(Cause.die(new Error("Something broke.")))
  assert.match(crash ?? "", /^effect-ui-tsx-check stopped on an error it did not expect\./)
  assert.match(crash ?? "", /github\.com\/priemskiyyy\/effect-ui-tsx\/issues/)
  assert.match(crash ?? "", /Something broke\./)
})

test("the CLI prints what it found and fails on errors", (t) => {
  const run = (...args: Array<string>) =>
    spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" })
  for (const typescript of [[], ["--typescript", "typescript-check"]]) {
    const mistakes = run("-p", fixture("mistakes"), "--no-pretty", ...typescript)
    assert.equal(mistakes.status, 1)
    assert.match(mistakes.stdout, /mistakes\.tsx\(15,13\): error TS2322/)
    assert.match(
      mistakes.stdout,
      /Found 4 errors in the same file, starting at: tests\/fixtures\/check\/mistakes\/mistakes\.tsx:15\n/,
    )
  }
  const unknown = run("-p", fixture("mistakes"), "--typescript", "typescript-next")
  assert.equal(unknown.status, 1)
  assert.match(unknown.stderr, /Cannot find typescript-next/)
  const clean = run("--project", fixture("inferred"))
  assert.equal(clean.status, 0)
  assert.equal(clean.stdout, "")
  const usage = run("--build")
  assert.equal(usage.status, 1)
  assert.match(usage.stderr, /Usage: effect-ui-tsx-check/)
  const root = temporary(t)
  mkdirSync(join(root, "empty"))
  const missing = run("-p", join(root, "empty", "tsconfig.json"))
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /tsconfig\.json/)
  // A project whose own TypeScript 7 has an API the checker does not know, once and watching.
  const later = join(root, "later")
  mkdirSync(join(later, "node_modules/typescript/unstable"), { recursive: true })
  writeFileSync(
    join(later, "node_modules/typescript/package.json"),
    '{ "name": "typescript", "version": "7.3.0" }',
  )
  writeFileSync(
    join(later, "node_modules/typescript/unstable/sync.js"),
    "exports.API = class API { close() {} }",
  )
  writeFileSync(join(later, "tsconfig.json"), "{}")
  for (const watch of [[], ["--watch"]]) {
    const changed = run("-p", join(later, "tsconfig.json"), ...watch)
    assert.equal(changed.status, 1)
    assert.match(changed.stderr, /typescript 7\.3\.0 did not answer as effect-ui-tsx-check expects/)
  }
})

test("the CLI watches a project, and checks it again as its files change", async (t) => {
  const root = temporary(t)
  const config = join(root, "tsconfig.json")
  const options = '{ "compilerOptions": { "strict": true, "noEmit": true, "types": [] } }'
  writeFileSync(config, options)
  writeFileSync(join(root, "count.ts"), 'export const count: number = "one"\n')
  const watcher = spawn(process.execPath, [cli, "-p", config, "--watch", "--pretty"])
  t.after(() => watcher.kill())
  const exited = new Promise((resolve) => watcher.on("exit", resolve))
  let output = ""
  watcher.stdout.setEncoding("utf8").on("data", (chunk: string) => (output += chunk))
  watcher.stderr.setEncoding("utf8").on("data", (chunk: string) => (output += chunk))
  // Waits for a check to report what it found. A change is written again until the watcher sees
  // it, since watching may start a moment after the first check.
  const next = async (found: RegExp, change?: () => void) => {
    const from = output.length
    const deadline = Date.now() + 20_000
    let written = 0
    while (!found.test(output.slice(from))) {
      assert.ok(Date.now() < deadline, `Timed out waiting for ${found} in:\n${output}`)
      if (change && Date.now() - written > 1000) {
        change()
        written = Date.now()
      }
      await delay(20)
    }
  }
  await next(/Found 1 error\. Watching for file changes\./)
  assert.match(output, /Starting compilation in watch mode\.\.\./)
  await next(/Found 0 errors\. Watching for file changes\./, () =>
    writeFileSync(join(root, "count.ts"), "export const count: number = 1\n"),
  )
  assert.match(output, /File change detected\. Starting incremental compilation\.\.\./)
  // A project that cannot be read is reported, and watched until it can.
  await next(/TS1005[\s\S]*Found 1 error\. Watching for file changes\./, () =>
    writeFileSync(config, "{\n"),
  )
  await next(/Found 0 errors\. Watching for file changes\./, () => writeFileSync(config, options))
  watcher.kill("SIGINT")
  // Interrupted, it exits as tsc does. Windows has no signals, and ends the process at once.
  assert.equal(await exited, process.platform === "win32" ? null : 130)
  const unwatchable = spawnSync(
    process.execPath,
    [cli, "-p", join(root, "nowhere", "tsconfig.json"), "--watch", "--no-pretty"],
    { encoding: "utf8" },
  )
  assert.equal(unwatchable.status, 1)
  assert.match(unwatchable.stderr, /Cannot watch the files of .*nowhere/)
})
