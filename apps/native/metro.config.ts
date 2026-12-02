import { NativeMetro } from "@effect/ui-native/node"
import ExpoMetro from "expo/metro-config"

// In development Metro serves the sources. A release build is pre-bundled with Vite, which
// tree-shakes effect and @effect/ui.
export default NativeMetro.withEffectUi(ExpoMetro.getDefaultConfig(import.meta.dirname))
