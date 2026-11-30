import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync } from "node:fs"
import { join } from "node:path"
import { setTimeout as delay } from "node:timers/promises"
import { pathToFileURL } from "node:url"
import { Effect, Scheduler } from "effect"
import { build } from "esbuild"

// Node runs TypeScript but not TSX, so a feature is bundled the way an application would bundle it.
export async function load<Exports>(entry: string, options: { jsxDev?: boolean } = {}) {
  const cache = join(process.cwd(), ".cache")
  mkdirSync(cache, { recursive: true })
  const outfile = join(mkdtempSync(join(cache, "test-")), "entry.mjs")
  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    packages: "external",
    // Imports of a feature's module resolve to the module the compiler generated.
    resolveExtensions: [".effect-ui.ts", ".tsx", ".ts", ".jsx", ".js", ".json"],
    ...options,
  })
  const exports: Exports = await import(pathToFileURL(outfile).href)
  return exports
}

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
