import { Query } from "@effect/ui"
import { Effect, Option, Schema } from "effect"
import { AsyncResult } from "effect/reactivity"
import { component, controller, model, type View } from "effect-ui-tsx"

// A query read once per id.
export class GetUser extends Query.Service<GetUser>()("fixture/GetUser", {
  args: { id: Schema.String },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "1 minute",
}) {
  static readonly layer = this.toLayer(({ id }) => Effect.succeed(`User ${id.toUpperCase()}`))
}

const Page = Schema.Struct({
  messages: Schema.Array(Schema.Struct({ id: Schema.String, text: Schema.String })),
  next: Schema.NullOr(Schema.Number),
})

// A list that loads a page at a time. Its fetcher counts the first pages it was asked for.
export const firstPages = { loaded: 0 }
export class ListMessages extends Query.InfiniteService<ListMessages>()("fixture/ListMessages", {
  args: { room: Schema.String },
  page: Page,
  items: (page) => page.messages,
  key: (message) => message.id,
  error: Schema.Never,
  cursor: Schema.Number,
  next: (lastPage) => Option.fromNullishOr(lastPage.next),
  staleTime: "1 minute",
}) {
  static readonly layer = this.toLayer(({ room }, cursor) => {
    const from = Option.getOrElse(cursor, () => 0)
    if (from === 0) {
      firstPages.loaded++
    }
    return Effect.succeed({
      messages: [{ id: `${room}-${from}`, text: `message ${from}` }],
      next: from < 2 ? from + 1 : null,
    })
  })
}

const directoryController = controller(
  model(
    { ids: ["a"], seen: 0, feedChanges: 0 },
    { ids: Schema.Array(Schema.String), seen: Schema.Number, feedChanges: Schema.Number },
  ),
)
  .queries({ feed: { query: ListMessages, args: () => ({ room: "main" }) } })
  .keyedQueries({
    users: { query: GetUser, args: ({ state }) => state.ids.map((id) => ({ id })) },
  })
  // A later step reads the results of the queries declared before it.
  .queries({
    author: {
      query: GetUser,
      args: ({ queries }) =>
        AsyncResult.isSuccess(queries.feed)
          ? { id: `author of ${queries.feed.value.items.length}` }
          : undefined,
    },
  })
  .actions(({ on }) => ({
    add: on({ id: Schema.String }, (state, { id }) => ({ ...state, ids: [...state.ids, id] })),
    more: on({}, (state) => state).loadMore("feed"),
    again: on({}, (state) => state).reload("feed"),
    noteFeed: on({}, (state) => ({ ...state, feedChanges: state.feedChanges + 1 })),
    // A transition may read what the queries hold.
    count: on({}, (state, _message, _props, queries) => ({
      ...state,
      seen: AsyncResult.isSuccess(queries.feed) ? queries.feed.value.items.length : -1,
    })),
  }))
  // An action is sent each time the list changes, for a transition that must react to it.
  .queryChanges(({ action }) => ({ feed: () => action.noteFeed() }))

const DirectoryView: View<typeof directoryController> = ({ state, action, queries }) => (
  <main>
    <ul id="users">
      {queries.users.map(({ args, result }) => (
        <li key={args.id}>
          {AsyncResult.match(result, {
            onInitial: () => "…",
            onFailure: () => "?",
            onSuccess: ({ value }) => value,
          })}
        </li>
      ))}
    </ul>
    {AsyncResult.match(queries.feed, {
      onInitial: () => <p id="feed">Loading</p>,
      onFailure: () => <p id="feed">Failed</p>,
      onSuccess: ({ value }) => (
        <p id="feed" data-more={value.more._tag}>
          {value.items.map((message) => message.text).join(", ")}
        </p>
      ),
    })}
    <output>{state.seen}</output>
    <p id="author">
      {AsyncResult.match(queries.author, {
        onInitial: () => "Waiting",
        onFailure: () => "?",
        onSuccess: ({ value }) => value,
      })}
    </p>
    <button type="button" id="add" onClick={action.add({ id: "b" })}>
      Add
    </button>
    <button type="button" id="more" onClick={action.more}>
      More
    </button>
    <button type="button" id="again" onClick={action.again}>
      Again
    </button>
    <button type="button" id="count" onClick={action.count}>
      Count
    </button>
  </main>
)

export const Directory = component({
  name: "Directory",
  controller: directoryController,
  view: DirectoryView,
})
