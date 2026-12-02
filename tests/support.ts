import assert from "node:assert/strict"
import { setTimeout as delay } from "node:timers/promises"
import { Effect, Scheduler } from "effect"

export { load } from "./load.ts"

export async function until(check: () => unknown) {
  const deadline = Date.now() + 5000
  while (!check()) {
    assert.ok(Date.now() < deadline, "Timed out waiting for the host: " + document.body.innerHTML)
    await delay(5)
  }
}

/**
 * Runs a test's effect on Effect's Node scheduler. Under happy-dom the default scheduler waits on a
 * browser MessageChannel, which can leave a fiber unwoken or keep the test process alive once a
 * feature has a mount, a subscription or a query.
 */
export function runDom<A, E>(effect: Effect.Effect<A, E>) {
  return Effect.runPromise(
    effect.pipe(Effect.provideService(Scheduler.Scheduler, new Scheduler.MixedScheduler())),
  )
}
