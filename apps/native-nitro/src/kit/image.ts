// The kit's `Image` on NitroUI. On Fabric it resolves bundled images through React Native's asset
// registry, which NitroUI's bundle can't hold. NitroUI draws images its own way, which this host
// doesn't map yet, so an image here says so when it renders.

const unsupported = (name: string) => () => {
  throw new Error(`effect-ui-tsx on NitroUI: the kit's ${name} isn't supported yet`)
}

export const Image = unsupported("Image")
export const ImageBackground = unsupported("ImageBackground")
