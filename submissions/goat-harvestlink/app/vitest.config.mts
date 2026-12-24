import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    // One worker per core needs more memory than the 8 GB laptop has free, and then tests
    // time out while Windows moves memory to the disk.
    maxWorkers: 4,
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
    server: { deps: { inline: ["next-intl"] } },
    setupFiles: ["src/test/setup.ts"],
  },
});
