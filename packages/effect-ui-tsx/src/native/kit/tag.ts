// How a kit element becomes a tag: where each prop goes, and the element the kit made, placed as
// the tag it draws would be.
import type { JSX } from "src/native/runtime/jsx"
import { native } from "src/native/runtime/engine"
import type { Builder, Host, Props } from "src/runtime/core"
import type { ActionMessage } from "src/runtime/jsx"

/** The message a kit tag's handlers return. */
export type Message = ActionMessage
// The props of a native tag, without those a kit element takes for itself.
export type TagProps<K extends keyof JSX.Elements, Own> = Omit<JSX.Elements[K], keyof Own> & Own

/** Where a kit element's props go: to the kit's options, to the kit's own props, or to the element. */
export interface Routes {
  readonly tag: string
  readonly options?: ReadonlyArray<string>
  readonly props?: ReadonlyArray<string>
}

// A kit element as a tag: a view that, once it has its host, asks the kit for the element and
// gives it the rest of the props, as the tag it draws would get them.
export function kitTag<P>(
  // Each tag's props type checks the options, so the router hands them on as they are.
  make: (h: never, options: never) => unknown,
  routes: Routes,
  prepare: (options: Record<string, unknown>, h: Host) => void = () => {},
): (props: P) => JSX.Element {
  return (props) =>
    ((h: Host, key?: string) => {
      const options: Record<string, unknown> = {}
      const own: Record<string, unknown> = {}
      const rest: Props = {}
      for (const [name, value] of Object.entries(props as Props)) {
        if (routes.options?.includes(name)) {
          options[name] = value
          continue
        }
        if (routes.props?.includes(name)) {
          own[name] = value
          continue
        }
        rest[name] = value
      }
      if (routes.props !== undefined) {
        options["props"] = own
      }
      prepare(options, h)
      return native.place(routes.tag, make(h as never, options as never) as Builder, rest, h, key)
    }) as unknown as JSX.Element
}
