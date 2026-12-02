// The app's entry, in place of Expo's registerRootComponent: it mounts App on each surface native
// starts. There is no React in the bundle.
import * as NativeApp from "@effect/ui-native/NativeApp"
import { App } from "./App.tsx"

NativeApp.register(NativeApp.mount(App, {}))
