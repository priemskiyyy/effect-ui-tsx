import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/esbuild"
import { HtmlServer } from "@effect/ui/html"
import { Effect } from "effect"
import { build, context, type BuildOptions } from "esbuild"
import { copyFileSync, readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import type * as Prerender from "./prerender"

export const features = [
  "clock",
  "dashboard",
  "facts",
  "filter-field",
  "filtered-list",
  "log",
  "panel",
  "preferences",
  "todos",
  "search",
  "site",
].map((name) => "examples/" + name)

// The plugin compiles each feature before a build and again whenever one of its files changes.
const options: BuildOptions = {
  entryPoints: ["examples/main.ts"],
  bundle: true,
  outdir: "examples/dist",
  plugins: [effectUiTsx(features)],
}

// Serves the examples, rebuilding on change.
async function serve() {
  const examples = await context(options)
  await examples.watch()
  const { port } = await examples.serve({ servedir: "examples" })
  console.log(`Examples at http://localhost:${port}`)
}

// Builds the examples once, and prerenders the page.
async function buildOnce() {
  await build({ ...options, minify: true })
  // The same features, bundled for Node, render the page that the browser then hydrates.
  const server = resolve(".cache/prerender.mjs")
  await build({
    entryPoints: ["examples/prerender.ts"],
    bundle: true,
    format: "esm",
    platform: "node",
    packages: "external",
    outfile: server,
    plugins: [effectUiTsx(features)],
  })
  const { prerender }: typeof Prerender = await import(pathToFileURL(server).href)
  const page = await Effect.runPromise(prerender)
  const state = `<script type="application/json" id="state">${HtmlServer.serializeState(page.state)}</script>`
  writeFileSync(
    "examples/dist/index.html",
    readFileSync("examples/index.html", "utf8")
      .replace(/<title>.*<\/title>/, page.head)
      .replace('<div id="app"></div>', `<div id="app">${page.html}</div>\n    ${state}`)
      .replace('src="./dist/main.js"', 'src="./main.js"'),
  )
  // The card a shared link unfurls into.
  copyFileSync(".github/social-preview.png", "examples/dist/social-preview.png")
}

await (process.argv.includes("--serve") ? serve() : buildOnce())
