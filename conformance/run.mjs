#!/usr/bin/env node
// Runs the API conformance suite against a running In2Eat API.
//
//   node conformance/run.mjs                      against the mock API, started here
//   IN2EAT_API_URL=https://... node conformance/run.mjs   against that server (its root or its /api)
//
// The suite is black box: it only makes HTTP requests, registers the accounts it needs and runs on a
// database that already has data. camis-servers runs this same command against the real backend.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = (args, env = process.env) => spawnSync("pnpm", args, { cwd: root, stdio: "inherit", env }).status ?? 1;

// The packages are consumed as built output, so a fresh checkout builds them first.
const built = run(["-r", "--filter", "@in2eat/api-contract", "--filter", "@in2eat/api-mock", "build"]);
if (built !== 0) process.exit(built);

let url = process.env.IN2EAT_API_URL;
let mock;
if (!url) {
  const { startMockApiServer } = await import("../packages/api-mock/dist/index.js");
  mock = await startMockApiServer();
  url = mock.url;
  console.log(`conformance: no IN2EAT_API_URL, so against the mock API at ${url}`);
}
// spawnSync would block the mock server's event loop, so the suite runs as a child this process waits on.
const { spawn } = await import("node:child_process");
const child = spawn("pnpm", ["exec", "vitest", "run", "--config", "packages/api-conformance/vitest.config.ts", ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, IN2EAT_API_URL: url },
});
child.on("exit", async (code) => {
  await mock?.close();
  process.exit(code ?? 1);
});
