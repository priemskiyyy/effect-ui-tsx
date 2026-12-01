import { component, controller, model } from "effect-ui-tsx"
import { Search } from "../../examples/search/module"

export { SearchCatalog } from "../../examples/search/catalog"

// A page that shows the search without providing its catalog. Effect UI runs it with the services
// of whoever mounts the page, which is what a project that infers requirements relies on.
export const Page = component({
  name: "Page",
  controller: controller(model({})).actions(() => ({})),
  view: () => (
    <main>
      {/* @ts-expect-error A project that does not infer requirements provides a component first. */}
      <Search key="search" />
    </main>
  ),
})
