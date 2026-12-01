// Copies files from the root of the repository into the package being packed, such as its LICENSE.
// Each package's prepack runs it from the package's own directory, on any platform.
import { copyFileSync } from "node:fs"
import { basename, join } from "node:path"

for (const file of process.argv.slice(2)) {
  copyFileSync(join(import.meta.dirname, "..", file), basename(file))
}
