import { Command } from "@effect/ui"
import * as Renderer from "@effect/ui/Renderer"
import { Linking, Share } from "@effect/ui-native/kit"
import * as Native from "@effect/ui-native/Native"
import { Effect, Option, Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx/native"
import { Pressable, RefreshControl, SafeArea } from "effect-ui-tsx/native/kit"
import { Counter, counterSource } from "./features/counter/index.ts"
import { SyncCard } from "./features/sync/index.ts"
import { Tasks } from "./features/tasks/index.ts"
import { ApplyScheme } from "./scheme.ts"
import { Craft } from "./sections/Craft.tsx"
import { Features } from "./sections/Features.tsx"
import { Footer } from "./sections/Footer.tsx"
import { Header } from "./sections/Header.tsx"
import { Hero } from "./sections/Hero.tsx"
import { News } from "./sections/News.tsx"
import { CodeWindow, elevation, lookOf, radius, Section } from "./ui/index.ts"

// The showcase: the landing page's story, drawn as native views. Each engine's entry mounts it
// with its name and the scheme the device starts in, and provides ApplyScheme.
const appModel = model({
  dark: false,
  /** Scrolled past the hero, so the page offers a way back to the top. */
  away: false,
  syncing: false,
  synced: 0,
  cellular: false,
  /** What's new is open, in its sheet. */
  news: false,
})

// How far down the page is before it offers a way back to the top.
const awayFrom = 640

/** The page's scroll view, which the way back to the top scrolls. */
const page = Native.ref("page")

const ToTop = Command.make("Showcase.toTop", {}, () =>
  Effect.flatMap(
    Renderer.Refs.use((refs) => refs.lookup(page)),
    (node) =>
      Native.Host.useSync((host) => {
        if (Option.isSome(node)) {
          host.scrollTo(node.value, 0, 0, true)
        }
      }),
  ),
)

/** Where the project lives, which the footer shares and opens. */
const repository = "https://github.com/priemskiyyy/effect-ui-tsx"

// A sync as an app would run one: a moment of work, then done.
const Sync = Command.make("Showcase.sync", {}, () =>
  Effect.sleep("1200 millis").pipe(Effect.as({ _tag: "synced" as const })),
)

export const appController = controller(appModel)
  .props({ engine: Schema.String, initialDark: Schema.Boolean, mono: Schema.String })
  .init(({ initialDark }) => ({ ...appModel.initial, dark: initialDark }))
  .actions(({ on, set }) => ({
    toggleScheme: on({}, (state) => ({ ...state, dark: !state.dark })).run((state) =>
      ApplyScheme.make({ scheme: state.dark ? "dark" : "light" }),
    ),
    scrolled: on({ away: Schema.Boolean }, (state, { away }) => ({ ...state, away })),
    toTop: on({}, (state) => state).run(() => ToTop.make({}).pipe(Command.asNoop)),
    // A sync asked for while one runs does nothing more: `set` runs no command for no change.
    sync: set("syncing").run(() => Sync.make({})),
    synced: on({}, (state) => ({ ...state, syncing: false, synced: state.synced + 1 })),
    cellular: on({ checked: Schema.Boolean }, (state, { checked }) => ({
      ...state,
      cellular: checked,
    })),
    share: on({}, (state) => state).run(() =>
      Share.Share.make({ message: "Native apps, written as plain TSX", url: repository }).pipe(
        Command.asNoop,
      ),
    ),
    source: on({}, (state) => state).run(() =>
      Linking.Open.make({ url: repository }).pipe(Command.asNoop),
    ),
    openNews: on({}, (state) => ({ ...state, news: true })),
    closeNews: on({}, (state) => ({ ...state, news: false })),
  }))

const AppView: View<typeof appController> = ({ state, props, action }) => {
  const p = lookOf(state.dark, props.mono)
  return (
    <view style={{ flex: 1, backgroundColor: p.bg }}>
      <SafeArea style={{ flex: 1 }}>
        {/* A tap on a button while the keyboard is up presses it, rather than only closing it. */}
        <scroll
          testID="page"
          ref={page}
          keyboardShouldPersistTaps="handled"
          // Only crossing the line is news: the page renders again then, and not for each frame.
          onScroll={({ y }) =>
            y > awayFrom === state.away ? undefined : action.scrolled({ away: y > awayFrom })
          }
          // Fabric's own scroll view makes room for the keyboard and lifts the focused field above
          // it, on the keyboard's curve. Effect UI has no prop for it yet, so it is set by name.
          apply={(scroll) => scroll.prop("automaticallyAdjustKeyboardInsets", true)}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 56, gap: 36 }}
        >
          <RefreshControl
            testID="page-refresh"
            refreshing={state.syncing}
            onRefresh={() => action.sync(true)}
            tintColor={p.fgMuted}
          />
          <Header p={p} dark={state.dark} toggle={() => action.toggleScheme()} />
          <Hero p={p} onNews={() => action.openNews()} />
          <view style={{ gap: 16 }}>
            <Counter dark={state.dark} engine={props.engine} mono={props.mono} />
            <CodeWindow file="counter.tsx" source={counterSource} mono={props.mono} testID="code" />
          </view>
          <Craft p={p} dark={state.dark} />
          <view style={{ gap: 16 }}>
            <Section
              p={p}
              testID="built-in"
              eyebrow="Built in"
              title="The platform's own controls"
              text="An image, a switch and a spinner are the native ones, and so is pulling the page down to refresh."
            />
            <SyncCard
              p={p}
              syncing={state.syncing}
              synced={state.synced}
              cellular={state.cellular}
              onSync={() => action.sync(true)}
              onCellular={({ checked }) => action.cellular({ checked })}
            />
          </view>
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
          <Footer
            p={p}
            engine={props.engine}
            onShare={() => action.share()}
            onSource={() => action.source()}
          />
        </scroll>
        {state.away ? (
          <Pressable
            testID="to-top"
            onPress={() => action.toTop()}
            role="button"
            accessibilityLabel="Back to the top"
            style={{
              position: "absolute",
              right: 20,
              bottom: 20,
              height: 40,
              paddingHorizontal: 16,
              borderRadius: radius.pill,
              borderWidth: 1,
              borderColor: p.border,
              backgroundColor: p.surface,
              alignItems: "center",
              justifyContent: "center",
              boxShadow: elevation.floating(p),
            }}
            pressedStyle={{ backgroundColor: p.muted }}
          >
            <text style={{ color: p.fg, fontSize: 14, fontWeight: "600" }}>↑ Top</text>
          </Pressable>
        ) : null}
        {state.news ? <News p={p} onClose={() => action.closeNews()} /> : null}
      </SafeArea>
    </view>
  )
}

export const App = component({ name: "App", controller: appController, view: AppView })
