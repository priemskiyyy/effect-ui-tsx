import type { ControlSize, IndicatorLook, RefreshLook, ScrollPhase, SwitchLook } from "../nitro.ts"
import { nativeColor } from "./color.ts"
import { numberOr, oneOf, optional, stringOf, type Style } from "./values.ts"

// The kit's controls, read from the props its elements put on a node: a switch, a spinner, a
// pull-to-refresh control, an image's source, and the scroll events a scroll view's handlers ask
// for. The kit's own element functions set these props, as they do on Fabric.

/** A switch's state and colors, from the kit's `Switch`. */
export function switchLookOf(props: Style): SwitchLook {
  const track = props["trackColor"] as Readonly<Record<string, unknown>> | undefined
  return {
    on: props["value"] === true,
    disabled: props["disabled"] === true,
    ...optional("thumbColor", nativeColor(props["thumbColor"])),
    ...optional("offColor", nativeColor(track?.["false"])),
    ...optional("onColor", nativeColor(track?.["true"])),
  }
}

/**
 * A switch's style: its own size, kept in a stretching parent as on iOS, and React Native's
 * `ios_backgroundColor` as a background rounded to the switch.
 */
export function switchStyleOf(style: Style, size: ControlSize | undefined): Style {
  const background = style["iosBackgroundColor"]
  const sized = size === undefined ? {} : { width: size.width, height: size.height }
  if (background === undefined) {
    return { alignSelf: "flex-start", ...sized, ...style }
  }
  return {
    alignSelf: "flex-start",
    ...sized,
    backgroundColor: background,
    borderRadius: (size?.height ?? 32) / 2,
    ...style,
  }
}

/** A spinner's state, from the kit's `ActivityIndicator`. */
export function indicatorLookOf(props: Style): IndicatorLook {
  return {
    animating: props["animating"] !== false,
    ...optional("color", nativeColor(props["color"])),
    large: props["size"] === "large",
    hidesWhenStopped: props["hidesWhenStopped"] !== false,
  }
}

/** A pull-to-refresh control's look, from the kit's `RefreshControl`. */
export function refreshLookOf(props: Style): RefreshLook {
  return {
    refreshing: props["value"] === true,
    ...optional("tintColor", nativeColor(props["tintColor"])),
    ...optional("title", stringOf(props["title"])),
    ...optional("titleColor", nativeColor(props["titleColor"])),
    offset: numberOr(props["progressViewOffset"], 0),
  }
}

/** React Native's scroll event names, by HostKit's scroll phase. */
export const scrollEvents = {
  scroll: "scroll",
  beginDrag: "scrollBeginDrag",
  endDrag: "scrollEndDrag",
  momentumBegin: "momentumScrollBegin",
  momentumEnd: "momentumScrollEnd",
} as const satisfies Readonly<Record<ScrollPhase, string>>

const phases = Object.keys(scrollEvents) as ReadonlyArray<ScrollPhase>

/** The scroll phases a scroll view's handlers ask for. */
export const scrollPhasesOf = (
  handlers: Readonly<Record<string, unknown>>,
): ReadonlyArray<ScrollPhase> =>
  phases.filter((phase) => handlers[scrollEvents[phase]] !== undefined)

/** How an image fills its view, in NitroUI's terms. */
export type ResizeMode = "cover" | "contain" | "center" | "stretch"

/** React Native's `resizeMode`, as NitroUI's image view takes it. `repeat` is drawn as `cover`. */
export const resizeModeOf = (value: unknown): ResizeMode =>
  oneOf(value, ["cover", "contain", "center", "stretch"], "cover")

/** The HTTP methods an image can be fetched with. */
const methods = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"] as const

/** What an image loads: a URL, with the request React Native's `source` describes. */
export interface ImageRequest {
  readonly uri: string
  readonly method: (typeof methods)[number]
  readonly headers: Readonly<Record<string, string>>
  readonly body: string | undefined
}

/**
 * The request for the kit's `source`: a URL, a `{ uri }`, or the first of several sized ones.
 * Undefined for no source, and for a bundled image's number, which only React Native's packager
 * knows.
 */
export function imageRequestOf(source: unknown): ImageRequest | undefined {
  if (typeof source === "string") {
    return source === "" ? undefined : { uri: source, method: "GET", headers: {}, body: undefined }
  }
  if (Array.isArray(source)) {
    return imageRequestOf(source.find((each) => typeof each === "object" && each !== null))
  }
  if (typeof source !== "object" || source === null) {
    return undefined
  }
  const { uri, method, headers, body } = source as Readonly<Record<string, unknown>>
  if (typeof uri !== "string" || uri === "") {
    return undefined
  }
  return {
    uri,
    method: oneOf(stringOf(method)?.toUpperCase(), methods, "GET"),
    headers:
      typeof headers === "object" && headers !== null ? (headers as Record<string, string>) : {},
    body: stringOf(body),
  }
}
