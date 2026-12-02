import * as Native from "@effect/ui-native/Native"
import type * as Component from "@effect/ui/Component"
import * as Renderer from "@effect/ui/Renderer"
import * as Cause from "effect/Cause"
import * as Context from "effect/Context"
import * as Effect from "effect/Effect"
import * as Layer from "effect/Layer"
import { device } from "./device/device.ts"
import { makeNitroHost } from "./host/host.ts"
import { Application, ViewController, Window } from "./nitro.ts"

// An Effect UI app on NitroUI, as `@effect/ui-native/NativeApp` makes one on Fabric:
//
//   NitroApp.register(NitroApp.mount(App, { engine: "NitroUI" }))
//
// `register` gives NitroUI the app's root, and runs the Layer for each window NitroUI opens.

/** The window an app was started in, and its root view controller. */
export class Surface extends Context.Service<
  Surface,
  { readonly window: Window; readonly controller: ViewController }
>()("effect-ui-nitro/Surface") {}

type Props<P> = Component.PropsInput<P, never, never>

// Props as given, or the Effect that makes them.
const propsOf = <P, E, R>(props: Props<P> | Effect.Effect<Props<P>, E, R>) =>
  (Effect.isEffect(props) ? props : Effect.succeed(props)) as Effect.Effect<Props<P>, E, R>

/**
 * Mounts `component` with `props` on the current window, for the life of the Layer. `props` may
 * be an Effect, which runs once the window exists, as reading the system's appearance needs.
 */
export const mount = <Name extends string, P, Model, Msg, Events, R, PE = never, PR = never>(
  component: Component.Members<Name, P, Model, Msg, Events, R, Native.Elements, any>,
  props: Props<P> | Effect.Effect<Props<P>, PE, PR>,
) =>
  Layer.effectDiscard(
    Surface.use(({ window, controller }) =>
      Effect.flatMap(propsOf(props), (props) => {
        const made = makeNitroHost(controller)
        const services = Context.make(Renderer.Renderer, { host: made.host }).pipe(
          Context.add(Native.Host, made.operations),
          Context.add(
            Native.Device,
            device(controller, window.screen.displayScale, made.easeLayouts),
          ),
        )
        return Effect.provideContext(Renderer.mount(component, props, made.root), services)
      }),
    ),
  )

/** Starts the app: for each window NitroUI opens, a root view and the app mounted on it. */
export function register<E>(app: Layer.Layer<never, E, Surface>): void {
  Application.registerRoot((scene) => {
    const controller = new ViewController()
    // The window first: the app may read what only a window knows, such as its appearance.
    const window = new Window(scene, controller)
    const surface = Layer.succeedContext(Context.make(Surface, { window, controller }))
    // An app that fails to start says why in NitroUI's error overlay.
    Effect.runFork(
      Layer.launch(Layer.provide(app, surface)).pipe(
        Effect.tapCause((cause) => Effect.sync(() => console.error(Cause.pretty(cause)))),
      ),
    )
    return window
  })
}
