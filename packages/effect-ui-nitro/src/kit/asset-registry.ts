// `react-native/asset-registry` on NitroUI. The kit's `Image` looks up a numbered source, a bundled
// image, in React Native's packager registry, which NitroUI's bundle has none of: an image the app
// imports is a NitroUI image loader instead, which the host draws as it is.

export const getAssetByID = (_id: number): undefined => undefined
