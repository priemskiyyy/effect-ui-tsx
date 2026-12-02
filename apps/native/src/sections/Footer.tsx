import { Button, Mark, type Look, type PressHandler } from "../ui/index.ts"

/** The way to share the project and to its source, the mark, and which engine is drawing it. */
export const Footer = (props: {
  p: Look
  engine: string
  onShare: PressHandler
  onSource: PressHandler
}) => (
  <view style={{ alignItems: "center", gap: 10, paddingTop: 8 }}>
    <view style={{ flexDirection: "row", gap: 10, paddingBottom: 18 }}>
      <Button p={props.p} kind="secondary" label="Share" onPress={props.onShare} testID="share" />
      <Button
        p={props.p}
        kind="secondary"
        label="Source on GitHub"
        onPress={props.onSource}
        testID="source"
      />
    </view>
    <Mark p={props.p} size={24} />
    <text style={{ color: props.p.fgMuted, fontSize: 13 }}>
      Built with Effect UI and effect-ui-tsx
    </text>
    <text style={{ fontFamily: props.p.mono, color: props.p.fgSubtle, fontSize: 11 }}>
      {props.engine}
    </text>
  </view>
)
