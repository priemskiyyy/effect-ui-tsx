import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"
import { ESLint } from "eslint"
import { moduleDeclaration } from "../packages/compiler/dist/source/module.js"
import { parseFile } from "../packages/compiler/dist/source/syntax.js"

// Oxlint run through Node, since node_modules/.bin holds shell shims, which Windows runs only in a shell.
const oxlint = "node_modules/oxlint/bin/oxlint"

const fixtures = [
  {
    name: "valid",
    source: `import { module as feature, model } from "effect-ui-tsx"
      import * as library from "effect-ui-tsx"
      import external from "other"
      import type { View } from "../module"
      import type { View as Other } from "another"
      import base, { type View as Alias, controller } from "./module.ts"
      import * as components from "./module"
      import { View as Third } from "./unrelated"
      export const other = 1
      feature({ name: "FilterField" }); feature({ "name": "FilterField2" })
      feature({ name: "Page", controller }); feature({ name: "Page", controller, view: components });
      accept(feature); feature.call(null, options)
      function shadow(feature) { feature(options) }
      export { model, library, base, controller, components, external, shadow }
      export type { View, Other, Alias, Third }`,
    rules: [],
  },
  {
    name: "generated",
    source: `import "./a.effect-ui"; export * from "./some.effect-ui.ts"
      export { x } from "../module.effect-ui.js"; import("./more.effect-ui.tsx")
      export { name } from "./feature"; import(variable)`,
    rules: Array(4).fill("no-generated-imports"),
  },
  {
    name: "type",
    source:
      'import { View as Alias, controller } from "../module"; export type { Alias }; export { controller }',
    rules: ["type-only-view-import"],
  },
  {
    name: "declarations",
    source: `import { module as define } from "effect-ui-tsx"
      define(); define(value); define({}); define({ name: "lower" }); define({ name: 0 })
      define({ [key]: "Hello" }); define({ ...rest }); define({ id: "Hi" })
      define({ name: getName() }); define({ name: "Ok" }, 2); define({ name: "Ok", extra: 0 }); define({name:"A",name:"B"});
      define({name:"A",view}); define({name:"A",controller:make()})`,
    rules: Array(14).fill("valid-module-declaration"),
  },
  {
    name: "components",
    source: `import { component as define, controller, type View, type ViewProps } from "effect-ui-tsx"
      import * as library from "effect-ui-tsx"
      import { "component" as quoted } from "effect-ui-tsx"
      import type { component } from "effect-ui-tsx"
      import type { filterController } from "./controller"
      import { type otherController, helper } from "./other"
      import { used, plain, listed, Namespaced } from "./values"
      import base from "./base"
      type A = View<typeof filterController>
      type B = ViewProps<typeof otherController>["action"]
      type C = View<typeof used>
      type D = typeof plain
      type E = Array<typeof listed>
      type F = Namespaced.View<typeof Namespaced>
      type G = View<typeof library.thing>
      define({ name: "FilterField", controller, view })
      define({ "name": "Page2", controller, view })
      accept(define); define.call(null, options); quoted(options)
      function shadow(define) { define(options) }
      export { used, helper, base, shadow }
      export type { A, B, C, D, E, F, G, component }`,
    rules: [],
  },
  {
    name: "controllers",
    source: `import type { View, ViewProps } from "effect-ui-tsx"
      import { filterController } from "./controller"
      import main, { other } from "./other"
      import * as all from "./all"
      export const FilterView: View<typeof filterController> = () => null
      export type Action = ViewProps<typeof other>["action"]
      export type Main = View<typeof main>
      export type All = View<typeof all>`,
    rules: Array(4).fill("type-only-controller-import"),
  },
  {
    name: "component-declarations",
    source: `import { component as define } from "effect-ui-tsx"
      define(); define(value); define({}); define({ name: "lower" }); define({ name: 0 })
      define({ [name]: "Hello" }); define({ ...rest }); define({ id: "Hi" })
      define({ name: getName() }); define(...list); define({ name: \`Template\` })`,
    rules: Array(11).fill("valid-component-declaration"),
  },
]

// Whether the compiler reads a module declaration in the source. It rejects any other with a
// SyntaxError.
function declares(file: string, source: string) {
  try {
    moduleDeclaration(parseFile(file, source))
    return true
  } catch (error) {
    assert.ok(error instanceof SyntaxError)
    return false
  }
}

test("ESLint and Oxlint report the same diagnostics on the same TypeScript sources", async (t) => {
  const dir = mkdtempSync(join(process.cwd(), "rule-fixtures-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const eslint = new ESLint()
  for (const { name, source, rules } of fixtures) {
    const file = join(dir, name + ".ts")
    writeFileSync(file, source)
    const [result] = await eslint.lintFiles([file])
    assert.deepEqual(
      result.messages.map((m) => m.ruleId?.split("/").pop()),
      rules,
      name + " (ESLint)",
    )
    const ox = spawnSync(
      process.execPath,
      [oxlint, "--config", "oxlint.config.ts", "--format", "json", file],
      { encoding: "utf8" },
    )
    const resultJson: { diagnostics: { code?: string }[] } = JSON.parse(ox.stdout)
    const reported = resultJson.diagnostics.flatMap(({ code }) =>
      code?.startsWith("effect-ui-tsx(") ? [code.slice("effect-ui-tsx(".length, -1)] : [],
    )
    assert.deepEqual(reported.sort(), [...rules].sort(), name + " (Oxlint): " + ox.stdout)
  }
})

test("descriptor fixtures agree across the compiler, ESLint and Oxlint", async (t) => {
  const dir = mkdtempSync(join(process.cwd(), "descriptor-fixtures-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, "module.ts")
  const eslint = new ESLint()
  const prelude =
    'import {module as define} from "effect-ui-tsx"; import type {Unused} from "./types"; import {type Unused2,C as choice} from "./logic"; import * as kit from "./views"; import {V} from "./views";'
  const fixtures = [
    { body: 'define({name:"Page",controller:choice,view:V})', accepted: true },
    { body: 'define({name:"Page"})', accepted: true },
    { body: 'define({name:"Page",controller:choice})', accepted: true },
    { body: 'const local={}; define({name:"Page",controller:local})', accepted: false },
    { body: 'define({name:"Page",controller:choice,view:kit})', accepted: false },
    { body: 'define({name:"Page",controller:Unused2})', accepted: false },
    { body: 'define({name:"A"}); define({name:"B"})', accepted: false },
    { body: 'const nested=()=>define({name:"Nested"})', accepted: false },
  ]
  for (const { body, accepted } of fixtures) {
    const source = prelude + body
    assert.equal(declares(file, source), accepted, body)
    writeFileSync(file, source)
    const [lint] = await eslint.lintFiles([file])
    assert.equal(lint.messages.length === 0, accepted, body)
    const ox = spawnSync(process.execPath, [oxlint, "--format", "json", file], {
      encoding: "utf8",
    })
    const { diagnostics }: { diagnostics: { code: string }[] } = JSON.parse(ox.stdout)
    assert.equal(
      diagnostics.every((d) => d.code !== "effect-ui-tsx(valid-module-declaration)"),
      accepted,
      body,
    )
  }
})
