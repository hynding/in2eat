import type { AccountSettings, BootstrapResponse, SettingsResponse } from "@in2eat/api-contract";
import { beforeAll, describe, expect, it } from "vitest";
import { call, refused, register, succeeded, type SignedIn } from "./api.js";

const settings = (updatedAt: string, changes: Partial<AccountSettings> = {}): AccountSettings => ({
  theme: "dark",
  units: "imperial",
  location: { label: "Home", point: { lat: 47.61, lng: -122.33 }, source: "address" },
  updatedAt,
  ...changes,
});

const read = async (jwt: string): Promise<AccountSettings | null> => succeeded<SettingsResponse>("settings", await call("settings", { jwt })).data;
const save = (jwt: string, data: unknown) => call("saveSettings", { jwt, body: { data } });

describe("settings", () => {
  let ada: SignedIn;
  let ben: SignedIn;
  beforeAll(async () => {
    ada = await register();
    ben = await register();
  });

  it("has none before the first save", async () => {
    expect(await read(ada.jwt)).toBeNull();
  });

  it("saves settings and reads them back", async () => {
    const sent = settings("2027-01-02T10:00:00.000Z");
    expect(succeeded<{ data: AccountSettings }>("saveSettings", await save(ada.jwt, sent)).data).toEqual(sent);
    expect(await read(ada.jwt)).toEqual(sent);
  });

  it("keeps the stored settings when older ones arrive, and answers with them", async () => {
    const older = settings("2027-01-01T10:00:00.000Z", { theme: "light" });
    expect(succeeded<{ data: AccountSettings }>("saveSettings", await save(ada.jwt, older)).data.theme).toBe("dark");
    expect((await read(ada.jwt))?.theme).toBe("dark");
  });

  it("takes newer settings, a cleared location among them", async () => {
    const newer = settings("2027-01-03T10:00:00.000Z", { theme: "garden", location: null });
    await save(ada.jwt, newer);
    expect(await read(ada.jwt)).toEqual(newer);
  });

  it("refuses settings the contract does not allow, and keeps what it had", async () => {
    const before = await read(ada.jwt);
    refused(400, await save(ada.jwt, settings("2027-01-04T10:00:00.000Z", { theme: "neon" as never })));
    refused(400, await save(ada.jwt, { theme: "dark" }));
    expect(await read(ada.jwt)).toEqual(before);
  });

  it("keeps one account's settings from another", async () => {
    expect(await read(ben.jwt)).toBeNull();
    await save(ben.jwt, settings("2027-01-05T10:00:00.000Z", { theme: "light" }));
    expect((await read(ada.jwt))?.theme).toBe("garden");
  });

  it("goes with its account when the account is deleted", async () => {
    const visitor = await register();
    await save(visitor.jwt, settings("2027-01-02T10:00:00.000Z"));
    succeeded("deleteAccount", await call("deleteAccount", { jwt: visitor.jwt, body: { password: visitor.password } }));
    const again = await register(visitor);
    expect(await read(again.jwt)).toBeNull();
  });

  it("answers 403 with no credential", async () => {
    refused(403, await call("settings"));
    refused(403, await call("saveSettings", { body: { data: settings("2027-01-06T10:00:00.000Z") } }));
  });
});

describe("bootstrap", () => {
  it("answers the account with its settings", async () => {
    const visitor = await register();
    const empty = succeeded<BootstrapResponse>("bootstrap", await call("bootstrap", { jwt: visitor.jwt })).data;
    expect([empty.user.email, empty.settings]).toEqual([visitor.email, null]);
    const sent = settings("2027-01-02T10:00:00.000Z");
    await save(visitor.jwt, sent);
    expect(succeeded<BootstrapResponse>("bootstrap", await call("bootstrap", { jwt: visitor.jwt })).data.settings).toEqual(sent);
  });

  it("answers 403 with no credential", async () => {
    refused(403, await call("bootstrap"));
  });
});
