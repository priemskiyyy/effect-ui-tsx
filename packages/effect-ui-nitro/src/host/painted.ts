import type {
  AccessibilityInfo,
  IndicatorLook,
  InputLook,
  KeyboardTaps,
  RefreshLook,
  ScrollPhase,
  SwitchLook,
} from "../nitro.ts"
import type { ResizeMode } from "../style/controls.ts"
import { plainAccessibility } from "../style/traits.ts"
import type { Layout } from "../style/layout.ts"
import type { Look } from "../style/look.ts"
import type { TextContent } from "../style/text.ts"
import { equal } from "../style/values.ts"
import type { ImageSource } from "./image.ts"

// What the host last set on a node's views. A commit works a node's style out again in full, and
// each part of it reaches the views only when it differs from what they were last given.

/** One part of what a view was given. */
export class Last<A> {
  private value: A | undefined
  private known = false

  /** A part a new view already has, as UIKit makes it, so the first `set` of it does nothing. */
  static of<A>(value: A): Last<A> {
    const last = new Last<A>()
    last.value = value
    last.known = true
    return last
  }

  /** Runs `set` with `next` and what was set before, unless the view already has `next`. */
  set(next: A, set: (next: A, previous: A | undefined) => void): void {
    if (this.known && equal(this.value, next)) {
      return
    }
    set(next, this.value)
    this.value = next
    this.known = true
  }

  /** Forgets what was set, so the next `set` sets all of it again. */
  forget(): void {
    this.value = undefined
    this.known = false
  }
}

/** A scroll view's settings that HostKit and NitroUI set (see paint.ts). */
export interface ScrollSettings {
  readonly taps: KeyboardTaps
  readonly avoidKeyboard: boolean
  readonly insetBehavior: "automatic" | "scrollableAxes" | "always" | "never"
  readonly verticalIndicator: boolean
  readonly horizontalIndicator: boolean
}

export class Painted {
  readonly look = new Last<Look>()
  readonly layout = new Last<Layout>()
  /** A scroll's content view. */
  readonly contentLook = new Last<Look>()
  readonly contentLayout = new Last<Layout>()
  readonly text = new Last<TextContent>()
  // Most views are nothing in particular to VoiceOver, which a new view is already.
  readonly accessibility = Last.of<AccessibilityInfo>(plainAccessibility)
  readonly placeholder = new Last<string | undefined>()
  readonly inputLook = new Last<InputLook>()
  readonly scroll = new Last<ScrollSettings>()
  /** The scroll events a scroll's handlers ask for. */
  readonly scrollPhases = new Last<ReadonlyArray<ScrollPhase>>()
  /** A scroll's pull-to-refresh control, from the `RefreshControl` among its children. */
  readonly refresh = new Last<RefreshLook | undefined>()
  readonly switchLook = new Last<SwitchLook>()
  readonly indicator = new Last<IndicatorLook>()
  readonly image = new Last<ImageSource>()
  readonly resizeMode = new Last<ResizeMode>()
  readonly tint = new Last<number | undefined>()
  readonly interactive = new Last<boolean>()
}
