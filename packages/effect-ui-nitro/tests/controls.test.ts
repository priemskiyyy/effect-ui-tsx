import assert from "node:assert/strict"
import { test } from "node:test"
import {
  imageRequestOf,
  indicatorLookOf,
  refreshLookOf,
  resizeModeOf,
  scrollPhasesOf,
  switchLookOf,
  switchStyleOf,
} from "../src/style/controls.ts"
import { optional } from "../src/style/values.ts"

test("a switch reads the kit's value, colors and disabled state", () => {
  assert.deepEqual(switchLookOf({ value: true }), { on: true, disabled: false })
  assert.deepEqual(
    switchLookOf({
      value: false,
      disabled: true,
      thumbColor: "#fff",
      trackColor: { false: "#000", true: "#ff0000" },
    }),
    {
      on: false,
      disabled: true,
      thumbColor: 0xffffffff,
      offColor: 0x000000ff,
      onColor: 0xff0000ff,
    },
  )
})

test("a switch keeps its own size, and rounds React Native's iOS background to it", () => {
  const size = { width: 51, height: 31 }
  assert.deepEqual(switchStyleOf({}, size), { alignSelf: "flex-start", width: 51, height: 31 })
  assert.deepEqual(switchStyleOf({ alignSelf: "center" }, undefined), { alignSelf: "center" })
  assert.deepEqual(switchStyleOf({ iosBackgroundColor: "red" }, size), {
    alignSelf: "flex-start",
    width: 51,
    height: 31,
    backgroundColor: "red",
    borderRadius: 15.5,
    iosBackgroundColor: "red",
  })
  // A style of its own wins over the switch's.
  assert.equal(
    switchStyleOf({ iosBackgroundColor: "red", borderRadius: 4 }, size)["borderRadius"],
    4,
  )
  assert.equal(switchStyleOf({ iosBackgroundColor: "red" }, undefined)["borderRadius"], 16)
})

test("a spinner animates and hides when stopped unless told otherwise", () => {
  assert.deepEqual(indicatorLookOf({}), { animating: true, large: false, hidesWhenStopped: true })
  assert.deepEqual(
    indicatorLookOf({ animating: false, size: "large", color: "#00f", hidesWhenStopped: false }),
    { animating: false, color: 0x0000ffff, large: true, hidesWhenStopped: false },
  )
})

test("a refresh control reads the kit's refreshing value and its look", () => {
  assert.deepEqual(refreshLookOf({}), { refreshing: false, offset: 0 })
  assert.deepEqual(
    refreshLookOf({
      value: true,
      tintColor: "#fff",
      title: "Pull",
      titleColor: "#000",
      progressViewOffset: 20,
    }),
    { refreshing: true, tintColor: 0xffffffff, title: "Pull", titleColor: 0x000000ff, offset: 20 },
  )
})

test("a scroll view asks for the scroll events its handlers take", () => {
  assert.deepEqual(scrollPhasesOf({}), [])
  assert.deepEqual(
    scrollPhasesOf({ scroll: () => {}, momentumScrollEnd: () => {}, press: () => {} }),
    ["scroll", "momentumEnd"],
  )
  assert.deepEqual(
    scrollPhasesOf({
      scrollBeginDrag: () => {},
      scrollEndDrag: () => {},
      momentumScrollBegin: () => {},
    }),
    ["beginDrag", "endDrag", "momentumBegin"],
  )
})

test("an image's resize mode is NitroUI's, with cover for the rest", () => {
  assert.equal(resizeModeOf("contain"), "contain")
  assert.equal(resizeModeOf("stretch"), "stretch")
  assert.equal(resizeModeOf("repeat"), "cover")
  assert.equal(resizeModeOf(undefined), "cover")
})

test("an image's source is a request to fetch, or nothing NitroUI can load", () => {
  const plain = {
    uri: "https://effect.website/icon.png",
    method: "GET",
    headers: {},
    body: undefined,
  }
  assert.deepEqual(imageRequestOf("https://effect.website/icon.png"), plain)
  assert.deepEqual(imageRequestOf({ uri: "https://effect.website/icon.png" }), plain)
  assert.deepEqual(
    imageRequestOf({
      uri: "https://effect.website/icon.png",
      method: "post",
      headers: { Authorization: "Bearer x" },
      body: "{}",
    }),
    { ...plain, method: "POST", headers: { Authorization: "Bearer x" }, body: "{}" },
  )
  // The first of several sized sources, past a bundled image's number.
  assert.deepEqual(
    imageRequestOf([3, { uri: "https://effect.website/icon.png", width: 64 }]),
    plain,
  )
  for (const nothing of [undefined, null, "", 7, { uri: "" }, { width: 3 }, []]) {
    assert.equal(imageRequestOf(nothing), undefined)
  }
})

test("an optional field is left out when it has no value", () => {
  assert.deepEqual(optional("title", undefined), {})
  assert.deepEqual(optional("title", "Pull"), { title: "Pull" })
})
