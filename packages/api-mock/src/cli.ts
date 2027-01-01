#!/usr/bin/env node
import { startMockApiServer } from "./server.js";

const port = Number.parseInt(process.env.PORT ?? "4010", 10);
const server = await startMockApiServer(port);
console.log(`In2Eat mock API on ${server.url} (set NEXT_PUBLIC_API_URL to it)`);
