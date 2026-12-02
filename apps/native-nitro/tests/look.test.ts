import assert from "node:assert/strict"
import { test } from "node:test"
import { boxShadow, transform } from "../src/kit/css.ts"
import { gradientOf, lookOf, typographyOf } from "../src/host/look.ts"
import { motionOf } from "../src/host/motion.ts"

const hex = (value: number | undefined) => value?.toString(16).padStart(8, "0")

test("a view's look: colors, corners, opacity and its transform folded", () => {
  const look = lookOf({
    backgroundColor: "#ffffff",
    borderRadius: 14,
    borderCurve: "continuous",
    opacity: 0.8,
    transform: [{ translateY: 4 }, { scale: 0.96 }, { rotate: "90deg" }],
  })
  assert.equal(hex(look.background), "ffffffff")
  assert.equal(look.cornerRadius, 14)
  assert.equal(look.cornerCurve, "continuous")
  assert.equal(look.opacity, 0.8)
  assert.deepEqual(look.translate, [0, 4])
  assert.deepEqual(look.scale, [0.96, 0.96])
  assert.equal(look.rotation, 90)
})

test("only overflow hidden or a scroll clips, and pointerEvents none takes no touches", () => {
  assert.equal(lookOf({}).clips, false)
  assert.equal(lookOf({ overflow: "hidden" }).clips, true)
  assert.equal(lookOf({}, true).clips, true)
  assert.equal(lookOf({ pointerEvents: "none" }).interactive, false)
})

test("box shadows from Css.boxShadow, and React Native's iOS shadow props", () => {
  const shadows = lookOf({
    boxShadow: boxShadow("0 1px 2px #15171c12, 0 10px 28px -14px #0003"),
  }).shadows
  assert.deepEqual(
    shadows.map(({ offsetY, blurRadius, spreadDistance }) => [offsetY, blurRadius, spreadDistance]),
    [
      [1, 2, 0],
      [10, 28, -14],
    ],
  )
  assert.equal(hex(shadows[1]!.color), "00000033")
  const ios = lookOf({ shadowColor: "#000", shadowOpacity: 0.5, shadowRadius: 6 }).shadows
  assert.equal(hex(ios[0]!.color), "00000080")
})

test("CSS linear gradients, by angle or side, with optional stops", () => {
  const gradient = gradientOf("linear-gradient(90deg, #1957d2, rgba(127, 75, 220, 0.5) 80%)")!
  assert.deepEqual(gradient.colors.map(hex), ["1957d2ff", "7f4bdc80"])
  assert.equal(gradient.locations, undefined)
  assert.deepEqual(gradient.start, { x: 0, y: 0.5 })
  assert.deepEqual(
    { x: Math.round(gradient.end.x * 100) / 100, y: Math.round(gradient.end.y * 100) / 100 },
    { x: 1, y: 0.5 },
  )
  const down = gradientOf("linear-gradient(#000 0%, #fff 100%)")!
  assert.deepEqual(down.locations, [0, 1])
  assert.deepEqual(
    { x: Math.round(down.start.x * 100) / 100, y: Math.round(down.start.y * 100) / 100 },
    { x: 0.5, y: 0 },
  )
  assert.equal(gradientOf("radial-gradient(#000, #fff)"), undefined)
})

test("the gradient Css.backgroundImage makes on Fabric reads the same", () => {
  const gradient = gradientOf([
    {
      type: "linear-gradient",
      direction: { type: "keyword", value: "to right" },
      colorStops: [
        { color: 0xff1957d2, position: null },
        { color: 0xff7f4bdc, position: null },
      ],
    },
  ])!
  assert.deepEqual(gradient.colors.map(hex), ["1957d2ff", "7f4bdcff"])
  assert.deepEqual(gradient.start, { x: 0, y: 0.5 })
})

test("typography maps React Native's weights onto the four NitroUI draws", () => {
  assert.equal(typographyOf({ fontWeight: "700" }, undefined).fontWeight, "bold")
  assert.equal(typographyOf({ fontWeight: "600" }, undefined).fontWeight, "semibold")
  assert.equal(typographyOf({ fontWeight: "500" }, undefined).fontWeight, "medium")
  assert.equal(typographyOf({ fontWeight: "normal" }, undefined).fontWeight, "regular")
  const text = typographyOf({ color: "#16171a", fontSize: 76, textAlign: "right" }, 2)
  assert.equal(hex(text.color), "16171aff")
  assert.equal(text.fontSize, 76)
  assert.equal(text.textAlign, "end")
  assert.equal(text.numberOfLines, 2)
})

test("Css.transform parses translations, scales and rotations", () => {
  assert.deepEqual(transform("translateY(-2px) scale(0.98) rotate(4deg)"), [
    { translateY: -2 },
    { scale: 0.98 },
    { rotate: "4deg" },
  ])
})

test("the kit's transitions become NitroUI's animations", () => {
  assert.deepEqual(motionOf({ config: undefined }), { _tag: "Immediate" })
  // 300 ms after 100 ms: six frames of delay, then the curve.
  const frames = [0, 0, 0, 0, 0, 0, ...Array.from({ length: 19 }, (_, i) => i / 18)]
  const timing = motionOf({ config: { type: "frames", frames } })
  assert.equal(timing._tag, "Timing")
  assert.ok(timing._tag === "Timing" && Math.abs(timing.delay - 0.1) < 0.02)
  const spring = motionOf({ config: { type: "spring", stiffness: 230.2, damping: 22, mass: 1 } })
  assert.ok(spring._tag === "Spring" && spring.dampingRatio > 0.7 && spring.dampingRatio < 0.75)
})
