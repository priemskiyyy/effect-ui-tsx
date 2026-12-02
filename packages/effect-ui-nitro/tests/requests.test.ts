import assert from "node:assert/strict"
import { test } from "node:test"
import {
  accessibilityNames,
  alertRequestOf,
  alertValueOf,
  schemeOf,
  shareRequestOf,
} from "../src/device/requests.ts"

test("an alert reads React Native's buttons by index, and the keys of those that stand out", () => {
  assert.deepEqual(
    alertRequestOf({
      title: "Clear 3 done tasks?",
      message: "They leave the list for good.",
      buttons: [{ 0: "Keep" }, { 1: "Clear" }],
      cancelButtonKey: "0",
      destructiveButtonKey: "1",
    }),
    {
      title: "Clear 3 done tasks?",
      message: "They leave the list for good.",
      buttons: ["Keep", "Clear"],
      input: "none",
      keyboard: "standard",
      cancelIndex: 0,
      destructiveIndex: 1,
    },
  )
  assert.deepEqual(alertRequestOf({}), { buttons: [], input: "none", keyboard: "standard" })
  assert.deepEqual(
    alertRequestOf({
      buttons: [{ 0: "OK" }],
      type: "login-password",
      defaultValue: "me",
      keyboardType: "email-address",
      preferredButtonKey: "0",
      cancelButtonKey: "none",
    }),
    {
      buttons: ["OK"],
      input: "login",
      keyboard: "email",
      defaultValue: "me",
      preferredIndex: 0,
    },
  )
  assert.equal(alertRequestOf({ type: "plain-text" }).input, "plain")
  assert.equal(alertRequestOf({ type: "secure-text" }).input, "secure")
})

test("an alert's fields answer as React Native's do", () => {
  assert.equal(alertValueOf("none", []), undefined)
  assert.equal(alertValueOf("plain", ["Ship it"]), "Ship it")
  assert.deepEqual(alertValueOf("login", ["me", "secret"]), { login: "me", password: "secret" })
  assert.deepEqual(alertValueOf("login", []), { login: "", password: "" })
})

test("a share reads its message, URL and subject, and the activities to leave out", () => {
  assert.deepEqual(
    shareRequestOf({
      message: "Native apps, written as plain TSX",
      url: "https://github.com/priemskiyyy/effect-ui-tsx",
      subject: "effect-ui-tsx",
      excludedActivityTypes: ["com.apple.UIKit.activity.Print", 3],
    }),
    {
      message: "Native apps, written as plain TSX",
      url: "https://github.com/priemskiyyy/effect-ui-tsx",
      subject: "effect-ui-tsx",
      excluded: ["com.apple.UIKit.activity.Print"],
    },
  )
  assert.deepEqual(shareRequestOf({}), { excluded: [] })
})

test("each accessibility setting has React Native's iOS getter and event", () => {
  assert.deepEqual(accessibilityNames.reduceMotion, [
    "getCurrentReduceMotionState",
    "reduceMotionChanged",
  ])
  assert.equal(Object.keys(accessibilityNames).length, 7)
})

test("a color scheme is light, dark, or the system's", () => {
  assert.equal(schemeOf("dark"), "dark")
  assert.equal(schemeOf(null), "auto")
})
