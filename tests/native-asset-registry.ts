// The asset registry React Native's bundler fills, for tests: an asset's id is its place in the list.
const assets: Array<unknown> = []

export const registerAsset = (asset: unknown) => assets.push(asset)

export const getAssetByID = (id: number) => assets[id - 1]
