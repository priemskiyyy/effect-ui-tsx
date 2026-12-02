import * as Native from "@effect/ui-native/Native"
import type * as Component from "@effect/ui/Component"
import * as Renderer from "@effect/ui/Renderer"
import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import { Application, ViewController, Window } from "nitro-ui-renderer/hybrids"
import { device } from "./device.ts"
import { makeNitroHost } from "./host.ts"

// An Effect UI app on NitroUI, as `@effect/ui-native/NativeApp` makes one on Fabric:
//
//   NitroApp.register(NitroApp.mount(App, { engine: "NitroUI" }))
//
// `register` gives NitroUI the app's root, and runs the Layer for each window NitroUI opens.

/** The window an app was started in: its root view controller. */
export class Surface extends Context.Service<Surface, { readonly controller: ViewController }>()(
  "effect-ui-tsx-nitro/Surface",
) {}

/** Mounts `component` with `props` on the current window, for the life of the Layer. */
export const mount = <Name extends string, Props, Model, Msg, Events, R>(
  component: Component.Members<Name, Props, Model, Msg, Events, R, Native.Elements, any>,
  props: Component.PropsInput<Props, never, never>,
) =>
  Layer.effectDiscard(
    Surface.use(({ controller }) => {
      const made = makeNitroHost(controller)
      const services = Context.make(Renderer.Renderer, { host: made.host }).pipe(
        Context.add(Native.Host, made.operations),
        Context.add(Native.Device, device(controller, made.animateLayout)),
      )
      return Effect.provideContext(Renderer.mount(component, props, made.root), services)
    }),
  )

/** Starts the app: for each window NitroUI opens, a root view and the app mounted on it. */
export function register<E>(app: Layer.Layer<never, E, Surface>): void {
  Application.registerRoot((scene) => {
    const controller = new ViewController()
    const surface = Layer.succeedContext(Context.make(Surface, { controller }))
    Effect.runFork(Layer.launch(Layer.provide(app, surface)))
    return new Window(scene, controller)
  })
}
