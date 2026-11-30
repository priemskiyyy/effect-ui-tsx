# Feature guide

What a controller can declare, step by step. Back to the [README](../README.md).

## Model state and messages

Strings, numbers and booleans receive schemas from their initial values. Pass Effect schemas as a second argument for anything richer, such as a field spanning several primitive kinds, an array, or a tagged union.

```ts
import { Schema } from "effect"
import { model } from "effect-ui-tsx"

const request = Schema.Union([
  Schema.TaggedStruct("Idle", {}),
  Schema.TaggedStruct("Ready", { value: Schema.String }),
  Schema.TaggedStruct("Failed", { reason: Schema.String }),
])

export const searchModel = model({ request: { _tag: "Idle" } }, { request })
```

`controller().actions(…)` names each message and builds it with one of three helpers.

| Helper                | Message payload   | Action in the view     |
| --------------------- | ----------------- | ---------------------- |
| `set(field)`          | The field's value | `action.name(value)`   |
| `reset(field)`        | None              | `action.name()`        |
| `on(payload, update)` | The given schemas | `action.name(payload)` |

`on` takes a pure transition. An action without a payload ignores its arguments, so `onClick={action.clear}` works directly.

```ts
export const todosController = controller().actions(({ on }) => ({
  remove: on({ id: Schema.Number }, (state, { id }) => ({
    ...state,
    todos: state.todos.filter((todo) => todo.id !== id),
  })),
}))
```

`set` and `reset` return the existing model when the field already has the requested value, and then run no command and report no event either.

TypeScript reports an unknown field, a wrong payload, a name Effect UI reserves on its message table, and a view written for a different controller.

## Props and events

A feature declares what it takes from its parent and what it reports back before its actions:

| Step                   | Declares                                                                      |
| ---------------------- | ----------------------------------------------------------------------------- |
| `.props(fields)`       | An Effect schema for each prop the parent passes in                           |
| `.events(table)`       | A payload for each event the feature reports                                  |
| `.slots(...names)`     | The slots a parent may fill with its own markup                               |
| `.queries(table)`      | The data the feature shows, read from query services                          |
| `.keyedQueries(table)` | Queries read once for each of several args                                    |
| `.head(fn)`            | What the feature puts in the document head, such as the title                 |
| `.components(table)`   | Components the feature embeds while leaving their Layers to whoever mounts it |
| `.reads(table)`        | Shared state the feature reads                                                |
| `.restore(fn)`         | What the router saves of the state for Back and Forward                       |
| `.init(fn)`            | The initial state for the props the feature mounts with                       |
| `.actions(fn)`         | The messages. This step finishes the controller                               |
| `.subscriptions(fn)`   | What the feature listens to while mounted. It follows `.actions`              |

- **Props** reach the view as `props`, and transitions, commands and events as their last argument: `on(payload, (state, message, props) => …)`. A props change re-renders the view. It does not run a transition.
- **Events** are reported with `.emit(name, payload)` on any operation. The payload function receives the next state, the message and the props. Return `undefined` from it to report nothing.
- **`.init`** replaces the model's initial value: `.init(({ start }) => ({ count: start }))`.
- **Slots** reach the view as `slots`, one outlet per name. The view places each where the parent's content belongs. See [Slots](#slots).

A parent uses the feature as a tag. It passes the props, and handles each event with an `on` prop named after it, like a DOM event:

```tsx
export const FilteredListView: View = ({ state, action }) => (
  <div>
    <FilterField
      key="filter"
      placeholder="Type a fruit"
      onChanged={({ text }) => action.filter(text)}
    />
    <ul>
      {fruit
        .filter((name) => name.toLowerCase().includes(state.filter.toLowerCase()))
        .map((name) => (
          <li key={name}>{name}</li>
        ))}
    </ul>
  </div>
)
```

The props, the event names and each event's payload are checked against the child. Mounting a feature that has props takes them as well: `BrowserHost.mount(FilterField, { placeholder: "Search" }, container)`.

A tag also takes the options Effect UI has for any child:

| On the tag                                   | Meaning                                                                     |
| -------------------------------------------- | --------------------------------------------------------------------------- |
| `key="filter"`                               | The child's identity. Change it to mount a fresh child                      |
| `fallback={(failure) => <p>Unavailable</p>}` | Shown in the child's place if it fails. Without it, a failed child is blank |
| `onFailure={() => action.childFailed()}`     | Tells this feature that the child failed                                    |
| `slots={{ title: <h2>Notes</h2> }}`          | Content for the slots the child declares                                    |
| The tag's own children                       | Content for a slot named `children`                                         |

```tsx
<Panel key="search" slots={{ title: "Search" }}>
  <CatalogSearch fallback={() => <p>Search is unavailable.</p>} />
</Panel>
```

Slot content and fallbacks belong to the view that writes them. They read its state and send its actions, not the child's.

A prop cannot be named `key`, `children`, `fallback`, `slots`, or like a handler such as `onChanged`, and an event cannot be named `failure`, because a tag already uses those names.

## Slots

A slot is a named hole in a feature's view that its parent fills. The feature owns the frame and its own state, and the parent owns what goes inside. The [panel](../examples/panel/) remembers whether it is open:

```ts
export const panelController = controller()
  .slots("title", "children")
  .actions(({ set }) => ({ setOpen: set("open") }))
```

```tsx
export const PanelView: View = ({ state, action, slots }) => (
  <section class="card">
    <h2>
      <button type="button" aria-expanded={state.open} onClick={action.setOpen(!state.open)}>
        {slots.title}
      </button>
    </h2>
    <div hidden={!state.open}>{slots.children}</div>
  </section>
)
```

- **A slot that is not placed is unmounted.** `{state.open && slots.children}` would discard what is inside each time the panel closes, including the state of components in it. Keep the slot placed and hide it, as above.
- **A feature cannot tell whether a slot was filled.** Use a prop for that.
- **A wrapper with no state needs no slots.** A function view that takes `children` is simpler.

## Commands

`.run(fn)` on an operation runs an Effect UI command after its transition. The function receives the next model, the message and the props. The command must resolve to one of the controller's own messages. TypeScript reports the operation otherwise.

```ts
search: on({ query: Schema.String }, (_, { query }) => ({
  query,
  request: { _tag: "Loading" },
})).run((_, { query }) =>
  SearchCatalog.make({ query }).pipe(
    Command.match({
      onSuccess: (results) => ({ _tag: "found" as const, results }),
      onFailure: ({ reason }) => ({ _tag: "failed" as const, reason }),
    }),
  ),
),
```

The [search example](../examples/search/controller/searchController.ts) uses a [catalog command](../examples/search/catalog.ts) with `mode: "switch"`. Typing another query interrupts the previous request. Clearing the field, clicking Cancel, or unmounting also cancels pending work. The component's requirements include the command service, so provide it when mounting:

```ts
const catalog = SearchCatalog.http(new URL("https://example.com/search"))

Effect.runFork(Layer.launch(BrowserHost.mount(Search, {}, container).pipe(Layer.provide(catalog))))
```

## Queries

A query is data the feature shows but does not own, such as a record on a server. The feature names the query and the args to read it with. Effect UI fetches it, caches one result per args, keeps the latest result beside the model, and renders again when it changes. No action and no state is involved.

```ts
export const factsController = controller()
  .queries({ fact: { query: GetFact, args: ({ state }) => ({ name: state.fruit }) } })
  .actions(({ set }) => ({ choose: set("fruit") }))
```

```tsx
export const FactsView: View = ({ state, action, queries }) => (
  <p role="status">
    {AsyncResult.match(queries.fact, {
      onInitial: () => "Loading…",
      onFailure: () => `Nothing is known about ${state.fruit}.`,
      onSuccess: ({ value }) => value,
    })}
  </p>
)
```

- **A query is a service** made with Effect UI's `Query.Service`, like [GetFact](../examples/facts/GetFact.ts). It becomes a requirement of the component, so provide its Layer when mounting or with `Component.provide`.
- **`args` reads the state and props.** When they change, the query is read with the new args. Return `undefined` to leave it off, and add `debounce` for args that follow typing.
- **A result is an `AsyncResult`** from `effect/reactivity`: initial, a success or a failure. A failed query is a result to show, not a failed feature.
- **The head and the subscriptions receive `queries` too.**

Three more things a query can be:

```ts
controller()
  // A list that loads a page at a time, made with Query.InfiniteService.
  .queries({ feed: { query: ListMessages, args: () => ({ room: "main" }) } })
  // One query read once for each of several args.
  .keyedQueries({
    users: { query: GetUser, args: ({ state }) => state.ids.map((id) => ({ id })) },
  })
  .actions(({ on }) => ({
    more: on({}, (state) => state).loadMore("feed"),
    startOver: on({}, (state) => state).reload("feed"),
    // A transition receives the results as its fourth argument.
    count: on({}, (state, _message, _props, queries) => ({
      ...state,
      users: queries.users.length,
    })),
  }))
```

- **A later `.queries()` step reads the earlier ones.** Its `args` receive `queries`, so one query can depend on another's result.
- **`.queryChanges()` after `.actions()`** sends an action when a query's result changes, for a transition that has to react to it. Showing a result needs none of this.
- **An infinite query** succeeds with `items`, `pages` and `more`. `.loadMore(name)` and `.reload(name)` on an operation ask for the next page or start over, and only accept the name of an infinite query.
- **A keyed query** is a list of entries, each with its `args` and its own `result`.

Compared with loading through a command, as the [search example](../examples/search/) does, there is no loading state in the model, no result actions, and a result fetched once is shared and cached.

## The document head

`.head()` declares what the feature puts in the page's `<head>`, from its state, props and query results. The mounted root applies it, so the title follows what is on screen even when the feature is a child.

```ts
controller()
  .queries({ fact: { query: GetFact, args: ({ state }) => ({ name: state.fruit }) } })
  .head(({ state }) => [Head.title(`${state.fruit} · effect-ui-tsx`)])
  .actions(({ set }) => ({ choose: set("fruit") }))
```

`Head` comes from `@effect/ui`. Declare `.head()` after `.queries()` to read their results in it.

## Shared state

State that features share without being parent and child has an owner, and each feature that needs it declares that it reads it. The simplest owner is an atom, shared under a name:

```ts
export const Theme = UiAtom.share(Atom.make("light").pipe(Atom.keepAlive), {
  name: "Theme",
  schema: Schema.String,
})

export const switchController = controller()
  .reads({ theme: Theme })
  .actions(({ on }) => ({
    setTheme: on({ theme: Schema.String }, (state) => state).run((_, { theme }) =>
      Theme.set(theme),
    ),
  }))
```

The view receives the value as `reads.theme` and renders again when it changes. Writing is a command, `Theme.set(value)`. A shared atom lives in an `AtomRegistry`, so provide `AtomRegistry.layer` where the app is mounted. The owner can also be a headless component that shares its state with everything inside it.

## Subscriptions

A subscription is something the feature listens to while it is mounted: a stream, or an event on the document or window. `.subscriptions()` follows `.actions()` and declares them from the current state and props. Each one sends the feature's own actions.

```ts
export const clockController = controller()
  .props({ interval: Schema.Number })
  .actions(({ on, set, reset }) => ({
    tick: on({}, (state) => ({ ...state, ticks: state.ticks + 1 })),
    setRunning: set("running"),
    restart: reset("ticks"),
  }))
  .subscriptions(({ state, props, action }) => [
    state.running &&
      Subscription.make("tick", props.interval, () =>
        Stream.tick(props.interval).pipe(Stream.map(() => action.tick())),
      ),
    HtmlSubscription.onDocument("keydown", ({ key }) =>
      key === "Escape" ? action.setRunning(false) : undefined,
    ),
  ])
```

- **The list is declared again after every change.** An entry that is `false` is off, so `state.running && …` starts the stream when the clock starts and interrupts it when the clock stops.
- **A stream is known by its name and key.** While both stay the same it keeps running. A new key, here a new interval, restarts it.
- **A subscription sends this feature's actions.** One that sends anything else is a type error.
- **What a stream requires becomes a requirement of the component**, next to what its commands need.

`Subscription` comes from `@effect/ui` and `HtmlSubscription` from `@effect/ui/html`.
