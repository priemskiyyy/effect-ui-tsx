import { build } from "esbuild"
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

/** The package VS Code's TypeScript loads the plugin by, from the extension's node_modules. */
export const pluginPack = "effect-ui-tsx-typescript-plugin-pack"

const root = resolve(import.meta.dirname, "../..")
const extension = join(root, "packages/vscode")

/**
 * Lays the extension out in `directory` as VS Code installs it: its manifest, the plugin bundled
 * into one file with everything it needs, and a package by the plugin's name that loads it. Run
 * `pnpm build` first: the plugin is bundled from its build.
 */
export async function stageExtension(directory: string) {
  rmSync(directory, { recursive: true, force: true })
  const plugin = join(root, "packages/typescript-plugin/dist/index.js")
  await build({
    // tsserver calls what the plugin's module exports.
    stdin: {
      contents: `module.exports = require(${JSON.stringify(plugin)}).plugin`,
      resolveDir: root,
      sourcefile: "plugin.cjs",
    },
    bundle: true,
    platform: "node",
    format: "cjs",
    target: "node20",
    outfile: join(directory, "dist/plugin.cjs"),
    logLevel: "error",
  })
  const pack = join(directory, "node_modules", pluginPack)
  mkdirSync(pack, { recursive: true })
  writeFileSync(
    join(pack, "package.json"),
    JSON.stringify({ name: pluginPack, version: "0.0.0", main: "index.js" }, null, 2) + "\n",
  )
  writeFileSync(join(pack, "index.js"), 'module.exports = require("../../dist/plugin.cjs")\n')
  // The extension depends on the package alone, which is how vsce knows to ship it.
  const manifest = JSON.parse(readFileSync(join(extension, "package.json"), "utf8"))
  writeFileSync(
    join(directory, "package.json"),
    JSON.stringify({ ...manifest, dependencies: { [pluginPack]: "0.0.0" } }, null, 2) + "\n",
  )
  for (const file of ["README.md", "CHANGELOG.md", ".vscodeignore", "icon.png"]) {
    copyFileSync(join(extension, file), join(directory, file))
  }
  copyFileSync(join(root, "LICENSE"), join(directory, "LICENSE"))
}
