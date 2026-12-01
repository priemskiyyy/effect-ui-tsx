// The packages import their own modules as "src/…". TypeScript checks those through `paths` but
// leaves them as written in its output, where Node needs a relative path with an extension.
import { globSync, readFileSync, writeFileSync } from "node:fs"
import { posix } from "node:path"

const specifier = /(\bfrom\s*|\bimport\s*\(?\s*)(["'])src\/([^"']+)\2/g

for (const found of globSync(["packages/*/dist/**/*.js", "packages/*/dist/**/*.d.ts"])) {
  // A specifier is written with forward slashes, as the paths are worked out here on any platform.
  const file = found.replaceAll("\\", "/")
  const dist = file.slice(0, file.indexOf("/dist/") + "/dist".length)
  const compiled = readFileSync(found, "utf8")
  const rewritten = compiled.replace(specifier, (_, keyword, quote, path) => {
    const target = posix.relative(posix.dirname(file), posix.join(dist, path))
    return `${keyword}${quote}${target.startsWith(".") ? target : "./" + target}.js${quote}`
  })
  if (rewritten !== compiled) {
    writeFileSync(found, rewritten)
  }
}
