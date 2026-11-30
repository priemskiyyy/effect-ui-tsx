import { effectUiTsx } from "@priemskiyyy/effect-ui-tsx-compiler/vite"
import { DevToolsVite } from "@effect/ui-devtools/node"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [
    // Finds every feature under src/features, compiles it as you edit, and gives its TSX the
    // effect-ui-tsx JSX. Every other TSX file stays React's.
    effectUiTsx(),
    // Fast Refresh would take a feature's view for a React component, accept its update, and
    // leave the mounted island showing the old view. Left alone, the update reaches the React
    // file that embeds the feature, which mounts it again.
    react({ exclude: [/\/src\/features\//, /\/node_modules\//] }),
    // Starts Effect UI's devtools server next to the dev server.
    DevToolsVite.plugin(),
    tailwindcss(),
  ],
})
