import assert from "node:assert/strict"
import test from "node:test"
import { BrowserHost } from "@effect/ui/html"
import { GlobalRegistrator } from "@happy-dom/global-registrator"
import { Effect, Scheduler } from "effect"
import type * as Examples from "./fixtures/examples"
import { load, until } from "#support"

test("the host owns search commands, replaces in-flight requests, and cancels on demand and unmount", async (t) => {
  const { Search, SearchCatalog } = await load<typeof Examples>("tests/fixtures/examples.ts")
  GlobalRegistrator.register()
  t.after(() => GlobalRegistrator.unregister())
  const requests = new Map<string, { signal: AbortSignal; resolve: (r: Response) => void }>()
  t.mock.method(globalThis, "fetch", (url: URL, { signal }: { signal: AbortSignal }) => {
    const query = url.searchParams.get("q")
    assert.ok(query)
    return new Promise<Response>((resolve) => {
      requests.set(query, { resolve, signal })
    })
  })
  const container = document.createElement("main")
  document.body.append(container)
  await Effect.runPromise(
    Effect.scoped(
      BrowserHost.mountEffect(Search, {}, container).pipe(
        Effect.flatMap((instance) =>
          Effect.promise(async () => {
            await until(() => container.querySelector("input"))
            const input = container.querySelector("input")
            const cancel = container.querySelector("button")
            assert.ok(input && cancel)
            const enter = (query: string) => {
              input.value = query
              input.dispatchEvent(new Event("input", { bubbles: true }))
            }
            async function request(query: string) {
              enter(query)
              await until(() => requests.has(query))
              const req = requests.get(query)
              assert.ok(req)
              return req
            }

            const first = await request("old")
            assert.equal(instance.model()?.request._tag, "Loading")
            const latest = await request("tea")
            assert.ok(first.signal.aborted)
            first.resolve(Response.json(["stale"]))
            latest.resolve(Response.json(["Green tea"]))
            await until(() => container.textContent?.includes("Green tea"))
            assert.deepEqual(instance.model()?.request, { _tag: "Ready", results: ["Green tea"] })

            const failed = await request("down")
            failed.resolve(new Response("", { status: 503 }))
            await until(() => container.textContent?.includes("The catalog is unavailable."))
            const malformed = await request("malformed")
            malformed.resolve(Response.json([42]))
            await until(() => container.textContent?.includes("Invalid search results."))

            const cancelled = await request("cancel me")
            await until(() => !cancel.disabled)
            cancel.click()
            await until(() => cancelled.signal.aborted)
            cancelled.resolve(Response.json(["late"]))
            await until(() => container.textContent?.includes("Enter a search term."))
            assert.deepEqual(instance.model(), { query: "", request: { _tag: "Idle" } })
            const cleared = await request("clear me")
            enter("")
            await until(() => cleared.signal.aborted)
            await request("unmount")
          }),
        ),
        // Use the Node scheduler in this DOM harness so a browser MessageChannel cannot hold the test worker open.
        Effect.provideService(Scheduler.Scheduler, new Scheduler.MixedScheduler()),
        Effect.provide(SearchCatalog.http(new URL("https://catalog.example.invalid/search"))),
      ),
    ),
  )
  assert.ok(requests.get("unmount")?.signal.aborted)
})
