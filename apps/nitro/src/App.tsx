import { Command } from "@effect/ui"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx/native"
import { Pressable, SafeArea } from "effect-ui-tsx/native/kit"
import { Composer } from "./features/composer.tsx"
import { Counter } from "./features/counter.tsx"
import { Drag } from "./features/drag.tsx"
import { Motion } from "./features/motion.tsx"
import { ApplyScheme } from "./scheme.ts"
import { font, palettes, radius } from "./theme.ts"
import { Chip, gradient } from "./ui/chrome.tsx"

// The app's one page, in the landing page's style: a header with the engine it runs on and a
// light and dark switch, then a window for each example, and a composer that floats above them
// and rises with the keyboard.

const appModel = model({ dark: null }, { dark: Schema.NullOr(Schema.Boolean) })

const appController = controller(appModel)
  .props({ engine: Schema.String, initialDark: Schema.Boolean })
  .actions(({ on }) => ({
    setScheme: on({ dark: Schema.Boolean }, (_, { dark }) => ({ dark })).run((_, { dark }) =>
      ApplyScheme.make({ dark }).pipe(Command.asNoop),
    ),
  }))

const AppView: View<typeof appController> = ({ state, props, action }) => {
  const dark = state.dark ?? props.initialDark
  const p = palettes[dark ? "dark" : "light"]
  return (
    <view style={{ flex: 1, backgroundColor: p.bg }}>
      <SafeArea style={{ flex: 1 }}>
        <scroll
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 12,
            paddingBottom: 150,
            gap: 18,
          }}
        >
          <view
            style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
          >
            <view style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <view
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 7,
                  borderCurve: "continuous",
                  backgroundImage: gradient(p),
                }}
              />
              <text style={{ fontFamily: font.mono, fontSize: 14, fontWeight: "600", color: p.fg }}>
                effect-ui-tsx
              </text>
            </view>
            <Pressable
              testID="scheme"
              role="button"
              accessibilityLabel={dark ? "Switch to light" : "Switch to dark"}
              onPress={action.setScheme({ dark: !dark })}
              pressedStyle={{ opacity: 0.7 }}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: p.border,
                backgroundColor: p.surface,
              }}
            >
              <text style={{ fontSize: 13, fontWeight: "500", color: p.fgMuted }}>
                {dark ? "☾  Dark" : "☀  Light"}
              </text>
            </Pressable>
          </view>
          <view style={{ gap: 10, paddingTop: 6 }}>
            <Chip p={p} label={props.engine} dot={p.successFill} />
            <text style={{ fontSize: 34, lineHeight: 38, fontWeight: "700", color: p.fg }}>
              Plain TSX.
            </text>
            <text style={{ fontSize: 34, lineHeight: 38, fontWeight: "700", color: p.accent }}>
              Native views.
            </text>
            <text style={{ fontSize: 16, lineHeight: 23, color: p.fgMuted }}>
              Effect UI's native element set, written as TSX and drawn by NitroUI's own UIKit views.
              No React in the bundle.
            </text>
          </view>
          <Counter dark={dark} />
          <Drag dark={dark} />
          <Motion dark={dark} />
          <text
            style={{
              textAlign: "center",
              fontFamily: font.mono,
              fontSize: 11,
              color: p.fgSubtle,
              paddingTop: 6,
            }}
          >
            effect-ui-tsx · Effect UI · NitroUI
          </text>
        </scroll>
      </SafeArea>
      <Composer dark={dark} />
    </view>
  )
}

export const App = component({ name: "App", controller: appController, view: AppView })
