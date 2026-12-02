import { Animation } from "@effect/ui-native/kit"
import type { View } from "effect-ui-tsx/native"
import { Button, Chrome, font, palettes, radius, Window, type Palette } from "../../ui/index.ts"
import type { keyboardController } from "./controller.ts"

// A phone in miniature, whose keyboard slides up when the real one does, as fast as it did.
const keys = [10, 9, 7]

const Phone = (props: { p: Palette; shown: boolean; duration: number }) => (
  <view
    style={{
      width: 98,
      height: 196,
      padding: 5,
      borderRadius: 20,
      borderCurve: "continuous",
      borderWidth: 1.5,
      borderColor: props.p.borderStrong,
      backgroundColor: props.p.surface,
    }}
  >
    <view
      style={{
        flex: 1,
        borderRadius: 15,
        borderCurve: "continuous",
        backgroundColor: props.p.muted,
        overflow: "hidden",
        justifyContent: "flex-end",
      }}
    >
      <view
        apply={Animation.style(
          { transform: [{ translateY: props.shown ? 0 : 80 }] },
          Animation.timing({ duration: props.duration }),
        )}
        style={{ height: 76, padding: 6, gap: 5, backgroundColor: props.p.border }}
      >
        {keys.map((count, row) => (
          <view key={row} style={{ flexDirection: "row", justifyContent: "center", gap: 3 }}>
            {Array.from({ length: count }, (_, key) => (
              <view
                key={key}
                style={{
                  width: 5.5,
                  height: 11,
                  borderRadius: 1.5,
                  backgroundColor: props.p.surface,
                }}
              />
            ))}
          </view>
        ))}
        <view
          style={{
            height: 11,
            marginHorizontal: 18,
            borderRadius: 1.5,
            backgroundColor: props.p.surface,
          }}
        />
      </view>
    </view>
  </view>
)

export const KeyboardView: View<typeof keyboardController> = ({ state, props, action }) => {
  const p = palettes[props.dark ? "dark" : "light"]
  const shown = state.height > 0
  return (
    <Window p={p} testID="keyboard">
      <Chrome p={p} label="Keyboard.onChange">
        <text style={{ color: p.fg, fontSize: 13, fontWeight: "600" }}>Keyboard</text>
      </Chrome>
      <view
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 22,
          paddingVertical: 20,
          paddingHorizontal: 22,
          backgroundColor: p.stage,
        }}
      >
        <Phone p={p} shown={shown} duration={state.duration} />
        <view style={{ flex: 1, gap: 4 }}>
          <text style={{ fontFamily: font.mono, color: p.fgSubtle, fontSize: 11 }}>
            {shown ? "SHOWN" : "HIDDEN"}
          </text>
          <view style={{ flexDirection: "row", alignItems: "flex-end", gap: 4 }}>
            <text
              testID="keyboard-height"
              style={{
                color: p.fg,
                fontSize: 44,
                fontWeight: "700",
                letterSpacing: -1.6,
                fontVariant: ["tabular-nums"],
              }}
            >
              {Math.round(state.height)}
            </text>
            <text style={{ color: p.fgMuted, fontSize: 15, paddingBottom: 8 }}>pt</text>
          </view>
          <text style={{ color: p.fgMuted, fontSize: 13, lineHeight: 19 }}>
            {shown
              ? `Rose in ${state.duration} ms. The phone on the left followed it.`
              : "Tap the field to bring the keyboard up."}
          </text>
        </view>
      </view>
      <view
        style={{
          flexDirection: "row",
          gap: 8,
          padding: 12,
          borderTopWidth: 1,
          borderColor: p.border,
        }}
      >
        <input
          testID="keyboard-field"
          value={state.note}
          placeholder="Type anything"
          placeholderTextColor={p.fgSubtle}
          onInput={(event) => action.type(event.value)}
          style={{
            flex: 1,
            height: 44,
            paddingHorizontal: 12,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: p.fieldBorder,
            backgroundColor: p.field,
            color: p.fg,
            fontSize: 15,
          }}
        />
        <Button
          p={p}
          testID="keyboard-done"
          kind="secondary"
          label="Done"
          disabled={!shown}
          onPress={() => action.done()}
        />
      </view>
    </Window>
  )
}
