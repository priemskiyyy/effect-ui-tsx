import { engine, type Builder, type Shorthand } from "src/runtime/core"

// The JSX engine for Effect UI's native element set, shared by the JSX runtime and the kit's tags.

// Props that call the builder method of the same name: the scroll's own settings, and an input's
// text and placeholder. The types give each only to the tag whose builder has it.
const methods = new Set([
  "ref",
  "onMount",
  "horizontal",
  "contentContainerStyle",
  "scrollEventThrottle",
  "keyboardShouldPersistTaps",
  "value",
  "placeholder",
])

// What one prop does to an element: a style, a builder call, a listener or a native prop.
function prop(element: Builder, _tag: string, name: string, value: NonNullable<unknown>): Builder {
  if (name === "style") {
    // A list merges its styles in order, as style calls do, and skips one that is false.
    let styled = element
    for (const style of Array.isArray(value) ? value : [value]) {
      styled = style ? styled.style(style) : styled
    }
    return styled
  }
  if (methods.has(name)) {
    return element[name](value)
  }
  // onPress listens for press, onPointerDown for pointerDown: the event's name as Effect UI spells it.
  if (/^on[A-Z]/.test(name)) {
    const [handler, options] = Array.isArray(value) ? value : [value]
    return element.on(name[2]!.toLowerCase() + name.slice(3), handler, options)
  }
  return element.prop(name, value)
}

export const native = engine({
  builder: (host, tag) => (host as unknown as Record<string, Builder | Shorthand>)[tag]!,
  prop,
})
