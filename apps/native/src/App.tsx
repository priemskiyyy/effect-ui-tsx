import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx/native"
import { SafeArea } from "effect-ui-tsx/native/kit"
import { Counter, counterSource } from "./features/counter/index.ts"
import { Tasks } from "./features/tasks/index.ts"
import { ApplyScheme } from "./scheme.ts"
import { Craft } from "./sections/Craft.tsx"
import { Features } from "./sections/Features.tsx"
import { Footer } from "./sections/Footer.tsx"
import { Header } from "./sections/Header.tsx"
import { Hero } from "./sections/Hero.tsx"
import { CodeWindow, lookOf, Section } from "./ui/index.ts"

// The showcase: the landing page's story, drawn as native views. Each engine's entry mounts it
// with its name and the scheme the device starts in, and provides ApplyScheme.
const appModel = model({ dark: false })

export const appController = controller(appModel)
  .props({ engine: Schema.String, initialDark: Schema.Boolean, mono: Schema.String })
  .init(({ initialDark }) => ({ dark: initialDark }))
  .actions(({ on }) => ({
    toggleScheme: on({}, (state) => ({ dark: !state.dark })).run((state) =>
      ApplyScheme.make({ scheme: state.dark ? "dark" : "light" }),
    ),
  }))

const AppView: View<typeof appController> = ({ state, props, action }) => {
  const p = lookOf(state.dark, props.mono)
  return (
    <view style={{ flex: 1, backgroundColor: p.bg }}>
      <SafeArea style={{ flex: 1 }}>
        {/* A tap on a button while the keyboard is up presses it, rather than only closing it. */}
        <scroll
          testID="page"
          keyboardShouldPersistTaps="handled"
          // Fabric's own scroll view makes room for the keyboard and lifts the focused field above
          // it, on the keyboard's curve. Effect UI has no prop for it yet, so it is set by name.
          apply={(scroll) => scroll.prop("automaticallyAdjustKeyboardInsets", true)}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 56, gap: 36 }}
        >
          <Header p={p} dark={state.dark} toggle={() => action.toggleScheme()} />
          <Hero p={p} />
          <view style={{ gap: 16 }}>
            <Counter dark={state.dark} engine={props.engine} mono={props.mono} />
            <CodeWindow file="counter.tsx" source={counterSource} mono={props.mono} testID="code" />
          </view>
          <Craft p={p} dark={state.dark} />
          <Features p={p} />
          <view style={{ gap: 16 }}>
            <Section
              p={p}
              eyebrow="Try it"
              title="A list, typed and keyed"
              text="Type a task, tick it off, clear what's done. Each row keeps its identity as the list changes."
            />
            <Tasks dark={state.dark} mono={props.mono} />
          </view>
          <Footer p={p} engine={props.engine} />
        </scroll>
      </SafeArea>
    </view>
  )
}

export const App = component({ name: "App", controller: appController, view: AppView })
