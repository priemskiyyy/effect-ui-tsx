import { registerHooks } from "node:module"

// Makes the host's `nitro.ts` the fake NitroUI beside this file, for the modules imported after
// this one. Node runs each test file in a process of its own, so no other file sees it.
const real = new URL("../../src/nitro.ts", import.meta.url).href
const fake = new URL("./nitro.ts", import.meta.url).href

registerHooks({
  resolve: (specifier, context, next) => {
    const resolved = next(specifier, context)
    return resolved.url === real ? { ...resolved, url: fake } : resolved
  },
})
