import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "happy-dom", env: { TZ: "America/New_York" } },
});
