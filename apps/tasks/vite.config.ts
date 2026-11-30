import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/vite"
import { DevToolsVite } from "@effect/ui-devtools/node"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [
    // Finds every feature under src and compiles it as you edit.
    effectUiTsx(),
    // Starts the devtools server next to the dev server.
    DevToolsVite.plugin(),
    tailwindcss(),
  ],
})
