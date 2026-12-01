# Routing, devtools, testing, linting and type checking

The parts of Effect UI around a feature, and the lint rules. Back to the [README](../README.md).

## Routing

Effect UI's router needs nothing special from a feature. The route is state: the router's subscription sends an action when the address changes, and navigation is a command.

```ts
export const siteController = controller()
  .props({ route: SiteRoute })
  .init(({ route }) => ({ route }))
  .head(() => [Head.titleTemplate((title) => `${title} · effect-ui-tsx`)])
  .actions(({ on }) => ({
    changeRoute: on({ route: SiteRoute }, (_, { route }) => ({ route })),
    goHome: on({}, (state) => state).run(() =>
      Router.push(SiteRoute, SiteRoute.Home()).pipe(Command.asNoop),
    ),
  }))
  .subscriptions(({ state, action }) => [
    Router.subscription(SiteRoute, state.route, (route) => action.changeRoute({ route })),
  ])
```

The view matches the route and shows a page for each, as the [site example](../examples/site/view/SiteView.tsx) does. Mount it with `Router.props(SiteRoute)` and a router Layer such as `BrowserRouter.layerHash({ routes: SiteRoute })`.

Print a link while a view renders, as `href={SiteRoute.print(SiteRoute.Home())}`. A link printed when a file loads is written before the router is set up, and comes out wrong.

## Devtools

Effect UI's devtools work with features unchanged: every action shows with its name, its payload and the state after it. Install them from the same snapshot as Effect UI, and provide them in development:

```sh
pnpm add -D "@effect/ui-kit@https://pkg.pr.new/Effect-TS/ui/@effect/ui-kit@df04560" \
  "@effect/ui-devtools@https://pkg.pr.new/Effect-TS/ui/@effect/ui-devtools@df04560"
```

```ts
import { DevTools } from "@effect/ui-devtools"

const devtools = import.meta.env.DEV ? DevTools.layer({ position: "BottomRight" }) : Layer.empty

Effect.runFork(Layer.launch(BrowserHost.mount(App, {}, container).pipe(Layer.provide(devtools))))
```

With Vite, `DevToolsVite.plugin()` from `@effect/ui-devtools/node` starts their server next to the dev server. [apps/tasks](../apps/tasks/) is set up this way.

Underneath, the devtools read Effect UI's message log. `MessageLog.memory()` keeps that log in the page instead, which the [log example](../examples/log/) reads and shows.

## Test and render on the server

A feature is an ordinary Effect UI component, so Effect UI's own hosts run it unchanged.

A story sends messages without a view or a DOM. A message is a plain object: the action's name as its tag, next to its payload.

```ts
import { Story } from "@effect/ui/testing"

const story = yield * Story.make(FilterField, { placeholder: "Find" })
story.send({ _tag: "changeText", value: "needle" })
assert.deepEqual(story.model, { text: "needle" })
story.emitted({ _tag: "changed", text: "needle" })
```

The server host renders a feature, the features inside it and their state:

```ts
import { HtmlServer } from "@effect/ui/html"

const page = yield * HtmlServer.renderToHtml(FilteredList, {})
page.html // "<div><div><label>Filter items<input type="search" …"
```

A page rendered this way is hydrated in the browser with `HtmlHydrate.hydrate`, which takes the same component and props plus the state the server sent. The server's nodes are adopted instead of rebuilt, and query results it shipped are not fetched again.

```ts
import { HtmlHydrate } from "@effect/ui/html"

const state = JSON.parse(document.getElementById("state")!.textContent!)
Effect.runFork(Layer.launch(HtmlHydrate.hydrate(Site, Router.props(SiteRoute), container, state)))
```

The examples page is built this way: `pnpm build:examples` [renders it ahead of time](../examples/prerender.ts) into a static `index.html` with its state, and [the browser entry](../examples/main.ts) hydrates it.

All of this is covered by [tests/hosts.test.ts](../tests/hosts.test.ts).

## Check types through JSX

TypeScript gives every JSX element one type, so what a view sends and what the components in it require cannot reach the feature through JSX. [effect-ui-tsx-check](../packages/check/README.md) checks a project as `tsc -p` does, with each view read the way TypeScript reads Effect UI builder code:

```sh
pnpm add -D @priemskiyyy/effect-ui-tsx-check
pnpm effect-ui-tsx-check -p tsconfig.json
```

`--watch` checks again as files change, and prints what `tsc --watch` prints, so a VS Code task with the `$tsc-watch` problem matcher lists its errors. [How the checker works](checker.md) explains the design.

- **Each handler is checked against its own feature's message.** Another feature's action, passed in by mistake, is an error.
- **Every JSX check stays,** with the same hints, and `@ts-expect-error` applies as in the TSX.
- **Requirements can be inferred.** Declare `requirements: "inferred"` on `Register`, and a tag takes a component whose Layers are not provided yet. What it requires becomes its feature's requirement, through function views, nested features and content passed in a slot, without `.components()`, and a Layer nobody provides is an error where the root is mounted, naming the service.
- **A generic function view infers its type parameters** from its props, or takes them written out, as `<List<string> … />`.
- **It checks with the project's TypeScript 7** through its API when the project has it, and with its own TypeScript 6 otherwise.

```ts
declare module "effect-ui-tsx" {
  interface Register {
    requirements: "inferred"
  }
}
```

TypeScript alone cannot follow requirements through JSX, so declare it only in a project that is checked with `effect-ui-tsx-check`.

In VS Code, install [the extension](../packages/vscode/README.md): the editor then shows each diagnostic of the checker where the CLI reports it, and a component's inferred requirements on hover. In another editor that runs tsserver, add [the TypeScript plugin](../packages/typescript-plugin/README.md) to the tsconfig's `plugins` and run the workspace's TypeScript.

```json
{
  "compilerOptions": {
    "plugins": [{ "name": "@priemskiyyy/effect-ui-tsx-typescript-plugin" }]
  }
}
```

## Lint

Five rules keep features in the shape this page describes. They ship for both linters, from one shared implementation.

| Rule                          | Reports                                                                                         |
| ----------------------------- | ----------------------------------------------------------------------------------------------- |
| `no-generated-imports`        | An import of a generated `.effect-ui` file instead of the feature's `./module`                  |
| `type-only-view-import`       | `View` imported from a feature module as a value instead of a type                              |
| `valid-module-declaration`    | A `module()` call without a literal PascalCase `name`, or with anything but local named imports |
| `type-only-controller-import` | A controller imported as a value by a file that only uses it in `View<typeof …>` or `ViewProps` |
| `valid-component-declaration` | A `component()` call without an object literal carrying a literal PascalCase `name`             |

- **ESLint:** [eslint-plugin-effect-ui-tsx](../packages/eslint-plugin/README.md)
- **Oxlint:** [oxlint-plugin-effect-ui-tsx](../packages/oxlint-plugin/README.md)

## Effect UI's own helpers

Anything Effect UI offers as a plain function, a command or a subscription works from a feature as it is. These are tested here:

| Helper                                                                            | Used as                                                                                      |
| --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `UiStruct.evolve`                                                                 | Inside a transition, to change some fields                                                   |
| `Validation.make`                                                                 | Its state in the model with `form: Signup.State` as the schema, its functions in transitions |
| `HtmlKeyboard.shortcuts`                                                          | The handler of a document subscription                                                       |
| `HtmlCommand.focus` and its siblings                                              | A command in `.run()`, with the same ref the view puts on an element                         |
| `Markdown.view`, `Canvas.view`                                                    | A function child, `{(host) => Markdown.view(host, document)}`                                |
| `Router`, `Head`, `MessageLog`, `Story`, `HtmlScene`, `HtmlServer`, `HtmlHydrate` | As upstream documents them                                                                   |
