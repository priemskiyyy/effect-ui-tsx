import { join } from "node:path"
import { NativeMetro } from "@effect/ui-native/node"
import ExpoMetro from "expo/metro-config"

const app = import.meta.dirname
const workspace = join(app, "..", "..", "packages")

// effect-ui-tsx is linked from the workspace, beside its own development copies of React Native and
// Effect UI. An app has one of each, as one that installs effect-ui-tsx from npm does, so the
// linked package's imports of them resolve from the app. Two copies would each keep their own
// touch recognizers, and a Pan from one would never hear the touches the other routes.
const shared = /^(?:react|react-native|effect|@effect\/ui(?:-native|-kit|-devtools)?)(?:\/.*)?$/

const config = ExpoMetro.getDefaultConfig(app)

// In development Metro serves the sources. A release build is pre-bundled with Vite, which
// tree-shakes effect and @effect/ui.
export default NativeMetro.withEffectUi({
  ...config,
  resolver: {
    ...config.resolver,
    resolveRequest: (context, moduleName, platform) =>
      context.resolveRequest(
        context.originModulePath.startsWith(workspace) && shared.test(moduleName)
          ? { ...context, originModulePath: join(app, "package.json") }
          : context,
        moduleName,
        platform,
      ),
  },
})
