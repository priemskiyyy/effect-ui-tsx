import { mkdirSync, mkdtempSync, readFileSync } from "node:fs"
import { basename, join } from "node:path"
import { pathToFileURL } from "node:url"
import { build, type Plugin } from "esbuild"

// An image file becomes an asset in React Native's registry, as Metro makes it: its module is the
// asset's id. A PNG's header gives its size.
const images: Plugin = {
  name: "images",
  setup(build) {
    build.onLoad({ filter: /\.png$/ }, ({ path }) => {
      const header = readFileSync(path).subarray(16, 24)
      const asset = {
        name: basename(path, ".png"),
        type: "png",
        width: header.readUInt32BE(0),
        height: header.readUInt32BE(4),
        scales: [1],
      }
      return {
        contents: `import { registerAsset } from "react-native/asset-registry"
export default registerAsset(${JSON.stringify(asset)})`,
        loader: "js",
      }
    })
  },
}

// Node runs TypeScript but not TSX, so a feature is bundled the way an application would bundle it.
export async function load<Exports>(entry: string, options: { jsxDev?: boolean } = {}) {
  const cache = join(process.cwd(), ".cache")
  mkdirSync(cache, { recursive: true })
  const outfile = join(mkdtempSync(join(cache, "test-")), "entry.mjs")
  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    packages: "external",
    // Imports of a feature's module resolve to the module the compiler generated.
    resolveExtensions: [".effect-ui.ts", ".tsx", ".ts", ".jsx", ".js", ".json"],
    plugins: [images],
    ...options,
  })
  const exports: Exports = await import(pathToFileURL(outfile).href)
  return exports
}
