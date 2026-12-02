import { Command } from "@effect/ui"
import { Keyboard } from "@effect/ui-native/kit"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx/native"
import { font, palettes, radius } from "../theme.ts"
import { Button, elevation } from "../ui/chrome.tsx"

// A composer that floats above the page and rises with the keyboard. The kit's Keyboard reports
// each change of the keyboard; the composer sits on top of it, and the host eases the move over
// the keyboard's own slide. Done hides the keyboard with the kit's Keyboard.Dismiss.

const composerModel = model({ text: "", keyboard: 0 })

const composerController = controller(composerModel)
  .props({ dark: Schema.Boolean })
  .actions(({ on }) => ({
    typed: on({ text: Schema.String }, (state, { text }) => ({ ...state, text })),
    keyboardChanged: on({ height: Schema.Number }, (state, { height }) => ({
      ...state,
      keyboard: height,
    })),
    done: on({}, (state) => state).run(() => Keyboard.Dismiss.make().pipe(Command.asNoop)),
  }))
  .subscriptions(({ action }) => [
    Keyboard.onChange((keyboard) => action.keyboardChanged({ height: keyboard?.height ?? 0 })),
  ])

// Where the composer rests without a keyboard: clear of the home indicator.
const resting = 40

const ComposerView: View<typeof composerController> = ({ state, props, action }) => {
  const p = palettes[props.dark ? "dark" : "light"]
  const up = state.keyboard > 0
  return (
    <view
      style={{
        position: "absolute",
        left: 14,
        right: 14,
        bottom: up ? state.keyboard + 10 : resting,
        padding: 12,
        gap: 10,
        borderRadius: radius.window,
        borderCurve: "continuous",
        backgroundColor: p.surface,
        borderWidth: 1,
        borderColor: p.borderStrong,
        boxShadow: elevation(p),
      }}
    >
      <view style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <text style={{ fontFamily: font.mono, fontSize: 11, color: p.fgSubtle }}>
          Keyboard.onChange
        </text>
        <text
          testID="keyboard-height"
          style={{
            fontFamily: font.mono,
            fontSize: 11,
            fontVariant: ["tabular-nums"],
            color: up ? p.accent : p.fgSubtle,
          }}
        >
          {up ? `keyboard ${Math.round(state.keyboard)} pt` : "keyboard hidden"}
        </text>
      </view>
      <view style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <input
          testID="composer-input"
          value={state.text}
          placeholder="Tap to type. The card rises."
          onInput={({ value }) => action.typed({ text: value })}
          style={{
            flex: 1,
            height: 44,
            paddingHorizontal: 12,
            borderRadius: radius.control,
            borderCurve: "continuous",
            backgroundColor: p.field,
            borderWidth: 1,
            borderColor: up ? p.fieldBorderFocus : p.fieldBorder,
          }}
        />
        {up ? (
          <Button p={p} tone="primary" label="Done" testID="done" onPress={action.done()} />
        ) : null}
      </view>
    </view>
  )
}

export const Composer = component({
  name: "Composer",
  controller: composerController,
  view: ComposerView,
})
