import type { AccountSettings } from "@in2eat/api-contract";
import { createMockApi } from "@in2eat/api-mock";
import { describe, expect, it } from "vitest";
import { ApiError, createApiClient, memoryTokenStore } from "./index.js";

const ada = { username: "ada", email: "ada@example.com", password: "correct horse" };
const settings = (updatedAt: string, theme: AccountSettings["theme"] = "dark"): AccountSettings => ({ theme, units: "metric", location: null, updatedAt });

const setup = (options: Parameters<typeof createMockApi>[0] = {}) => {
  const api = createMockApi(options);
  const client = (tokens = memoryTokenStore()) => createApiClient({ baseUrl: "http://mock.test/api/", fetch: api.fetch, tokens });
  return { api, client };
};

describe("api client", () => {
  it("signs up, then reads the account it made", async () => {
    const client = setup().client();
    expect(client.signedIn).toBe(false);
    const user = await client.register(ada);
    expect(client.signedIn).toBe(true);
    expect(await client.me()).toEqual(user);
  });

  it("refuses an account call before sign-in without asking the server", async () => {
    const error = await setup().client().me().catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(403);
  });

  it("reports the server's refusal by name and status", async () => {
    const { client } = setup();
    await client().register(ada);
    const error = (await client().signIn({ identifier: ada.email, password: "wrong" }).catch((caught: unknown) => caught)) as ApiError;
    expect([error.status, error.errorName]).toEqual([400, "ValidationError"]);
  });

  it("renews an expired access token once and repeats the call", async () => {
    let now = Date.parse("2027-01-01T00:00:00Z");
    const { client } = setup({ now: () => now, accessTokenLifespan: 600 });
    const tokens = memoryTokenStore();
    const signedIn = client(tokens);
    const user = await signedIn.register(ada);
    const before = tokens.load();
    now += 601_000;
    const [first, second] = await Promise.all([signedIn.me(), signedIn.me()]);
    expect([first, second]).toEqual([user, user]);
    expect(tokens.load()?.jwt).not.toBe(before?.jwt);
  });

  it("signs out locally when the session can no longer be renewed", async () => {
    let now = 0;
    const { client } = setup({ now: () => now });
    const tokens = memoryTokenStore();
    const signedIn = client(tokens);
    await signedIn.register(ada);
    tokens.save({ jwt: "gone", refreshToken: "gone" });
    now += 1;
    await expect(signedIn.me()).rejects.toMatchObject({ status: 401 });
    expect(signedIn.signedIn).toBe(false);
  });

  it("keeps the newest settings across two devices", async () => {
    const { client } = setup();
    const phone = client();
    const laptop = client();
    await phone.register(ada);
    await laptop.signIn({ identifier: ada.email, password: ada.password });
    expect(await laptop.settings()).toBeNull();
    await phone.saveSettings(settings("2027-01-02T00:00:00.000Z", "garden"));
    const kept = await laptop.saveSettings(settings("2027-01-01T00:00:00.000Z", "light"));
    expect(kept.theme).toBe("garden");
    expect((await laptop.bootstrap()).settings?.theme).toBe("garden");
  });

  it("ends the session on sign-out and removes the account on delete", async () => {
    const { client } = setup();
    const tokens = memoryTokenStore();
    const signedIn = client(tokens);
    await signedIn.register(ada);
    const old = tokens.load();
    await signedIn.signOut();
    expect(signedIn.signedIn).toBe(false);
    tokens.save(old);
    await expect(signedIn.me()).rejects.toMatchObject({ status: 401 });

    await signedIn.signIn({ identifier: ada.username, password: ada.password });
    await expect(signedIn.deleteAccount("wrong")).rejects.toMatchObject({ status: 400 });
    await signedIn.deleteAccount(ada.password);
    await expect(client().signIn({ identifier: ada.email, password: ada.password })).rejects.toMatchObject({ status: 400 });
  });

  it("says whether the server speaks its contract, and treats an unreachable one as not", async () => {
    expect(await setup().client().compatible()).toBe(true);
    const offline = createApiClient({ baseUrl: "http://mock.test/api", fetch: () => Promise.reject(new TypeError("offline")) });
    expect(await offline.compatible()).toBe(false);
  });
});
