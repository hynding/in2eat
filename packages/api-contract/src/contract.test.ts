import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AccountSettings, CONTRACT_VERSION, RegisterRequest, contractMajor, operations, renderOpenApi } from "./index.js";

describe("operations", () => {
  it("gives every operation its own method and path", () => {
    const routes = Object.values(operations).map((operation) => `${operation.method} ${operation.path}`);
    expect(new Set(routes).size).toBe(routes.length);
  });

  it("has a body for every success but 204", () => {
    for (const [name, operation] of Object.entries(operations)) {
      expect("response" in operation, name).toBe(operation.status !== 204);
    }
  });
});

describe("schemas", () => {
  it("refuses a password shorter than eight characters", () => {
    expect(RegisterRequest.safeParse({ username: "ada", email: "ada@example.com", password: "short" }).success).toBe(false);
  });

  it("refuses a theme the site does not have", () => {
    const settings = { theme: "neon", units: "metric", location: null, updatedAt: "2027-01-01T00:00:00.000Z" };
    expect(AccountSettings.safeParse(settings).success).toBe(false);
  });
});

describe("version", () => {
  it("reads the major a client compares", () => {
    expect(contractMajor(CONTRACT_VERSION)).toBe(1);
    expect(contractMajor("12.4.0")).toBe(12);
  });
});

describe("openapi.json", () => {
  it("is the document the contract renders (pnpm --filter @in2eat/api-contract openapi)", () => {
    expect(readFileSync(new URL("../openapi.json", import.meta.url), "utf8")).toBe(renderOpenApi());
  });
});
