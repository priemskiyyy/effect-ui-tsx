import { mobile } from "@e2e-dev/mobile"
import type { E2EConfig } from "e2e"

// The app's development build on an iOS simulator, opened straight at NitroUI's dev server on
// port 8082. Build and install it once with `pnpm ios --device <UDID>`; set E2E_IOS_DEVICE to run
// on a simulator other than the iPhone 17 these tests were written on.
export default {
  targets: [
    {
      name: "ios",
      engine: mobile({
        platform: "ios",
        device: process.env["E2E_IOS_DEVICE"] ?? "E5BB8264-947C-4CCB-A5B2-01F9D76B3304",
      }),
      app: {
        bundleId: "dev.effectuitsx.nitro",
        launchArguments: ["-NitroUIDevServerURL", "http://localhost:8082"],
        command: {
          executable: "pnpm",
          args: ["start"],
          reuseExisting: true,
        },
        readyUrl: "http://localhost:8082/app.js?platform=ios",
      },
    },
  ],
  workers: 1,
} satisfies E2EConfig
