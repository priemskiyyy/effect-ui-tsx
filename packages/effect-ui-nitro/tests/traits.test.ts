import assert from "node:assert/strict"
import { test } from "node:test"
import { mergeTransform } from "../src/style/motion.ts"
import { patternOf } from "../src/style/pattern.ts"
import { accessibilityOf, inputLookOf, keyboardTapsOf, panAxisOf } from "../src/style/traits.ts"

test("a pressable is one element, labeled by its texts unless it has a label", () => {
  const button = accessibilityOf({ testID: "play", role: "button" }, true, () => "Play")
  assert.equal(button.kind, "element")
  assert.equal(button.identifier, "play")
  assert.equal(button.label, "Play")
  const row = accessibilityOf(
    { accessibilityLabel: "Ship it", role: "checkbox", accessibilityState: { checked: true } },
    true,
    () => "✓ Ship it",
  )
  assert.equal(row.label, "Ship it")
  assert.equal(row.checked, "checked")
  const plain = accessibilityOf({ testID: "card" }, false, () => "Record the demo")
  assert.equal(plain.kind, "inherit")
  assert.equal(plain.label, undefined)
  const disabled = accessibilityOf({ accessibilityState: { disabled: true } }, true, () => "Add")
  assert.equal(disabled.disabled, true)
})

test("an input's look has React Native's defaults", () => {
  const look = inputLookOf(
    { fontSize: 15, color: "#16171a" },
    { placeholderTextColor: "#8a8f98", returnKeyType: "done", keyboardType: "email-address" },
  )
  assert.equal(look.fontSize, 15)
  assert.equal(look.color.toString(16), "16171aff")
  assert.equal(look.placeholderColor?.toString(16), "8a8f98ff")
  assert.equal(look.returnKey, "done")
  assert.equal(look.keyboard, "email")
  assert.equal(look.autoCapitalize, "sentences")
  assert.equal(inputLookOf({}, {}).fontSize, 14)
})

test("keyboard taps and pan axes read the kit's values", () => {
  assert.equal(keyboardTapsOf("handled"), "handled")
  assert.equal(keyboardTapsOf(true), "always")
  assert.equal(keyboardTapsOf(undefined), "never")
  assert.equal(panAxisOf("x"), "x")
  assert.equal(panAxisOf(undefined), "free")
})

test("a stage's dots are a radial gradient tiled at the background size", () => {
  const pattern = patternOf({
    backgroundImage:
      "radial-gradient(circle at center, #c8cad0 0px, #c8cad0 1px, transparent 1.6px)",
    backgroundSize: "18px 18px",
    backgroundRepeat: "repeat",
  })!
  assert.deepEqual([pattern.tileWidth, pattern.tileHeight], [18, 18])
  assert.deepEqual(pattern.radii, [0, 1, 1.6])
  // The clear stop is the dots' color with no alpha, so the edge fades instead of darkening.
  assert.deepEqual(
    pattern.colors.map((color) => color.toString(16)),
    ["c8cad0ff", "c8cad0ff", "c8cad000"],
  )
  assert.equal(patternOf({ backgroundImage: "linear-gradient(red, blue)" }), undefined)
  assert.equal(
    patternOf({
      backgroundImage: "radial-gradient(#000 1px, transparent 2px)",
      backgroundSize: "10px",
      backgroundRepeat: "no-repeat",
    }),
    undefined,
  )
})

test("Animation.set changes a transform's numbers item by item", () => {
  const shown = [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }]
  assert.deepEqual(
    mergeTransform(shown, [{ translateX: 40 }, { translateY: 0 }, { scale: 1.03 }]),
    [{ translateX: 40 }, { translateY: 0 }, { scale: 1.03 }],
  )
  assert.deepEqual(mergeTransform(shown, [{ translateX: 12 }]), [
    { translateX: 12 },
    { translateY: 0 },
    { scale: 1 },
  ])
  assert.deepEqual(mergeTransform(undefined, [{ scale: 2 }]), [{ scale: 2 }])
})
