import { mobile } from "@e2e-dev/mobile"
import type { E2EConfig } from "e2e"

// The app's development build on an iOS simulator, opened straight at Metro, with Expo's dev menu
// out of the way. Build and install it once with `pnpm ios`.
export default {
  targets: [
    {
      name: "ios",
      // Named, so a second booted simulator, such as the NitroUI example's, is left alone.
      engine: mobile({ platform: "ios", device: "iPhone 17 Pro" }),
      app: {
        bundleId: "dev.effectuitsx.native",
        launchArguments: [
          "--initialUrl",
          "http://localhost:8081",
          "-EXDevMenuShowsAtLaunch",
          "NO",
          "-EXDevMenuIsOnboardingFinished",
          "YES",
          "-EXDevMenuShowFloatingActionButton",
          "NO",
        ],
        command: {
          executable: "pnpm",
          args: ["exec", "expo", "start", "--dev-client", "--port", "8081"],
          reuseExisting: true,
        },
        readyUrl: "http://localhost:8081/status",
      },
    },
    {
      name: "android",
      // The emulator's own device, opened at Metro through the development build's link. Forward
      // Metro's port first: `adb reverse tcp:8081 tcp:8081`.
      engine: mobile({ platform: "android", device: "emulator-5554" }),
      app: {
        bundleId: "dev.effectuitsx.showcase",
        launchArguments: [
          // Stopped first, so each test opens the app fresh, as on iOS.
          "-S",
          "-a",
          "android.intent.action.VIEW",
          "-d",
          // As Expo's CLI opens it, without its floating button, which covers the scheme toggle.
          "exp+effect-ui-tsx-native://?__expo_url=http%3A%2F%2Flocalhost%3A8081&__expo_disable_fab=1&__expo_disable_onboarding=1",
        ],
        command: {
          executable: "pnpm",
          args: ["exec", "expo", "start", "--dev-client", "--port", "8081"],
          reuseExisting: true,
        },
        readyUrl: "http://localhost:8081/status",
      },
    },
  ],
  workers: 1,
} as const satisfies E2EConfig
