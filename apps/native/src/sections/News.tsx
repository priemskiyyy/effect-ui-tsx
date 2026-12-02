import { Modal } from "effect-ui-tsx/native/kit"
import { Button, radius, type Look } from "../ui/index.ts"

// What's new, in the platform's own sheet: it slides up over the page, and a swipe down or Done
// closes it. The page renders it while it is open.

/** What closing sends: a message, or a function that returns one. */
type CloseHandler = Parameters<typeof Modal>[0]["onRequestClose"]

const news = [
  {
    title: "A second engine",
    text: "The same TSX runs on NitroUI's native views, with no React in between.",
  },
  {
    title: "The platform's controls",
    text: "Images, switches, spinners and pull to refresh, drawn by each platform itself.",
  },
  {
    title: "Alerts, sharing and links",
    text: "The kit's device APIs, as commands a controller runs.",
  },
  {
    title: "Sheets like this one",
    text: "A modal is a tag: rendered, it shows, and not rendered, it goes.",
  },
]

export const News = (props: { p: Look; onClose: CloseHandler }) => {
  const { p } = props
  return (
    <Modal
      presentationStyle="pageSheet"
      animationType="slide"
      allowSwipeDismissal
      onRequestClose={props.onClose}
    >
      <view testID="news-sheet" style={{ flex: 1, padding: 24, gap: 20, backgroundColor: p.bg }}>
        <view style={{ gap: 6 }}>
          <text style={{ fontFamily: p.mono, color: p.accent, fontSize: 11, letterSpacing: 1.2 }}>
            WHAT'S NEW
          </text>
          <text style={{ color: p.fg, fontSize: 28, fontWeight: "700", letterSpacing: -0.9 }}>
            Effect UI, now native
          </text>
        </view>
        <view style={{ gap: 12 }}>
          {news.map((item) => (
            <view
              key={item.title}
              style={{
                padding: 16,
                gap: 4,
                borderRadius: radius.card,
                borderCurve: "continuous",
                borderWidth: 1,
                borderColor: p.border,
                backgroundColor: p.surface,
              }}
            >
              <text style={{ color: p.fg, fontSize: 15, fontWeight: "600" }}>{item.title}</text>
              <text style={{ color: p.fgMuted, fontSize: 14, lineHeight: 20 }}>{item.text}</text>
            </view>
          ))}
        </view>
        <Button p={p} label="Done" onPress={props.onClose} testID="news-done" />
      </view>
    </Modal>
  )
}
