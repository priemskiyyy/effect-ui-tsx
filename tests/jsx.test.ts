import assert from "node:assert/strict"
import test from "node:test"
import { BrowserHost, Html } from "@effect/ui/html"
import { GlobalRegistrator } from "@happy-dom/global-registrator"
import { Effect } from "effect"
import { AtomRegistry } from "effect/reactivity"
import { model, module } from "effect-ui-tsx"
import { Fragment, jsx, render } from "effect-ui-tsx/jsx-runtime"
import type * as Children from "./fixtures/children"
import type * as Composition from "./fixtures/composition"
import type * as ControlFlow from "./fixtures/control-flow"
import type * as HelpersFixture from "./fixtures/helpers"
import type * as KindsFixture from "./fixtures/kinds"
import type * as Queries from "./fixtures/queries"
import type * as Regressions from "./fixtures/regressions"
import type * as Shared from "./fixtures/shared"
import type * as Fixture from "./fixtures/showcase"
import { load, runDom, until } from "#support"

test("JSX maps attributes, state, events, keys and children onto the Effect UI builder", async (t) => {
  const { Showcase } = await load<typeof Fixture>("tests/fixtures/showcase.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("main")
  document.body.append(container)
  const select = <E extends Element = HTMLElement>(selector: string) => {
    const element = container.querySelector<E>(selector)
    assert.ok(element, selector)
    return element
  }
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Showcase, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("section"))
        assert.equal(
          container.innerHTML,
          '<section id="showcase" style="color:red" aria-busy="false" data-count="0">' +
            '<h1 style="margin: 0">0 clicks</h1>' +
            '<ul><li class="row first"><input name="a"></li><li class="row"><input name="b"></li>' +
            '<li class="row"><input name="c"></li></ul>' +
            '<a href="/elsewhere">Count</a><button type="button" value="keep">Reverse</button>' +
            '<textarea></textarea><button type="reset">Forget</button>' +
            "<details><summary>More</summary></details>" +
            // happy-dom has no showPopover(), so Effect UI draws the closed popover in place, hidden.
            '<div hx-get="/more" inert="" hidden=""></div>' +
            '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"></circle></svg>' +
            '<p><em>from the builder</em></p><h2 draggable="true">Builder props</h2>' +
            '<input type="checkbox"><ol></ol><fancy-note tone="warm">A custom element</fancy-note>' +
            "<footer>Done reading</footer></section>",
        )
        // A mount runs against the element's node, and its result arrives as an action.
        yield* settled(() => root.model()?.tag === "H2")
        // A DOM property is set on the node. It is not an attribute.
        assert.equal(select<HTMLInputElement>("input[type=checkbox]").indeterminate, true)

        // A tuple handler carries Effect UI's event options.
        const click = new MouseEvent("click", { bubbles: true, cancelable: true })
        select("a").dispatchEvent(click)
        assert.ok(click.defaultPrevented)
        yield* settled(() => root.model()?.count === 1)
        yield* settled(() => select<HTMLDetailsElement>("details").open)
        select("a").click()
        yield* settled(() => container.querySelector("details p")?.textContent === "many")
        assert.equal(select("section").dataset.count, "2")

        // A handler may return no message, and a textarea takes its value as state.
        const note = select<HTMLTextAreaElement>("textarea")
        note.dispatchEvent(new KeyboardEvent("keydown", { key: "a", bubbles: true }))
        note.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
        yield* settled(() => note.value === "entered")
        assert.equal(root.model()?.note, "entered")
        select("button[type=reset]").click()
        yield* settled(() => note.value === "")

        // A custom element reports its own events.
        select("fancy-note").dispatchEvent(new CustomEvent("dismissed", { bubbles: true }))
        yield* settled(() => root.model()?.count === 3)

        // A message is a handler too. Keyed rows move with their DOM nodes.
        const first = select("input[name=a]")
        select("button[type=button]").click()
        yield* settled(() => select("section").hidden)
        assert.equal(select("ul").lastElementChild?.firstElementChild, first)
        assert.deepEqual(root.model(), { count: 3, reversed: true, note: "", tag: "H2" })
      }),
    ),
  )
})

test("TSX features and hand-written Effect UI components embed each other", async (t) => {
  const { Page } = await load<typeof Composition>("tests/fixtures/composition.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("main")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        yield* BrowserHost.mountEffect(Page, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("output"))
        const [count, , one, two, three, step, back] = container.querySelectorAll("button")
        assert.ok(count && one && two && three && step && back)
        // The TSX counter keeps its own state inside the hand-written page.
        count.click()
        yield* settled(() => count.textContent === "Clicked 1 times")
        // The hand-written rating reports its event to the TSX feature around it.
        two.click()
        yield* settled(() => container.querySelector("output")?.textContent === "2")

        // A TSX feature starts from its props and reports its events to the hand-written page.
        const reached = () => container.querySelector("main > p")?.textContent
        assert.equal(step.textContent, "1 of 3")
        step.click()
        yield* settled(() => step.textContent === "2 of 3")
        assert.equal(reached(), "")
        step.click()
        yield* settled(() => reached() === "3")
        back.click()
        yield* settled(() => reached() === "3,1")
        // The count is already 1, so set reports nothing this time.
        back.click()
        step.click()
        yield* settled(() => step.textContent === "2 of 3")
        assert.equal(reached(), "3,1")
      }),
    ),
  )
})

test("a view renders one root node", () => {
  const host = { text: (value: string) => ({ value }) } as unknown as Html.H<never>
  assert.deepEqual(
    render(() => "plain text", host),
    { value: "plain text" },
  )
  const fragment = jsx(Fragment, { children: ["a", "b"] })
  assert.throws(() => render(fragment, host), /one root node/)
  assert.throws(() => render(jsx(Fragment, {}), host), /one root node/)
  assert.throws(() => render(() => null, host), /one root node/)
})

test("a model infers primitive schemas and asks for one otherwise", () => {
  const inferred = model({ name: "", age: 0, active: false })
  assert.deepEqual(Object.keys(inferred.fields), ["name", "age", "active"])
  assert.throws(() => model({ tags: [] } as never), /Provide an Effect schema for field "tags"/)
  // The descriptor is read by the compiler. At run time it only returns its options.
  assert.deepEqual(module({ name: "FilterField" }), { name: "FilterField" })
})

test("views use if, switch, loops, falsy children, spread props and a changing root", async (t) => {
  const { Flow } = await load<typeof ControlFlow>("tests/fixtures/control-flow.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("main")
  document.body.append(container)
  const select = <E extends Element = HTMLElement>(selector: string) => {
    const element = container.querySelector<E>(selector)
    assert.ok(element, selector)
    return element
  }
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        yield* BrowserHost.mountEffect(Flow, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("section"))
        assert.equal(
          container.innerHTML,
          '<section><h1>Flow</h1><div id="status-slot"><p id="status">idle</p></div>' +
            '<ul><li class="row">0</li></ul><div id="mixed"><span>0</span><input name="sibling"></div>' +
            '<i id="ternary">no</i><p id="falsy">0zero, one item</p><input name="spread">' +
            '<button type="button" id="next">Next</button>' +
            '<button type="button" id="grow">Grow</button><footer>0 of 5</footer></section>',
        )

        // An input after an unkeyed list keeps its node and its text when the list grows.
        const sibling = select<HTMLInputElement>("input[name=sibling]")
        sibling.value = "typed"
        select("#grow").click()
        yield* settled(() => container.querySelectorAll("li").length === 2)
        assert.equal(
          select("#mixed").innerHTML,
          '<span>0</span><span>1</span><input name="sibling">',
        )
        assert.equal(select("input[name=sibling]"), sibling)
        assert.equal(sibling.value, "typed")
        assert.equal(select("#falsy").textContent, "0zero, 2 items")

        // Each step takes another branch.
        const step = (html: string) =>
          Effect.gen(function* () {
            select("#next").click()
            yield* settled(() => select("#status-slot").innerHTML === html)
          })
        yield* step('<strong id="status">one</strong>')
        assert.equal(select("h2").textContent, "Flow")
        assert.equal(select("#and").textContent, "and")
        assert.equal(select("#ternary").tagName, "I")
        assert.equal(select<HTMLInputElement>("input[name=spread]").disabled, true)
        assert.equal(select("input[name=spread]").title, "locked")
        assert.equal(select("#falsy").textContent, "01, 2 items")
        yield* step("two")
        assert.equal(select("#ternary").tagName, "P")
        yield* step('<em id="status">three</em>')
        yield* step("")
        select("#next").click()
        yield* settled(() => container.innerHTML === '<p id="done">done</p>')
      }),
    ),
  )
})

test("a component tag fills slots, shows a fallback and reports a failed child", async (t) => {
  const { Board } = await load<typeof Children>("tests/fixtures/children.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("main")
  document.body.append(container)
  const select = (selector: string) => {
    const element = container.querySelector<HTMLElement>(selector)
    assert.ok(element, selector)
    return element
  }
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Board, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("#fragile"))
        const [filled, empty] = container.querySelectorAll("section")
        assert.ok(filled && empty)
        assert.equal(
          filled.innerHTML,
          '<header><h3>Clicked 0 times</h3></header><div><button type="button" id="click">Click</button></div>',
        )
        // A slot the parent leaves out shows nothing.
        assert.equal(empty.innerHTML, "<header></header><div></div>")

        // Slot content belongs to the parent: its handler sends the parent's action.
        select("#click").click()
        yield* settled(() => select("h3").textContent === "Clicked 1 times")

        // A failed child shows the fallback, and the parent hears of it.
        select("#break").click()
        yield* settled(() => container.querySelector("#fallback"))
        assert.equal(select("#fallback").textContent, "unavailable")
        assert.equal(container.querySelector("#fragile"), null)
        yield* settled(() => root.model()?.failures === 1)
        select("#break").click()
        yield* settled(() => container.querySelector("#fragile"))
        assert.equal(container.querySelector("#fallback"), null)
      }),
    ),
  )
})

test("cases an independent review found: silent events, custom elements, spreads, keys, init", async (t) => {
  const { Cases } = await load<typeof Regressions>("tests/fixtures/regressions.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  const select = (selector: string) => {
    const element = container.querySelector<HTMLElement>(selector)
    assert.ok(element, selector)
    return element
  }
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Cases, { start: 5 }, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("main"))
        // A custom element takes id, class, style and boolean attributes as plain attributes.
        assert.equal(
          select("fancy-note").outerHTML,
          '<fancy-note id="note" class="warm" style="color: red" open="">Custom</fancy-note>',
        )
        // Children that arrive through a spread survive a key written after it.
        assert.equal(select("#items").innerHTML, '<li title="spread">kept</li>')
        // Each row keeps the key its list gave it, so two rows with the same inner key coexist.
        assert.equal(select("#rows").innerHTML, "<li>a</li><li>b</li>")
        // A function child may return JSX.
        assert.equal(select("#nested").innerHTML, "<b>from a function child</b>")
        // An element with no props and no children renders empty, as HTML and as SVG.
        assert.equal(select("#empty").innerHTML, "<span></span><svg><path></path></svg><i></i>")

        // A field with a starting value keeps what the user types when the view renders again.
        const started = container.querySelector<HTMLInputElement>("#started")
        assert.ok(started)
        assert.equal(started.value, "start")
        assert.equal(container.querySelector<HTMLInputElement>("#boxed")?.checked, true)
        started.value = "typed"
        select("#increment").click()
        yield* settled(() => root.model()?.count === 6)
        assert.equal(started.value, "typed")
        select("#restart").click()
        yield* settled(() => root.model()?.count === 5)

        // An event nobody handles leaves the parent standing.
        const [silent, heard] = container.querySelectorAll<HTMLButtonElement>(".bell")
        assert.ok(silent && heard)
        silent.click()
        heard.click()
        yield* settled(() => select("#checks").textContent === "1")
        assert.ok(container.querySelector("main"))

        // A custom element's event in lower case is listened to, not written as an attribute.
        select("fancy-note").dispatchEvent(new CustomEvent("folded", { bubbles: true }))
        yield* settled(() => root.model()?.count === 6)
        // reset goes back to the initial state computed from the props.
        select("#restart").click()
        yield* settled(() => root.model()?.count === 5)
      }),
    ),
  )
})

test("a feature embeds a declared component and leaves its Layer to whoever mounts it", async (t) => {
  const { Host, GetFact } = await load<typeof Children>("tests/fixtures/children.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        yield* BrowserHost.mountEffect(Host, {}, container)
        const status = () => container.querySelector("[role=status]")?.textContent
        yield* Effect.promise(() => until(() => status()?.startsWith("Apple seeds")))
      }),
    ).pipe(
      // The embedded feature's query is provided here, once, for the whole tree.
      Effect.provide(GetFact.inMemory(5)),
    ),
  )
})

test("a feature reads a query per id and a list that loads a page at a time", async (t) => {
  const { Directory, GetUser, ListMessages, firstPages } = await load<typeof Queries>(
    "tests/fixtures/queries.tsx",
  )
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  const text = (selector: string) => container.querySelector(selector)?.textContent
  const click = (id: string) => container.querySelector<HTMLButtonElement>(`#${id}`)?.click()
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Directory, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        // One entry per id, and another when the ids in the state grow.
        yield* settled(() => text("#users") === "User A")
        click("add")
        yield* settled(() => text("#users") === "User AUser B")

        // The list starts with one page, and loads the next when an action asks for it.
        yield* settled(() => text("#feed") === "message 0")
        click("more")
        yield* settled(() => text("#feed") === "message 0, message 1")
        // A query whose args come from another query follows it.
        yield* settled(() => text("#author") === "User AUTHOR OF 2")
        click("more")
        yield* settled(() => text("#feed") === "message 0, message 1, message 2")
        assert.equal(container.querySelector<HTMLElement>("#feed")?.dataset.more, "End")

        // Each new page was announced to the feature as an action.
        assert.ok((root.model()?.feedChanges ?? 0) >= 3)
        // A transition reads the list as it stands.
        click("count")
        yield* settled(() => root.model()?.seen === 3)

        // Reloading drops the pages and starts from the first again.
        const before = firstPages.loaded
        click("again")
        yield* settled(() => text("#feed") === "message 0")
        assert.equal(firstPages.loaded, before + 1)
      }),
    ).pipe(Effect.provide([GetUser.layer, ListMessages.layer])),
  )
})

test("two features read one shared value, and one of them writes it", async (t) => {
  const { ThemePage } = await load<typeof Shared>("tests/fixtures/shared.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        yield* BrowserHost.mountEffect(ThemePage, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        const badge = () => container.querySelector("output")?.textContent
        yield* settled(() => badge() === "light")
        const button = container.querySelector("button")
        assert.equal(button?.textContent, "Switch from light")
        // The write is a command, and both readers render again with the new value.
        button?.click()
        yield* settled(() => badge() === "dark")
        assert.equal(button?.textContent, "Switch from dark")
      }),
      // The shared atom lives in a registry, which the page's mount provides.
    ).pipe(Effect.provide(AtomRegistry.layer)),
  )
})

test("headless, lazy and kept components are tags too", async (t) => {
  const { Kinds, Login } = await load<typeof KindsFixture>("tests/fixtures/kinds.tsx")
  // What the router saves for history comes from the feature's restore step.
  const { restore } = (Login as unknown as { definition: { restore: Function } }).definition
  assert.deepEqual(restore({ email: "a@b.c", password: "secret" }, {}), {
    email: "a@b.c",
    password: "",
  })
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  const select = (selector: string) => {
    const element = container.querySelector<HTMLElement>(selector)
    assert.ok(element, selector)
    return element
  }
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        yield* BrowserHost.mountEffect(Kinds, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("#trigger"))

        // The part gave the button its attribute and its handler. The state is the component's.
        assert.equal(select("#trigger").getAttribute("aria-expanded"), "false")
        assert.equal(container.querySelector("#details"), null)
        select("#trigger").click()
        yield* settled(() => container.querySelector("#details"))
        assert.equal(select("#trigger").getAttribute("aria-expanded"), "true")
        assert.equal(select("#again").getAttribute("aria-expanded"), "true")

        // The lazy component replaces its fallback once its module has loaded.
        yield* settled(() => container.querySelectorAll("main > div > button").length === 2)
        assert.ok(container.querySelector("#again"))
        assert.equal(container.querySelector("#loading"), null)

        // A kept child keeps its count while another tab is shown. A plain one does not.
        const count = (id: string) => select(`#${id} button`)
        count("kept").click()
        yield* settled(() => count("kept").textContent === "Clicked 1 times")
        select("#tab-plain").click()
        yield* settled(() => container.querySelector("#plain button"))
        count("plain").click()
        yield* settled(() => count("plain").textContent === "Clicked 1 times")
        select("#tab-kept").click()
        yield* settled(() => container.querySelector("#kept button"))
        assert.equal(count("kept").textContent, "Clicked 1 times")
        select("#tab-plain").click()
        yield* settled(() => container.querySelector("#plain button"))
        assert.equal(count("plain").textContent, "Clicked 0 times")
      }),
    ),
  )
})

test("Effect UI's helpers work from a feature: struct updates, validation, shortcuts, focus, Markdown", async (t) => {
  const { Helpers } = await load<typeof HelpersFixture>("tests/fixtures/helpers.tsx")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const container = document.createElement("div")
  document.body.append(container)
  await runDom(
    Effect.scoped(
      Effect.gen(function* () {
        const root = yield* BrowserHost.mountEffect(Helpers, {}, container)
        const settled = (check: () => unknown) => Effect.promise(() => until(check))
        yield* settled(() => container.querySelector("article h1"))
        // A view helper that takes the host draws through a function child.
        assert.equal(container.querySelector("article h1")?.textContent, "Notes")
        assert.equal(container.querySelector("article em")?.textContent, "short")
        const canvas = container.querySelector("figure canvas")
        assert.equal(canvas?.getAttribute("width"), "20")

        // A document shortcut sends an action, whose transition evolves one field.
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }))
        yield* settled(() => root.model()?.count === 1)

        // The form's state is in the model. Submitting an empty required field fails it.
        const errors = () => container.querySelector("#errors")?.textContent?.trim()
        assert.equal(errors(), "fine")
        container
          .querySelector("form")
          ?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
        yield* settled(() => errors() === "invalid")
        const input = container.querySelector("input")
        assert.ok(input)
        input.value = "Ada"
        input.dispatchEvent(new Event("input", { bubbles: true }))
        yield* settled(() => errors() === "fine")

        // A command finds the element through the ref the view put on it.
        input.blur()
        container.querySelector<HTMLButtonElement>("#focus")?.click()
        yield* settled(() => document.activeElement === input)
      }),
    ),
  )
})
