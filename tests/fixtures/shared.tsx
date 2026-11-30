import { UiAtom } from "@effect/ui"
import { Schema } from "effect"
import { Atom } from "effect/reactivity"
import { component, controller, model, type View } from "effect-ui-tsx"

// State shared by features that are not parent and child: an atom, shared under a name.
export const Theme = UiAtom.share(Atom.make("light").pipe(Atom.keepAlive), {
  name: "Theme",
  schema: Schema.String,
})

// One feature writes the shared state with a command.
const switchController = controller(model({ presses: 0 }))
  .reads({ theme: Theme })
  .actions(({ on }) => ({
    setTheme: on({ theme: Schema.String }, ({ presses }) => ({ presses: presses + 1 })).run(
      (_next, { theme }) => Theme.set(theme),
    ),
  }))
const SwitchView: View<typeof switchController> = ({ action, reads }) => (
  <button
    type="button"
    onClick={action.setTheme({ theme: reads.theme === "light" ? "dark" : "light" })}
  >
    Switch from {reads.theme}
  </button>
)
export const ThemeSwitch = component({
  name: "ThemeSwitch",
  controller: switchController,
  view: SwitchView,
})

// Another only reads it, and renders again when it changes.
const badgeController = controller(model({ shown: true }))
  .reads({ theme: Theme })
  .actions(({ set }) => ({ setShown: set("shown") }))
const BadgeView: View<typeof badgeController> = ({ reads }) => <output>{reads.theme}</output>
export const ThemeBadge = component({
  name: "ThemeBadge",
  controller: badgeController,
  view: BadgeView,
})

const pageController = controller(model({ visits: 0 }))
  .components({ ThemeSwitch, ThemeBadge })
  .actions(({ on }) => ({ visit: on({}, ({ visits }) => ({ visits: visits + 1 })) }))
const PageView: View<typeof pageController> = ({ components }) => (
  <main>
    <components.ThemeSwitch key="switch" />
    <components.ThemeBadge key="badge" />
  </main>
)
export const ThemePage = component({
  name: "ThemePage",
  controller: pageController,
  view: PageView,
})
