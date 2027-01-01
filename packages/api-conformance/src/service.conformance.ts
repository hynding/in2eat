import { CONTRACT_VERSION, contractMajor, type ContractResponse } from "@in2eat/api-contract";
import { describe, expect, it } from "vitest";
import { call, refused, send, succeeded } from "./api.js";

describe("service", () => {
  it("answers its health check with no body", async () => {
    succeeded("health", await call("health"));
  });

  it("implements this contract's major version", async () => {
    const { data } = succeeded<ContractResponse>("contract", await call("contract"));
    expect(contractMajor(data.version)).toBe(contractMajor(CONTRACT_VERSION));
  });

  it("answers an unknown path with 404 in the error envelope", async () => {
    refused(404, await send("GET", "/no-such-route"));
  });
});
