# Views and composition

Writing JSX, and using components inside each other. Back to the [README](../README.md).

## Write views

| JSX                                                      | Effect UI builder call                                |
| -------------------------------------------------------- | ----------------------------------------------------- |
| `onInput={handler}`, `onKeydown={handler}`               | `.on("input", handler)`, `.on("keydown", handler)`    |
| `onClick={[handler, { preventDefault: true }]}`          | `.on("click", handler, options)`                      |
| `key={id}`                                               | `.key(id)`                                            |
| `class="a"` or `class={["a", selected && "on"]}`         | `.class(...tokens)`                                   |
| `style={{ color: "red" }}` or `style="color: red"`       | `.style(style)` or the `style` attribute              |
| `value`, `checked`, `selected`, `open`, `modal`          | The state method of the same name                     |
| `disabled`, `popover={["auto", open]}`, `attrs={{}}`     | The builder method of the same name                   |
| `id`, `ref={handle}`, `draggable={data}`                 | The builder method of the same name                   |
| `properties={{ indeterminate: true }}`                   | `.prop(name, value)` for each DOM property            |
| `apply={disclosure.trigger}`                             | The part applied to the element's builder             |
| `onMount={Measure().pipe(Mount.map(toAction))}`          | `.onMount(mount)`: work that needs the element's node |
| `dropTarget={{ accepts: ["text/plain"] }}` with `onDrop` | `.dropTarget(options)`                                |
| `defaultValue="start"`, `defaultChecked` on an input     | The `value` or `checked` attribute, read once         |
| `<my-element tone="warm">`                               | `host.el("my-element")`, a custom element             |
| `<my-element onDismissed={handler}>`                     | `.on("dismissed", handler)`, a custom element's event |
| Anything else, such as `href` or `placeholder`           | `.attr(name, value)`                                  |

- **Events** are named `on` plus the capitalized Effect UI event name, so it is `onKeydown`, not `onKeyDown`. A handler receives Effect UI's plain payload, never a DOM event. It returns a message from `action`, or `undefined` to ignore the event. A message is also a handler on its own: `onClick={action.reverse(true)}`.
- **Attributes** take strings and numbers. `true` writes an empty attribute, and `false`, `null` and `undefined` omit it. `aria-*` and `data-*` attributes write `"true"` and `"false"` instead.
- **Event names are checked.** `onClik`, or React's `onKeyDown`, is a type error that suggests the nearest name, and so is an event the element does not emit, such as `onSubmit` on a `<div>`.
- **`value` is controlled.** It is set on every render, so pair it with `onInput`. For a field that only starts with a value, such as one filled from a query, use `defaultValue`.
- **Attributes use HTML's names.** `className` and `htmlFor` are type errors that say to write `class` and `for`. So are React's SVG names: write `stroke-width`, not `strokeWidth`.
- **Attribute names are not checked**, as in Effect UI's own `attr(name, value)`. A misspelled attribute is written as spelled.
- **Keys** on a list keep each row's DOM node, focus and input state when rows move. A key on a function view applies to the element that view returns.
- **Control flow** is the language's own: `if`, early returns, `switch`, loops, `&&` and ternaries. A function view may return an element, text, or `null` for nothing. `0` renders, while `null`, `undefined`, `false` and `""` render nothing.
- **Components** are tags too: `<FilterField placeholder="…" onChanged={…} />`. See [Props and events](guide.md#props-and-events).
- **Function views** are plain functions from props to JSX. Pass them the feature's `action` as a prop, typed `ViewProps["action"]`, when they need to send messages. The [todos view](../examples/todos/view/TodosView.tsx) does this.
- **The builder** is reachable from JSX. A child of the form `{(host) => host.dialog.modal(open).children(…)}` receives the Effect UI host directly.
- **The SVG `text` element** is spelled `<svgText>`, as on the Effect UI host.

A feature view must produce one root element.

## Compose with Effect UI

A feature is an ordinary Effect UI component, so a component written with `Html.component` embeds it like any other child, props and events included:

```ts
view: (h) =>
  h.main(
    FilterField(h, {
      key: "filter",
      props: { placeholder: "Search" },
      onEmit: { changed: ({ text }) => PageMessage.Filtered({ text }) },
    }),
  )
```

The other direction is the same tag as for a feature. A hand-written component with a `max` prop and a `Rated` event is `<Rating max={5} onRated={({ stars }) => action.rate(stars)} />`.

A component is only a tag once its Layers are provided. One that still requires a service is a type error that says so. Provide the Layers on the component with `Component.provide`:

```tsx
const CatalogSearch = Search.pipe(Component.provide([SearchCatalog.http(endpoint)]))

const PageView: View = () => <CatalogSearch key="search" />
```

A feature can also embed a component without providing its Layers, by declaring it. What the component requires becomes a requirement of the feature, so the Layer is provided once, where the feature is mounted:

```tsx
const shellController = controller().components({ BoardPage: Board, TaskPage }).actions(/* … */)

const ShellView: View = ({ components: { BoardPage } }) => <BoardPage key="board" />
```

With [effect-ui-tsx-check](../packages/check/README.md) and inferred requirements there is nothing to declare: `<Board key="board" />` is a tag as it is, and what it requires reaches the feature through its view. The [task board](../apps/tasks/) is written that way.

The other kinds of Effect UI component are tags as well:

```tsx
{
  /* A headless component owns behaviour and state. Its view is yours, drawn from its parts. */
}
;<Disclosure
  key="details"
  view={(disclosure) => (
    <section>
      <button type="button" apply={disclosure.trigger}>
        Details
      </button>
      {disclosure.open && <p>Shown</p>}
    </section>
  )}
/>

{
  /* A component made with Component.lazy loads from its own chunk the first time it is shown. */
}
;<SettingsPage key="settings" fallback={() => <p>Loading…</p>} />

{
  /* A kept child is found as it was left when the view shows it again, such as a tab. */
}
{
  state.tab === "profile" && <Profile key="profile" keepAlive />
}
```

`apply` gives an element the attributes and handlers a headless part holds.

A function child, `{(host) => Rating(host, { … })}`, still receives the Effect UI host for anything a tag does not cover. What it embeds is checked as a tag is: a component that still requires a service is a type error until its Layers are provided. The [composition fixture](../tests/fixtures/composition.tsx) has both directions in full.
