import { defineConfig } from "oxfmt"

export default defineConfig({
  semi: false,
  printWidth: 100,
  ignorePatterns: [
    "**/*.effect-ui.ts",
    "coverage/**",
    ".cache/**",
    "pnpm-lock.yaml",
    "**/dist/**",
    "**/.idea/**",
  ],
})
