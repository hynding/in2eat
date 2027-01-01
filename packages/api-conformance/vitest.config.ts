import { defineConfig } from "vitest/config";

// Black-box tests of a running API. They share one server, so files run one after another.
export default defineConfig({
  test: {
    root: import.meta.dirname,
    include: ["src/**/*.conformance.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
