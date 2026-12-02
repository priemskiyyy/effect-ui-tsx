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
  ],
  workers: 1,
} satisfies E2EConfig
