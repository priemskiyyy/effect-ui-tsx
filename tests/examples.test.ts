import assert from "node:assert/strict"
import test from "node:test"
import { MessageLog } from "@effect/ui"
import { BrowserHost } from "@effect/ui/html"
import { GlobalRegistrator } from "@happy-dom/global-registrator"
import { Effect } from "effect"
import type * as Direct from "./fixtures/direct"
import type * as Examples from "./fixtures/examples"
import { load, runDom, until } from "#support"

const examples = "tests/fixtures/examples.ts"

test("a controller runs on its own, and an unchanged field keeps the same state", async () => {
  const { filterController } = await load<typeof Examples>(examples)
  const { changeText, clear } = filterController.operations
  const empty = filterController.model.initial
  const props = { placeholder: "" }
  assert.deepEqual(changeText.update(empty, changeText.args("alone"), props), { text: "alone" })
  assert.equal(changeText.update(empty, { value: "" }, props), empty)
  assert.equal(clear.update(empty, clear.args(), props), empty)
})

test("DOM events update the Effect UI model in production and development JSX", async (t) => {
  const builds = [
    await load<typeof Examples>(examples),
    await load<typeof Examples>(examples, { jsxDev: true }),
  ]
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  for (const { FilterField } of builds) {
    const container = document.createElement("main")
    document.body.append(container)
    await runDom(
      Effect.scoped(
        Effect.gen(function* () {
          const root = yield* BrowserHost.mountEffect(
            FilterField,
            { placeholder: "Type to filter" },
            container,
          )
          yield* Effect.promise(() => until(() => container.querySelector("input")))
          const input = container.querySelector("input")
          const button = container.querySelector("button")
          assert.ok(input && button)
          assert.equal(input.placeholder, "Type to filter")
          assert.equal(button.disabled, true)
          input.value = "needle"
          input.dispatchEvent(new Event("input", { bubbles: true }))
          yield* Effect.promise(() => until(() => !button.disabled))
          assert.deepEqual(root.model(), { text: "needle" })
          button.click()
          yield* Effect.promise(() => until(() => input.value === ""))
          assert.deepEqual(root.model(), { text: "" })
        }),
      ),
    )
  }
})

test("a form submits its named fields and a checkbox reports its state", async (t) => {
  const { Preferences } = await load<typeof Examples>(examples)
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("main")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Preferences, {}, container)
        yield* Effect.promise(() => until(() => container.querySelector("form")))
        const [name, subscribed] = container.querySelectorAll("input")
        const form = container.querySelector("form")
        assert.ok(name && subscribed && form)
        subscribed.checked = true
        subscribed.dispatchEvent(new Event("input", { bubbles: true }))
        yield* Effect.promise(() => until(() => root.model()?.subscribed))
        name.value = "Ada"
        form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
        yield* Effect.promise(() =>
          until(() => container.querySelector("p")?.textContent === "Ada"),
        )
        assert.deepEqual(root.model(), { subscribed: true, savedName: "Ada" })
      }),
    ),
  )
})

test("a keyed list adds, toggles and removes rows without rebuilding the others", async (t) => {
  const { Todos } = await load<typeof Examples>(examples)
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("main")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Todos, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("form"))
        const form = container.querySelector("form")
        const draft = container.querySelector("input")
        assert.ok(form && draft)
        const submit = function* (title: string) {
          draft.value = title
          draft.dispatchEvent(new Event("input", { bubbles: true }))
          yield* settled(() => root.model()?.draft === title)
          form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
        }
        yield* submit("Write docs")
        yield* settled(() => root.model()?.todos.length === 1)
        // A blank draft adds nothing.
        yield* submit("  ")
        yield* submit(" Ship ")
        yield* settled(() => root.model()?.todos.length === 2)
        const rows = () => [...container.querySelectorAll("li")]
        assert.deepEqual(
          rows().map((row) => row.querySelector("label")?.textContent?.trim()),
          ["Write docs", "Ship"],
        )

        const [first, second] = rows()
        assert.ok(first && second)
        first.querySelector("input")?.dispatchEvent(new Event("input", { bubbles: true }))
        yield* settled(() => first.className === "todo done")
        assert.equal(container.querySelector("p")?.textContent, "1 left")
        first.querySelector("button")?.click()
        yield* settled(() => rows().length === 1)
        assert.equal(rows()[0], second)
        assert.deepEqual(root.model()?.todos, [{ id: 2, title: "Ship", done: false }])
      }),
    ),
  )
})

test("a parent passes props to a child feature and receives its events", async (t) => {
  const { FilteredList } = await load<typeof Examples>(examples)
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("main")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(FilteredList, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("input"))
        const input = container.querySelector("input")
        const clear = container.querySelector("button")
        assert.ok(input && clear)
        assert.equal(input.placeholder, "Type a fruit")
        const names = () => [...container.querySelectorAll("li")].map((row) => row.textContent)
        assert.equal(names().length, 8)
        input.value = "ap"
        input.dispatchEvent(new Event("input", { bubbles: true }))
        yield* settled(() => names().length === 3)
        assert.deepEqual(names(), ["Apple", "Apricot", "Grape"])
        assert.deepEqual(root.model(), { filter: "ap" })
        clear.click()
        yield* settled(() => names().length === 8)
        assert.deepEqual(root.model(), { filter: "" })
      }),
    ),
  )
})

test("one feature composes the others as tags inside slotted cards", async (t) => {
  const { Dashboard, memory } = await load<typeof Examples>(examples)
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Dashboard, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelectorAll(".card").length === 8)
        assert.deepEqual(
          [...container.querySelectorAll(".card > h2")].map((title) => title.textContent),
          [
            "Counter",
            "Clock",
            "Filtered list",
            "Preferences",
            "Todos",
            "Facts",
            "Search",
            "Message log",
          ],
        )
        // A child inside a slot keeps its own state.
        const toggle = container.querySelector<HTMLButtonElement>(".card h2 button")
        const count = container.querySelector<HTMLButtonElement>(".card > div button")
        assert.ok(toggle && count)
        count.click()
        yield* settled(() => count.textContent === "Clicked 1 times")
        // Closing the panel hides its slot without unmounting what is inside.
        toggle.click()
        yield* settled(() => toggle.getAttribute("aria-expanded") === "false")
        assert.equal(count.closest<HTMLElement>(".card > div")?.hidden, true)
        toggle.click()
        yield* settled(() => toggle.getAttribute("aria-expanded") === "true")
        assert.equal(count.textContent, "Clicked 1 times")
        // Effect UI's message log names the feature and the action, and the last panel shows it.
        const update = memory.entries().find((entry) => entry._tag === "Update")
        assert.ok(update?._tag === "Update" && update.path.endsWith("/Counter[]"), update?._tag)
        assert.deepEqual({ ...(update.message as object) }, { _tag: "increment" })
        assert.deepEqual(update.model, { count: 1 })
        yield* settled(() =>
          container.querySelector(".log")?.textContent?.includes("/Counter[] · increment"),
        )
        // The dashboard's own state changes without disturbing it.
        const compact = container.querySelector<HTMLInputElement>("main > label input")
        assert.ok(compact)
        compact.checked = true
        compact.dispatchEvent(new Event("input", { bubbles: true }))
        yield* settled(() => container.querySelector("main")?.className === "compact")
        assert.deepEqual(root.model(), { compact: true })
        assert.equal(count.textContent, "Clicked 1 times")
      }),
    ).pipe(Effect.provideService(MessageLog.MessageLog, memory)),
  )
})

test("a component shown without its Layers, or passed in a slot, runs with the root's services", async (t) => {
  const { Page, SearchCatalog } = await load<typeof Direct>("tests/fixtures/direct.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  const catalog = SearchCatalog.toLayer(({ query }) => Effect.succeed([`${query} from the root`]))
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        yield* BrowserHost.mountEffect(Page, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelectorAll("input").length === 2)
        const [shown, slotted] = container.querySelectorAll("input")
        assert.ok(shown && slotted)
        for (const [input, query] of [
          [shown, "tea"],
          [slotted, "jam"],
        ] as const) {
          input.value = query
          input.dispatchEvent(new Event("input", { bubbles: true }))
        }
        yield* settled(() => container.textContent?.includes("tea from the root"))
        yield* settled(() => container.textContent?.includes("jam from the root"))
      }),
    ).pipe(Effect.provide(catalog)),
  )
})

test("a feature's subscriptions run while its state asks for them", async (t) => {
  const { Clock } = await load<typeof Examples>(examples)
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Clock, { interval: 10 }, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("button"))
        const start = container.querySelector("button")
        assert.ok(start)
        assert.equal(root.model()?.ticks, 0)
        // Starting the clock starts its stream, which sends the tick action.
        start.click()
        yield* settled(() => (root.model()?.ticks ?? 0) >= 3)
        // The document subscription is always on: Escape stops the clock, which ends the stream.
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }))
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
        yield* settled(() => root.model()?.running === false)
        const stopped = root.model()?.ticks
        yield* Effect.promise(() => new Promise((resolve) => setTimeout(resolve, 60)))
        assert.equal(root.model()?.ticks, stopped)
        assert.equal(start.textContent, "Start")
      }),
    ),
  )
})

test("a feature shows a query's result and sets the document title", async (t) => {
  const { Facts, GetFact } = await load<typeof Examples>(examples)
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Facts, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        const status = () => container.querySelector("[role=status]")?.textContent
        // The query starts without a result, and its success arrives with no message sent.
        yield* settled(() => status() === "Loading…")
        yield* settled(() => status()?.startsWith("Apple seeds"))
        assert.deepEqual(root.model(), { fruit: "Apple" })
        assert.equal(document.title, "Apple")
        const choose = (name: string) =>
          [...container.querySelectorAll("button")].find((button) => button.textContent === name)
        // New state gives the query new args, and the head follows the state.
        choose("Banana")?.click()
        yield* settled(() => status()?.startsWith("A banana plant"))
        assert.equal(document.title, "Banana")
        // A failed query is a failure result, not a failed feature.
        choose("Durian")?.click()
        yield* settled(() => status() === "Nothing is known about Durian.")
        // A result that was fetched before is still cached.
        choose("Apple")?.click()
        yield* settled(() => status()?.startsWith("Apple seeds"))
      }),
    ).pipe(Effect.provide(GetFact.inMemory(5))),
  )
})
