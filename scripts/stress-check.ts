// Measures effect-ui-tsx-check at scale. It generates a project that infers requirements: a chain
// of features, each with a query service of its own and a deeply nested view that shows the next
// feature, and one wide view. Then it times tsc and the checker on it, with every Layer provided
// and with the deepest feature's left out, which the checker must name at the root.
//
//   node scripts/stress-check.ts [features] [depth] [rows]
import { spawnSync } from "node:child_process"
import { mkdirSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const [features = 200, depth = 12, rows = 300] = process.argv.slice(2).map(Number)
const directory = join(import.meta.dirname, "..", ".cache", "stress")
const project = join(directory, "tsconfig.json")

const nest = (inner: string, levels: number): string =>
  levels === 0 ? inner : `<div class="level-${levels}">\n${nest(inner, levels - 1)}\n</div>`

function feature(index: number) {
  const child = index === 0 ? "" : `import { Feature${index - 1} } from "./feature${index - 1}"`
  const shown = index === 0 ? "" : `<Feature${index - 1} key="child" />`
  const view = `<section>
  <input value={state.text} onInput={({ value }) => action.setText(value)} />
  <button type="button" onClick={action.increment}>{state.count}</button>
  {state.text !== "" && <p>{state.text}</p>}
  ${shown}
</section>`
  return `import { Query } from "@effect/ui"
import { Effect, type Layer, Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"
${child}

export class Get${index} extends Query.Service<Get${index}>()("stress/Get${index}", {
  args: { id: Schema.Number },
  success: Schema.String,
  error: Schema.String,
  staleTime: "1 minute",
}) {}

const feature = controller(model({ text: "", count: 0 }))
  .queries({ value: { query: Get${index}, args: ({ state }) => ({ id: state.count }) } })
  .actions(({ on, set }) => ({
    setText: set("text"),
    increment: on({}, (state) => ({ ...state, count: state.count + 1 })),
  }))

const FeatureView: View<typeof feature> = ({ state, action }) => (
${nest(view, depth)}
)

export const Feature${index} = component({ name: "Feature${index}", controller: feature, view: FeatureView })
export const layer${index}: Layer.Layer<Get${index}> = Get${index}.toLayer(({ id }) => Effect.succeed(String(id)))
`
}

function wide() {
  const items = Array.from(
    { length: rows },
    (_, row) =>
      `    <li key="${row}"><button type="button" onClick={action.pick({ row: ${row} })}>Row ${row}</button></li>`,
  )
  return `import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx"

const wide = controller(model({ picked: 0 })).actions(({ on }) => ({
  pick: on({ row: Schema.Number }, (_, { row }) => ({ picked: row })),
}))
const WideView: View<typeof wide> = ({ action }) => (
  <ul>
${items.join("\n")}
  </ul>
)
export const Wide = component({ name: "Wide", controller: wide, view: WideView })
`
}

function main(provided: ReadonlyArray<number>) {
  const indexes = Array.from({ length: features }, (_, index) => index)
  return `import { BrowserHost } from "@effect/ui/html"
import { Effect, Layer } from "effect"
${indexes.map((index) => `import { layer${index} } from "./feature${index}"`).join("\n")}
import { Feature${features - 1} } from "./feature${features - 1}"
import { Wide } from "./wide"

declare const container: Element
Effect.runFork(
  Layer.launch(
    BrowserHost.mount(Feature${features - 1}, {}, container).pipe(
      Layer.provide([${provided.map((index) => `layer${index}`).join(", ")}]),
    ),
  ),
)
Effect.runFork(Layer.launch(BrowserHost.mount(Wide, {}, container)))
${indexes.map((index) => `export { layer${index} }`).join("\n")}
`
}

function generate(provided: ReadonlyArray<number>) {
  rmSync(directory, { recursive: true, force: true })
  mkdirSync(directory, { recursive: true })
  const write = (name: string, text: string) => writeFileSync(join(directory, name), text)
  write("tsconfig.json", JSON.stringify({ extends: "../../tsconfig.check.json", include: ["."] }))
  write(
    "register.ts",
    'declare module "effect-ui-tsx" {\n  interface Register {\n    requirements: "inferred"\n  }\n}\nexport {}\n',
  )
  for (let index = 0; index < features; index++) {
    write(`feature${index}.tsx`, feature(index))
  }
  write("wide.tsx", wide())
  write("main.ts", main(provided))
}

function time(label: string, args: ReadonlyArray<string>) {
  const start = performance.now()
  const run = spawnSync(process.execPath, args, { encoding: "utf8" })
  const seconds = ((performance.now() - start) / 1000).toFixed(2)
  const named = [...new Set(run.stdout.match(/Type 'Get\d+' is not assignable/g) ?? [])]
  const errors = (run.stdout.match(/error TS\d+/g) ?? []).length
  console.log(
    `${label.padEnd(36)} ${`${seconds}s`.padStart(7)}  ${errors} errors ${named.join(", ")}`,
  )
}

const tsc = ["node_modules/typescript-check/bin/tsc", "-p", project, "--noEmit"]
const check = ["packages/check/dist/cli/cli.js", "-p", project, "--no-pretty"]
const all = Array.from({ length: features }, (_, index) => index)
console.log(`${features} features, views nested ${depth} deep, and a view of ${rows} rows`)
generate(all)
time("tsc, TypeScript 7", tsc)
time("effect-ui-tsx-check, TypeScript 7", [...check, "--typescript", "typescript-check"])
time("effect-ui-tsx-check, TypeScript 6", check)
generate(all.slice(1))
time("one Layer missing, TypeScript 7", [...check, "--typescript", "typescript-check"])
