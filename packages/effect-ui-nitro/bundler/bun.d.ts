// The part of Bun's runtime plugin API preload.ts uses, so the app typechecks without Bun's types.
declare module "bun" {
  interface OnLoadArgs {
    readonly path: string
  }
  interface PluginBuilder {
    onLoad(
      options: { readonly filter: RegExp },
      callback: (args: OnLoadArgs) => { contents: string; loader: "ts" | "js" },
    ): void
  }
  export function plugin(options: {
    readonly name: string
    readonly setup: (build: PluginBuilder) => void
  }): void
}
