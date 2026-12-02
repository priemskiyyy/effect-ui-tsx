import type { NitroNode } from "./node.ts"
import {
  GestureState,
  makeLongPress,
  makePan,
  makeTap,
  type AnyGesture,
  type Point,
  type View,
} from "./nitro.ts"

// Effect UI's press and pan events from NitroUI's gesture recognizers. A press is a tap, or a
// hold for a quick tap's length, so the press style shows while a finger rests on the view; a
// swipe fails both and scrolls. A drag is a pan, whose payload is the one the kit's Pan reads.

export const pressEvents = ["press", "pressIn", "pressOut", "longPress"] as const
export const panEvents = ["pan", "panStart", "panEnd", "panCancel"] as const

/** Runs `node`'s handler for `event`, if it has one. */
export function fire(node: NitroNode, event: string, payload: unknown): boolean {
  const events = node.events
  const handler = events?.handlers[event]
  return handler !== undefined && events !== undefined && events.dispatch(event, handler, payload)
}

/** One of the options the kit gave with `event`'s handler, such as `pressIn`'s `pressedStyle`. */
export const optionOf = (node: NitroNode, event: string, name: string): unknown =>
  (node.events?.options[event] as Readonly<Record<string, unknown>> | undefined)?.[name]

const handles = (node: NitroNode, names: ReadonlyArray<string>) =>
  names.some((name) => node.events?.handlers[name] !== undefined)

/** Which recognizers `node`'s handlers need, as a key that changes when they do. */
export const gestureKey = (node: NitroNode): string =>
  `${handles(node, pressEvents) ? "press" : ""}${handles(node, panEvents) ? "+pan" : ""}`

export interface GestureHost {
  /** The window's root view, which drags are measured in. */
  readonly root: View
  /** Shows or hides `node`'s press style. */
  readonly setPressed: (node: NitroNode, pressed: boolean) => void
}

// How long a finger rests before a hold begins, and how far it may move first, so a swipe that
// starts on a button still scrolls.
const holdAfter = 0.08
const holdSlop = 10
// How long a quick tap shows the press style.
const tapFlash = 130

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

function pressGestures(node: NitroNode, host: GestureHost): Array<AnyGesture> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let longPressed = false
  const begin = () => {
    longPressed = false
    host.setPressed(node, true)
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
      host.setPressed(node, false)
      return
    }
    setTimeout(() => host.setPressed(node, false), flash)
  }
  const hold = makeLongPress()
  hold.minimumPressDuration = holdAfter
  hold.allowableMovement = holdSlop
  hold.onLongPress = (recognizer) => {
    const state = recognizer.state
    if (state === GestureState.Began) {
      return begin()
    }
    if (state === GestureState.Ended) {
      return release(true, 0)
    }
    if (state === GestureState.Cancelled || state === GestureState.Failed) {
      return release(false, 0)
    }
  }
  const tap = makeTap()
  tap.onTap = () => {
    begin()
    release(true, tapFlash)
  }
  return [tap, hold]
}

const center = (frame: { x: number; y: number; width: number; height: number }): Point => ({
  x: frame.x + frame.width / 2,
  y: frame.y + frame.height / 2,
})

function panGesture(node: NitroNode, host: GestureHost): AnyGesture {
  let start: Point = { x: 0, y: 0 }
  const pan = makePan()
  pan.onPan = (recognizer) => {
    const state = recognizer.state
    if (state === GestureState.Began && node.view !== undefined) {
      start = center(node.view.getFrameInWindow())
    }
    const moved = recognizer.translation(host.root)
    const speed = recognizer.velocity(host.root)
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

/** The recognizers `node`'s handlers need. */
export function gesturesFor(node: NitroNode, host: GestureHost): Array<AnyGesture> {
  return [
    ...(handles(node, pressEvents) ? pressGestures(node, host) : []),
    ...(handles(node, panEvents) ? [panGesture(node, host)] : []),
  ]
}
