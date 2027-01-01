import { defineConfig } from "vitest/config";

// Pure-logic unit tests only (reducer, relationship finder, layout builder,
// sample-data validity, validator script) -- no DOM needed, so node env.
export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
