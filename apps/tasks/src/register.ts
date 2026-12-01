// The task board is checked with effect-ui-tsx-check, which infers what each view requires: a page
// shown in the shell passes what it needs up to main.ts, where it is provided once.
declare module "effect-ui-tsx" {
  interface Register {
    requirements: "inferred"
  }
}

export {}
