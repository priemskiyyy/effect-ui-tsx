import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import {
  callsOf,
  clear,
  GestureState,
  ImageLoader,
  kit,
  lastArgs,
  ViewController,
} from "./fake/nitro.ts"
import "./fake/install.ts"

// The host on a fake NitroUI (see fake/nitro.ts): the renderer's calls go in as Effect UI makes
// them, UIKit's part is played through the listeners the host gives HostKit, and what the host asks
// of NitroUI is read back from the calls it made.

const { makeNitroHost } = await import("../src/host/host.ts")
type NitroNode = import("../src/host/node.ts").NitroNode

const tick = () => new Promise((resolve) => setTimeout(resolve, 5))

function window() {
  const made = makeNitroHost(new ViewController() as never)
  const { root, operations } = made
  // The renderer commits at the end of each flush; a test commits when it means to.
  const host = { ...made.host, commit: () => made.host.commit?.() }
  const events: Array<readonly [string, unknown]> = []
  const place = (tag: string, props: Record<string, unknown> = {}, parent: NitroNode = root) => {
    const node = host.createElement(tag, { ...props })
    for (const [name, value] of Object.entries(props)) {
      host.setProp(node, name, value)
    }
    host.insertBefore(parent, node, undefined)
    return node
  }
  const listen = (
    node: NitroNode,
    handlers: ReadonlyArray<string>,
    options: Record<string, object> = {},
  ) =>
    host.setEvents(
      node,
      Object.fromEntries(handlers.map((name) => [name, () => {}])),
      (event, _handler, payload) => {
        events.push([event, payload])
        return true
      },
      options,
    )
  return { host, root, operations, events, place, listen }
}

beforeEach(clear)

test("a switch the Model doesn't follow goes back to the Model's value", async () => {
  const { host, events, place, listen } = window()
  const toggle = place("switch", { value: false })
  listen(toggle, ["change"])
  host.commit()
  const [view, toggled] = lastArgs("setSwitchListener") as [object, (on: boolean) => void]
  clear()
  toggled(true)
  assert.deepEqual(events, [["change", { checked: true }]])
  await tick()
  assert.deepEqual(
    callsOf("setSwitch", kit).map((call) => [call.args[0], (call.args[1] as { on: boolean }).on]),
    [[view, false]],
  )
})

test("a switch the Model follows shows its value once", async () => {
  const { host, place, listen } = window()
  const toggle = place("switch", { value: false })
  listen(toggle, ["change"])
  host.commit()
  const [, toggled] = lastArgs("setSwitchListener") as [object, (on: boolean) => void]
  clear()
  toggled(true)
  host.setProp(toggle, "value", true)
  host.commit()
  await tick()
  assert.deepEqual(
    callsOf("setSwitch").map((call) => (call.args[1] as { on: boolean }).on),
    [true],
  )
})

test("a pull the Model ignores ends the refresh control's spinner", async () => {
  const { host, events, place, listen } = window()
  const scroll = place("scroll")
  const control = place("refreshControl", { value: false }, scroll)
  listen(control, ["refresh"])
  host.commit()
  const [view, pulled] = lastArgs("setRefreshListener") as [object, () => void]
  clear()
  pulled()
  assert.deepEqual(events, [["refresh", {}]])
  await tick()
  assert.deepEqual(lastArgs("setRefresh"), [view, { refreshing: false, offset: 0 }])
})

test("a removed scroll view, switch and input let go of their listeners", () => {
  const { host, place } = window()
  const nodes = [place("scroll"), place("switch"), place("input")]
  host.commit()
  const [scroll, toggle, input] = nodes.map((node) => node.view)
  clear()
  for (const node of nodes) {
    host.remove(node)
  }
  assert.deepEqual(lastArgs("setRefreshListener"), [scroll, undefined])
  assert.deepEqual(lastArgs("setScrollListener"), [scroll, [], undefined])
  assert.deepEqual(lastArgs("setSwitchListener"), [toggle, undefined])
  assert.deepEqual(lastArgs("setInputListener"), [input, undefined])
  // Nothing paints a node once it has left.
  host.commit()
  assert.equal(callsOf("setLook").length, 0)
})

test("an input reports endEditing with its text, just before blur", () => {
  const { place, listen, events } = window()
  const node = place("input")
  listen(node, ["endEditing", "blur", "submit"])
  const [input, heard] = lastArgs("setInputListener") as [{ text: string }, (event: string) => void]
  input.text = "Ship it"
  heard("blur")
  heard("submit")
  assert.deepEqual(events, [
    ["endEditing", { value: "Ship it" }],
    ["blur", {}],
    ["submit", { value: "Ship it" }],
  ])
})

test("a modal removed while it is presented is dismissed once it is shown", () => {
  const { host, events, place, listen } = window()
  const modal = place("modal")
  listen(modal, ["show"])
  host.commit()
  const shown = lastArgs("presentModal")[5] as () => void
  host.remove(modal)
  assert.equal(callsOf("dismissModal").length, 0)
  shown()
  assert.equal(callsOf("dismissModal").length, 1)
  assert.deepEqual(events, [])
})

test("a modal shows, asks to close when swiped away, and is dismissed as it is removed", () => {
  const { host, events, place, listen } = window()
  const modal = place("modal", { presentationStyle: "pageSheet", allowSwipeDismissal: true })
  listen(modal, ["show", "requestClose"])
  host.commit()
  const [controller, style, , , swipeable, shown, closed] = lastArgs("presentModal") as [
    object,
    string,
    string,
    boolean,
    boolean,
    () => void,
    () => void,
  ]
  assert.equal(controller, modal.controller)
  assert.deepEqual([style, swipeable], ["pageSheet", true])
  shown()
  closed()
  assert.deepEqual(events, [
    ["show", {}],
    ["requestClose", {}],
  ])
  host.remove(modal)
  assert.equal(callsOf("dismissModal").length, 1)
})

const timing = { config: { type: "frames", frames: [0, 0.5, 1] } }
const spring = { config: { type: "spring", stiffness: 230.2, damping: 22, mass: 1 } }

test("each animated key runs with its own transition", () => {
  const { host, place } = window()
  const animated = (opacity: number, color: string, colorTransition: unknown) => ({
    opacity: { value: opacity, transition: timing },
    backgroundColor: { value: color, transition: colorTransition },
  })
  const node = place("view", { animation: animated(0, "#ff0000", spring) })
  host.commit()
  // Values seen for the first time show at once.
  assert.equal(callsOf("animate").length + callsOf("animateSpring").length, 0)
  host.setProp(node, "animation", animated(1, "#00ff00", spring))
  host.commit()
  assert.equal(callsOf("animate", node.view).length, 1)
  assert.equal(callsOf("animateSpring", node.view).length, 1)
  // Keys with the same transition share one animator.
  clear()
  host.setProp(node, "animation", animated(0, "#0000ff", timing))
  host.commit()
  assert.equal(callsOf("animate", node.view).length, 1)
  assert.equal(callsOf("animateSpring", node.view).length, 0)
})

test("a pan's axis follows its prop", () => {
  const { host, place, listen } = window()
  const node = place("view")
  listen(node, ["pan"], { pan: { axis: "x" } })
  host.commit()
  listen(node, ["pan"], { pan: { axis: "y" } })
  host.commit()
  assert.deepEqual(
    callsOf("setPanAxis").map((call) => call.args[1]),
    ["x", "y"],
  )
})

test("a hold that began presses once, though the tap sees the lift too", async () => {
  const { host, events, place, listen } = window()
  const node = place("view")
  listen(node, ["press"])
  host.commit()
  const [tap, hold] = lastArgs("setGestureRecognizers", node.view)[0] as [
    { onTap: () => void },
    { onLongPress: (recognizer: { state: number }) => void },
  ]
  hold.onLongPress({ state: GestureState.Began })
  hold.onLongPress({ state: GestureState.Ended })
  tap.onTap()
  assert.equal(events.filter(([event]) => event === "press").length, 1)
  // The next quick tap presses again.
  await tick()
  tap.onTap()
  assert.equal(events.filter(([event]) => event === "press").length, 2)
})

test("the kit's focus, scroll and command operations reach HostKit", () => {
  const { operations, place } = window()
  const scroll = place("scroll")
  const view = place("view")
  operations.accessibilityEvent(view as never, "focus")
  operations.command(scroll as never, "flashScrollIndicators")
  operations.scrollTo(scroll as never, 0, 120)
  operations.scrollToEnd(scroll as never, false)
  assert.deepEqual(lastArgs("focusAccessibility"), [view.view])
  assert.deepEqual(lastArgs("flashScrollIndicators"), [scroll.view])
  assert.deepEqual(
    callsOf("scrollTo").map((call) => call.args.slice(1)),
    [
      [0, 120, true],
      [0, 1e9, false],
    ],
  )
  // A command it doesn't know, or an operation on the wrong element, does nothing.
  operations.command(view as never, "flashScrollIndicators")
  operations.accessibilityEvent(view as never, "announce")
  assert.equal(callsOf("flashScrollIndicators").length + callsOf("focusAccessibility").length, 2)
})

test("an element NitroUI has no view for draws as a view, with one warning", (t) => {
  const warn = t.mock.method(console, "warn", () => {})
  const { host } = window()
  host.createElement("drawer", {})
  host.createElement("drawer", {})
  assert.equal(warn.mock.callCount(), 1)
})

const icon = "https://effect.website/icon.png"

// The loader an image's view was given.
const shownBy = (node: NitroNode) => (node.view as unknown as { image?: unknown }).image

// `fetch` answering each URL with a few bytes, or with 404 for `missing`.
function serve(t: import("node:test").TestContext, missing = "") {
  const fetched: Array<string> = []
  t.mock.method(globalThis, "fetch", async (uri: string) => {
    fetched.push(uri)
    return {
      ok: uri !== missing,
      status: uri === missing ? 404 : 200,
      arrayBuffer: async () => new ArrayBuffer(8),
    }
  })
  return fetched
}

test("an image shows its URL, and reports the load to its handlers", async (t) => {
  serve(t)
  const { host, events, place, listen } = window()
  const image = place("image", { source: { uri: icon } })
  listen(image, ["loadStart", "load", "loadEnd", "error"])
  host.commit()
  await tick()
  assert.ok(shownBy(image))
  // NitroUI's image view draws what it was given on its next update: one for the paint, one for
  // the image.
  assert.equal(callsOf("afterUpdate", image.view).length, 2)
  assert.deepEqual(events, [
    ["loadStart", {}],
    ["load", { source: { uri: icon, width: 64, height: 64 } }],
    ["loadEnd", {}],
  ])
})

test("images of one request share its loader, and one with no handlers isn't loaded again", async (t) => {
  const fetched = serve(t)
  const { host, place } = window()
  const first = place("image", { source: { uri: icon } })
  const second = place("image", { source: icon })
  host.commit()
  await tick()
  assert.equal(shownBy(first), shownBy(second))
  assert.deepEqual(fetched, [])
})

test("an image that can't load reports the error", async (t) => {
  serve(t, icon)
  const { host, events, place, listen } = window()
  const image = place("image", { source: { uri: icon } })
  listen(image, ["loadStart", "load", "loadEnd", "error"])
  host.commit()
  await tick()
  assert.deepEqual(events, [
    ["loadStart", {}],
    ["error", { error: `${icon} answered 404` }],
    ["loadEnd", {}],
  ])
})

test("only an image's latest source reports its load", async (t) => {
  serve(t)
  const { host, events, place, listen } = window()
  const image = place("image", { source: { uri: icon } })
  listen(image, ["load"])
  host.commit()
  host.setProp(image, "source", { uri: `${icon}?v=2` })
  host.commit()
  await tick()
  assert.deepEqual(events, [["load", { source: { uri: `${icon}?v=2`, width: 64, height: 64 } }]])
})

test("an image the app imports is NitroUI's own loader, shown as it is", () => {
  const { host, place } = window()
  const asset = new ImageLoader(async () => new ArrayBuffer(0))
  const image = place("image", { source: asset })
  host.commit()
  assert.equal(shownBy(image), asset)
  // Nothing to show takes the image away.
  host.setProp(image, "source", undefined)
  host.commit()
  assert.equal(shownBy(image), undefined)
})
