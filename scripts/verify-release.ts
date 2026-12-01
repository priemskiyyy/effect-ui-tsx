// Checks a release as a user meets it. It installs the versions this repository declares, from npm,
// into a fresh project outside the workspace, where tsc must pass a view that passes another
// feature's action to a handler, and effect-ui-tsx-check must report it. Run it once npm serves
// the release:
//
//   node scripts/verify-release.ts
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const root = join(import.meta.dirname, "..")
const version = (name: string) =>
  JSON.parse(readFileSync(join(root, "packages", name, "package.json"), "utf8")).version as string
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))

const project = mkdtempSync(join(tmpdir(), "effect-ui-tsx-release-"))
const write = (name: string, text: string) => writeFileSync(join(project, name), text)
write(
  "package.json",
  JSON.stringify({
    name: "release-check",
    private: true,
    type: "module",
    dependencies: {
      "effect-ui-tsx": version("effect-ui-tsx"),
      effect: manifest.devDependencies.effect,
      "@effect/ui": manifest.devDependencies["@effect/ui"],
    },
    devDependencies: {
      "@priemskiyyy/effect-ui-tsx-check": version("check"),
      "@priemskiyyy/effect-ui-tsx-typescript-plugin": version("typescript-plugin"),
      typescript: "6.0.3",
    },
  }),
)
write(
  "tsconfig.json",
  JSON.stringify({
    compilerOptions: {
      jsx: "react-jsx",
      jsxImportSource: "effect-ui-tsx",
      strict: true,
      exactOptionalPropertyTypes: true,
      skipLibCheck: true,
      noEmit: true,
      module: "preserve",
      moduleResolution: "bundler",
      plugins: [{ name: "@priemskiyyy/effect-ui-tsx-typescript-plugin" }],
    },
    include: ["src"],
  }),
)
// As a user with no registry of their own for the scope, whatever this machine's npm config says.
write(".npmrc", "@priemskiyyy:registry=https://registry.npmjs.org/\n")
mkdirSync(join(project, "src"))
write(
  "src/editor.tsx",
  `import { component, controller, model, type View, type ViewProps } from "effect-ui-tsx"

const counter = controller(model({ count: 0 })).actions(({ on }) => ({
  increment: on({}, ({ count }) => ({ count: count + 1 })),
}))
declare const counterAction: ViewProps<typeof counter>["action"]

const editor = controller(model({ text: "" })).actions(({ set }) => ({ setText: set("text") }))
const EditorView: View<typeof editor> = ({ state }) => (
  <div>
    <button onClick={counterAction.increment}>Another feature's action</button>
    <p>{state.text}</p>
  </div>
)

export const Editor = component({ name: "Editor", controller: editor, view: EditorView })
`,
)

// Runs a command in the project, through a shell so that npm's own launcher is found on Windows.
function run(command: string) {
  return spawnSync(command, { cwd: project, encoding: "utf8", shell: true })
}

try {
  const install = run("npm install --no-audit --no-fund --prefer-online")
  assert.equal(install.status, 0, install.stdout + install.stderr)
  const tsc = run("npx tsc -p tsconfig.json")
  assert.equal(tsc.status, 0, `tsc reports what only the checker should:\n${tsc.stdout}`)
  const check = run("npx effect-ui-tsx-check --no-pretty")
  assert.equal(check.status, 1, check.stdout + check.stderr)
  assert.match(check.stdout, /src\/editor\.tsx\(11,13\): error TS2322/)
  const plugin = run(
    `node -e "const p = require('@priemskiyyy/effect-ui-tsx-typescript-plugin'); if (typeof p !== 'function') process.exit(1)"`,
  )
  assert.equal(plugin.status, 0, plugin.stderr)
  console.log("The release installs from npm, tsc passes the view, and the checker reports:")
  console.log(check.stdout.split("\n")[0])
} finally {
  rmSync(project, { recursive: true, force: true })
}
