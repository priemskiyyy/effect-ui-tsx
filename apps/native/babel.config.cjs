// Expo's preset, with JSX compiled for effect-ui-tsx's native runtime instead of React's: every
// view in this app is Effect UI's, drawn by @effect/ui-native.
module.exports = (api) => {
  api.cache(true)
  const preset = require.resolve("babel-preset-expo", {
    paths: [require.resolve("expo/package.json")],
  })
  return {
    presets: [[preset, { jsxImportSource: "effect-ui-tsx/native" }]],
    overrides: [
      {
        // babel-preset-expo runs Flow's type stripper on every file, which rejects TypeScript's
        // `declare` class fields in Effect UI's sources, so TypeScript's own runs first.
        test: (file) => file !== undefined && file.endsWith(".ts"),
        plugins: [
          [
            require.resolve("@babel/plugin-transform-typescript", { paths: [preset] }),
            { allowDeclareFields: true, allowNamespaces: true },
          ],
        ],
      },
    ],
  }
}
