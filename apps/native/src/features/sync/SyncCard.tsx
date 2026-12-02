import { ActivityIndicator, Image, Switch } from "effect-ui-tsx/native/kit"
import icon from "../../../assets/icon.png"
import { Button, Chrome, Window, type Look, type PressHandler } from "../../ui/index.ts"

// The platform's own controls: an image, a switch and a spinner, each drawn by the engine's native
// view. The page owns the sync, as a pull on the page starts it too (see App.tsx).

/** What a toggle sends: a function of the state the user asked for that returns a message. */
type ToggleHandler = Parameters<typeof Switch>[0]["onToggle"]

const statusOf = (syncing: boolean, synced: number) => {
  if (syncing) {
    return "Syncing…"
  }
  if (synced === 0) {
    return "Not synced yet"
  }
  return synced === 1 ? "Synced once" : `Synced ${synced} times`
}

export const SyncCard = (props: {
  p: Look
  syncing: boolean
  synced: number
  cellular: boolean
  onSync: PressHandler
  onCellular: ToggleHandler
}) => {
  const { p } = props
  return (
    <Window p={p} testID="sync">
      <Chrome p={p} label="Image · Switch · ActivityIndicator">
        <text style={{ color: p.fg, fontSize: 13, fontWeight: "600" }}>Controls</text>
      </Chrome>
      <view style={{ padding: 16, gap: 16, backgroundColor: p.stage }}>
        <view style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Image
            testID="sync-icon"
            source={icon}
            style={{ width: 44, height: 44, borderRadius: 10, borderCurve: "continuous" }}
          />
          <view style={{ flex: 1, gap: 2 }}>
            <text style={{ color: p.fg, fontSize: 15, fontWeight: "600" }}>effect-ui-tsx</text>
            <text testID="sync-status" style={{ color: p.fgMuted, fontSize: 13 }}>
              {statusOf(props.syncing, props.synced)}
            </text>
          </view>
          {props.syncing ? <ActivityIndicator testID="sync-spinner" color={p.fgMuted} /> : null}
        </view>
        <view style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <view style={{ flex: 1, gap: 2 }}>
            <text style={{ color: p.fg, fontSize: 15 }}>Sync over cellular</text>
            <text testID="cellular-status" style={{ color: p.fgMuted, fontSize: 13 }}>
              {props.cellular ? "Uses mobile data" : "Wi-Fi only"}
            </text>
          </view>
          <Switch
            testID="cellular"
            accessibilityLabel="Sync over cellular"
            checked={props.cellular}
            onToggle={props.onCellular}
            trackColor={{ true: p.primary }}
          />
        </view>
        <Button
          p={p}
          kind="secondary"
          label={props.syncing ? "Syncing…" : "Sync now"}
          disabled={props.syncing}
          onPress={props.onSync}
          testID="sync-now"
        />
        <text style={{ color: p.fgSubtle, fontSize: 12, textAlign: "center" }}>
          Or pull the page down, as in any app.
        </text>
      </view>
    </Window>
  )
}
