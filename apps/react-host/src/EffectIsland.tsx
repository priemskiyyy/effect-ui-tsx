import type { Component } from "@effect/ui"
import { BrowserHost } from "@effect/ui/html"
import { Fiber, Layer } from "effect"
import type { Mountable } from "effect-ui-tsx"
import { useEffect, useRef } from "react"
import { islands } from "./runtime"

/**
 * Mounts an Effect UI component inside a React tree and unmounts it with the React component.
 * `onEmit` receives the events the feature reports, each as `{ _tag: "name", ...payload }`.
 */
export function EffectIsland<Props, Events>(island: {
  component: Mountable<Props, Events>
  // What Effect UI mounts with: the props, or an Effect that makes them.
  props: Component.PropsInput<NoInfer<Props>>
  onEmit?: (event: Events) => void
}) {
  const container = useRef<HTMLDivElement>(null)
  // The latest callback, so a new function on each React render does not remount the island.
  const onEmit = useRef(island.onEmit)
  useEffect(() => {
    onEmit.current = island.onEmit
  })

  // ponytail: a props change mounts the feature again, which resets its state. Props are plain
  // data described by schemas, so their JSON says whether they changed. To keep the state
  // instead, mount with `BrowserHost.mountEffect` and call `setProps` on the root it returns.
  const propsJson = JSON.stringify(island.props)

  useEffect(() => {
    if (!container.current) {
      return
    }
    // Each run of the effect mounts into an element of its own and removes it on cleanup. Under
    // StrictMode, which runs the effect twice, the second mount therefore starts from an empty
    // element however long the first one takes to tear down.
    const element = container.current.appendChild(document.createElement("div"))
    const fiber = islands.runFork(
      Layer.launch(
        BrowserHost.mount(island.component, island.props, element, {
          // React's page owns the document head.
          head: false,
          onEmit: (event) => onEmit.current?.(event),
        }),
      ),
    )
    return () => {
      element.remove()
      islands.runFork(Fiber.interrupt(fiber))
    }
  }, [island.component, propsJson])

  return <div ref={container} />
}
