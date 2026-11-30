// The packages import their own modules as "src/…". TypeScript checks those through `paths` but
// leaves them as written in its output, where Node needs a relative path with an extension.
import { globSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"

const specifier = /(\bfrom\s*|\bimport\s*\(?\s*)(["'])src\/([^"']+)\2/g

for (const file of globSync(["packages/*/dist/**/*.js", "packages/*/dist/**/*.d.ts"])) {
  const dist = file.slice(0, file.indexOf("/dist/") + "/dist".length)
  const compiled = readFileSync(file, "utf8")
  const rewritten = compiled.replace(specifier, (_, keyword, quote, path) => {
    const target = relative(dirname(file), join(dist, path))
    return `${keyword}${quote}${target.startsWith(".") ? target : "./" + target}.js${quote}`
  })
  if (rewritten !== compiled) {
    writeFileSync(file, rewritten)
  }
}
