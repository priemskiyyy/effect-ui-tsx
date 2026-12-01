// Packages the VS Code extension as packages/vscode/dist/effect-ui-tsx.vsix. Run `pnpm build` first.
import { execFileSync } from "node:child_process"
import { join, resolve } from "node:path"
import { stageExtension } from "./stage.ts"

const root = resolve(import.meta.dirname, "../..")
const directory = join(root, "packages/vscode/dist/extension")
await stageExtension(directory)
execFileSync(join(root, "node_modules/.bin/vsce"), ["package", "--out", "../effect-ui-tsx.vsix"], {
  cwd: directory,
  stdio: "inherit",
})
