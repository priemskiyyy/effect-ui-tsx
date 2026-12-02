import { ImageLoader, type ImageView } from "../nitro.ts"
import { imageRequestOf, type ImageRequest } from "../style/controls.ts"
import { fire, handles } from "./events.ts"
import type { NitroNode } from "./node.ts"

// An image's source, loaded and shown. A URL is fetched with the request React Native's `source`
// describes, and NitroUI decodes the bytes. An image the app imports is NitroUI's own loader, as
// its bundler makes one for each image file. The kit's events report a load: `loadStart`, then
// `load` with the image's size or `error`, then `loadEnd`.

/** What an image shows: a request to fetch, or one of NitroUI's loaders, by its number. */
export type ImageSource = ImageRequest | { readonly asset: number } | undefined

// NitroUI's loaders have no fields to compare, so each is known by a number.
const assets = new WeakMap<ImageLoader, number>()
let nextAsset = 0

const isLoader = (value: unknown): value is ImageLoader =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { readonly loadImage?: unknown }).loadImage === "function"

/** What the kit's `source` prop asks an image to show. */
export function imageSourceOf(source: unknown): ImageSource {
  if (!isLoader(source)) {
    return imageRequestOf(source)
  }
  let asset = assets.get(source)
  if (asset === undefined) {
    asset = nextAsset++
    assets.set(source, asset)
  }
  return { asset }
}

// Loaders for the requests in use, the most recent last, so a request shown again loads once.
const kept = 64
const loaders = new Map<string, ImageLoader>()

function loaderFor(request: ImageRequest): ImageLoader {
  const key = JSON.stringify(request)
  const found = loaders.get(key)
  loaders.delete(key)
  const loader = found ?? new ImageLoader(() => bytesOf(request), { allowCaching: true })
  loaders.set(key, loader)
  for (const oldest of loaders.keys()) {
    if (loaders.size <= kept) {
      break
    }
    loaders.delete(oldest)
  }
  return loader
}

async function bytesOf(request: ImageRequest): Promise<ArrayBuffer> {
  const { uri, method, headers, body } = request
  const response = await fetch(
    uri,
    body === undefined ? { method, headers } : { method, headers, body },
  )
  if (!response.ok) {
    throw new Error(`${uri} answered ${response.status}`)
  }
  return response.arrayBuffer()
}

const imageEvents = ["loadStart", "load", "error", "loadEnd"]

/**
 * Shows what `node`'s source asks for in its view. NitroUI's view loads it through the loader,
 * decoded at the view's size, and again when it comes back on screen. A node that handles the
 * kit's image events loads it once more, to report it.
 */
export function showImage(node: NitroNode, view: ImageView, source: ImageSource): void {
  const load = ++node.loads
  const loader =
    source === undefined
      ? undefined
      : "asset" in source
        ? (node.props["source"] as ImageLoader)
        : loaderFor(source)
  view.image = loader
  view.afterUpdate()
  if (loader === undefined || !handles(node, imageEvents)) {
    return
  }
  const uri = source !== undefined && "uri" in source ? source.uri : ""
  const current = () => !node.disposed && node.loads === load
  fire(node, "loadStart", {})
  loader.loadImage().then(
    (image) => {
      if (current()) {
        fire(node, "load", { source: { uri, width: image.width, height: image.height } })
        fire(node, "loadEnd", {})
      }
    },
    (cause: unknown) => {
      if (current()) {
        fire(node, "error", { error: cause instanceof Error ? cause.message : String(cause) })
        fire(node, "loadEnd", {})
      }
    },
  )
}
