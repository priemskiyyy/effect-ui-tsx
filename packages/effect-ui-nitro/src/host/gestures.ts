import {
  Curve,
  GestureState,
  makeLongPress,
  makePan,
  makeTap,
  nitro,
  type GestureRecognizer,
  type Point,
  type View,
} from "../nitro.ts"
import { panAxisOf } from "../style/traits.ts"
import { fire, handles, optionOf, panEvents, pressEvents } from "./events.ts"
import type { NitroNode } from "./node.ts"
import { paint } from "./paint.ts"

// Effect UI's press and pan events from NitroUI's gesture recognizers. A press is a tap, or a
// hold for a quick tap's length, so the press style shows while a finger rests on the view; a
// swipe fails both and scrolls. A drag is a pan, whose payload is the one the kit's Pan reads.

/** What the recognizers need from the window they are in. */
export interface Surface {
  /** The window's root view, which drags are measured in. */
  readonly root: View
  /** Lays the tree out again, once, at the end of the current task. */
  readonly requestLayout: () => void
}

/**
 * Gives `node`'s view the recognizers its handlers need, when they changed. Returns whether they
 * did, which changes what the view is to VoiceOver and UI tests.
 */
export function wire(node: NitroNode, surface: Surface): boolean {
  const view = node.view
  const pans = handles(node, panEvents)
  const axis = pans ? panAxisOf(optionOf(node, "pan", "axis")) : undefined
  const key = `${handles(node, pressEvents) ? "press" : ""}${pans ? `+pan:${axis}` : ""}`
  if (view === undefined || key === node.gestures) {
    return false
  }
  node.gestures = key
  const recognizers: Array<GestureRecognizer> = [
    ...(handles(node, pressEvents) ? pressRecognizers(node, surface) : []),
    ...(handles(node, panEvents) ? [panRecognizer(node, surface)] : []),
  ]
  view.setGestureRecognizers(recognizers.length === 0 ? undefined : recognizers)
  // A pan with an axis leaves a drag across it to the scroll view around it.
  if (axis !== undefined) {
    nitro().kit.setPanAxis(view, axis)
  }
  return true
}

/** Takes `node`'s recognizers away, as it leaves the tree. */
export const unwire = (node: NitroNode): void => node.view?.setGestureRecognizers(undefined)

// How long a finger rests before a hold begins, and how far it may move first, so a swipe that
// starts on a button still scrolls.
const holdAfter = 0.08
const holdSlop = 10
// How long a quick tap shows the press style.
const tapFlash = 130
// The press style eases in quickly and out slowly, as a native button's highlight does.
const pressIn = 0.09
const pressOut = 0.24

// Shows or hides `node`'s press style.
function setPressed(node: NitroNode, pressed: boolean, surface: Surface): void {
  const view = node.view
  if (node.pressed === pressed || view === undefined || node.disposed) {
    return
  }
  node.pressed = pressed
  view.animate(pressed ? pressIn : pressOut, Curve.EaseOut, () => paint(node)).startAnimation()
  surface.requestLayout()
}

// Where a press happened: the view's middle, as NitroUI's recognizers don't say where.
function pressPayload(node: NitroNode) {
  const frame = node.view?.getFrame()
  const inWindow = node.view?.getFrameInWindow()
  const x = (frame?.width ?? 0) / 2
  const y = (frame?.height ?? 0) / 2
  return {
    x,
    y,
    locationX: x,
    locationY: y,
    pageX: (inWindow?.x ?? 0) + x,
    pageY: (inWindow?.y ?? 0) + y,
    timestamp: Date.now(),
  }
}

function pressRecognizers(node: NitroNode, surface: Surface): Array<GestureRecognizer> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let longPressed = false
  // A hold that began has pressed by the time the finger lifts, so the tap that may also see the
  // lift doesn't press again.
  let held = false
  const begin = () => {
    longPressed = false
    setPressed(node, true, surface)
    fire(node, "pressIn", pressPayload(node))
    if (node.events?.handlers["longPress"] === undefined) {
      return
    }
    const delay = optionOf(node, "pressIn", "delayLongPress")
    timer = setTimeout(
      () => {
        longPressed = true
        fire(node, "longPress", pressPayload(node))
      },
      typeof delay === "number" ? delay : 500,
    )
  }
  const release = (inside: boolean, flash: number) => {
    if (timer !== undefined) {
      clearTimeout(timer)
    }
    fire(node, "pressOut", pressPayload(node))
    if (inside && !longPressed) {
      fire(node, "press", pressPayload(node))
    }
    if (flash === 0) {
      setPressed(node, false, surface)
      return
    }
    setTimeout(() => setPressed(node, false, surface), flash)
  }
  const hold = makeLongPress()
  hold.minimumPressDuration = holdAfter
  hold.allowableMovement = holdSlop
  hold.onLongPress = (recognizer) => {
    const state = recognizer.state
    if (state === GestureState.Began) {
      held = true
      return begin()
    }
    if (
      state === GestureState.Ended ||
      state === GestureState.Cancelled ||
      state === GestureState.Failed
    ) {
      // The lift's other recognizers run in the same turn, so the hold counts until it's over.
      setTimeout(() => {
        held = false
      }, 0)
      return release(state === GestureState.Ended, 0)
    }
  }
  const tap = makeTap()
  tap.onTap = () => {
    if (held) {
      return
    }
    begin()
    release(true, tapFlash)
  }
  return [tap, hold]
}

const center = (frame: { x: number; y: number; width: number; height: number }): Point => ({
  x: frame.x + frame.width / 2,
  y: frame.y + frame.height / 2,
})

function panRecognizer(node: NitroNode, surface: Surface): GestureRecognizer {
  let start: Point = { x: 0, y: 0 }
  const pan = makePan()
  pan.onPan = (recognizer) => {
    const state = recognizer.state
    if (state === GestureState.Began && node.view !== undefined) {
      start = center(node.view.getFrameInWindow())
    }
    const moved = recognizer.translation(surface.root)
    const speed = recognizer.velocity(surface.root)
    // React Native's PanResponder state: points, and velocities in points per millisecond.
    const payload = {
      x0: start.x,
      y0: start.y,
      moveX: start.x + moved.x,
      moveY: start.y + moved.y,
      dx: moved.x,
      dy: moved.y,
      vx: speed.x / 1000,
      vy: speed.y / 1000,
      numberActiveTouches: recognizer.numberOfTouches,
    }
    if (state === GestureState.Began) {
      fire(node, "panStart", payload)
      fire(node, "pan", payload)
      return
    }
    if (state === GestureState.Changed) {
      fire(node, "pan", payload)
      return
    }
    if (state === GestureState.Ended) {
      fire(node, "panEnd", payload)
      return
    }
    if (state === GestureState.Cancelled || state === GestureState.Failed) {
      fire(node, "panCancel", payload)
    }
  }
  return pan
}
