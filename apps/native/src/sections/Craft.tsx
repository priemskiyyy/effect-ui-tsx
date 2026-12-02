import { Deck } from "../features/deck/index.ts"
import { KeyboardDemo } from "../features/keyboard/index.ts"
import { Motion } from "../features/motion/index.ts"
import { Section, type Palette } from "../ui/index.ts"

/** What makes it feel native: a gesture, the animation driver and the keyboard, each live. */
export const Craft = (props: { p: Palette; dark: boolean }) => (
  <view style={{ gap: 16 }}>
    <Section
      p={props.p}
      eyebrow="Feel it"
      title="Gestures, springs and the keyboard"
      text="A pan that follows your finger, animations on the native driver, and the keyboard as a subscription. Each one is TSX and a controller."
    />
    <Deck dark={props.dark} />
    <Motion dark={props.dark} />
    <KeyboardDemo dark={props.dark} />
  </view>
)
