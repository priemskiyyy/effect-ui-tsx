// The kit's `Animation` on NitroUI: the kit's own module, but with the host's `set`. The kit's
// `set` finds a named element among the names its Fabric props record, which NitroUI's host
// doesn't fill, so `set` here finds it among the names the host records (see host/animation.ts).
export * from "@effect/ui-native/kit/Animation"
export { set } from "../host/animation.ts"
