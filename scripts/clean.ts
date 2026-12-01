// Removes each package's build output, as `rm -rf packages/*/dist` does, on any platform.
import { globSync, rmSync } from "node:fs"

for (const dist of globSync("packages/*/dist")) {
  rmSync(dist, { recursive: true, force: true })
}
