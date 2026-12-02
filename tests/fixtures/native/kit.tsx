/** @jsxImportSource effect-ui-tsx/native */
import { Animation } from "@effect/ui-native/kit"
import { Schema } from "effect"
import { component, controller, model, type View } from "effect-ui-tsx/native"
import {
  ActivityIndicator,
  Image,
  Link,
  Modal,
  Pan,
  Pressable,
  RefreshControl,
  SafeArea,
  Stack,
  Switch,
  VirtualView,
} from "effect-ui-tsx/native/kit"

// Every tag of the native kit, in one feature.
const kitModel = model({ presses: 0, dragged: 0, on: false, refreshing: false, sheet: true })

export const kitController = controller(kitModel).actions(({ on }) => ({
  pressed: on({}, (state) => ({ ...state, presses: state.presses + 1 })),
  dragged: on({ dx: Schema.Number }, (state, { dx }) => ({ ...state, dragged: dx })),
  toggled: on({ checked: Schema.Boolean }, (state, { checked }) => ({ ...state, on: checked })),
  refreshed: on({}, (state) => ({ ...state, refreshing: !state.refreshing })),
  closed: on({}, (state) => ({ ...state, sheet: false })),
}))

const screens = [{ key: "home", route: "Home" }] as const

const KitView: View<typeof kitController> = ({ state, action, id }) => {
  const list = id("list")
  return (
    <SafeArea testID="safe" style={{ flex: 1 }}>
      <Pressable
        testID="press"
        onPress={action.pressed()}
        pressedStyle={{ opacity: 0.5 }}
        style={{ padding: 12 }}
      >
        <text>Pressed {state.presses}</text>
      </Pressable>
      <Link testID="link" href="/about" style={{ padding: 12 }}>
        <text>About</text>
      </Link>
      <Image
        testID="image"
        source={{ uri: "https://effect.website/icon.png" }}
        resizeMode="cover"
      />
      <Pan testID="pan" axis="x" onMove={({ dx }) => action.dragged({ dx })}>
        <text>Drag {state.dragged}</text>
      </Pan>
      <Switch
        testID="switch"
        checked={state.on}
        onToggle={({ checked }) => action.toggled({ checked })}
      />
      <text testID="switched">{state.on ? "On" : "Off"}</text>
      <ActivityIndicator testID="spinner" size="large" />
      {state.sheet ? (
        <Modal
          testID="sheet"
          presentationStyle="pageSheet"
          animationType="slide"
          allowSwipeDismissal
          onRequestClose={() => action.closed()}
        >
          <text>A sheet</text>
        </Modal>
      ) : null}
      <scroll testID="list" apply={Animation.source(list)}>
        <RefreshControl
          testID="refresh"
          refreshing={state.refreshing}
          onRefresh={() => action.refreshed()}
          tintColor="tomato"
        />
        <RefreshControl testID="still" refreshing={false} />
        <VirtualView
          testID="far"
          hidden={{ width: 100, height: 40 }}
          onModeChange={() => action.pressed()}
        >
          <text>A far row</text>
        </VirtualView>
        <VirtualView testID="near">
          <text>A near row</text>
        </VirtualView>
      </scroll>
      <Stack
        testID="stack"
        entries={screens.map((entry) => ({ ...entry, id: 0 })) as never}
        screen={() => (
          <view testID="screen">
            <text>Home</text>
          </view>
        )}
      />
    </SafeArea>
  )
}

export const Kit = component({ name: "Kit", controller: kitController, view: KitView })
