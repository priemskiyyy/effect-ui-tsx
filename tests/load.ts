import { mkdirSync, mkdtempSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"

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
    ...options,
  })
  const exports: Exports = await import(pathToFileURL(outfile).href)
  return exports
}
