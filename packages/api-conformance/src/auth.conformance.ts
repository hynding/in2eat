import type { AuthSession, TokenPair, User } from "@in2eat/api-contract";
import { beforeAll, describe, expect, it } from "vitest";
import { call, newVisitor, refused, register, succeeded, type SignedIn } from "./api.js";

describe("accounts", () => {
  let ada: SignedIn;
  beforeAll(async () => {
    ada = await register();
  });

  it("registers an account and answers a session without the password", async () => {
    expect(ada.session.user.email).toBe(ada.email);
    expect(JSON.stringify(ada.session)).not.toContain(ada.password);
  });

  it("refuses a second account with the same address", async () => {
    const { email, password } = ada;
    refused(400, await call("register", { body: { username: newVisitor().username, email, password } }));
  });

  it("refuses a password shorter than eight characters", async () => {
    const { username, email } = newVisitor();
    refused(400, await call("register", { body: { username, email, password: "short" } }));
  });

  it("signs in by address and by username", async () => {
    for (const identifier of [ada.email, ada.username]) {
      const session = succeeded<AuthSession>("signIn", await call("signIn", { body: { identifier, password: ada.password } }));
      expect(session.user.documentId).toBe(ada.session.user.documentId);
    }
  });

  it("refuses a wrong password and an unknown account alike", async () => {
    const wrong = await call("signIn", { body: { identifier: ada.email, password: "not the password" } });
    const unknown = await call("signIn", { body: { identifier: newVisitor().email, password: "not the password" } });
    refused(400, wrong);
    refused(400, unknown);
    expect(wrong.body).toEqual(unknown.body);
  });

  it("answers the signed-in account", async () => {
    expect(succeeded<User>("me", await call("me", { jwt: ada.jwt })).email).toBe(ada.email);
  });

  it("answers 403 with no credential and 401 with an unknown one", async () => {
    refused(403, await call("me"));
    refused(401, await call("me", { jwt: "not-a-token" }));
  });
});

describe("sessions", () => {
  it("renews a session, and lets each refresh token work once", async () => {
    const { session } = await register();
    const renewed = succeeded<TokenPair>("refresh", await call("refresh", { body: { refreshToken: session.refreshToken } }));
    expect(renewed.refreshToken).not.toBe(session.refreshToken);
    succeeded("me", await call("me", { jwt: renewed.jwt }));
    refused(401, await call("refresh", { body: { refreshToken: session.refreshToken } }));
  });

  it("refuses a refresh token it never issued", async () => {
    refused(401, await call("refresh", { body: { refreshToken: "not-a-refresh-token" } }));
  });

  it("ends the session on sign-out", async () => {
    const { jwt } = await register();
    succeeded("signOut", await call("signOut", { jwt }));
    refused(401, await call("me", { jwt }));
  });
});

describe("account deletion", () => {
  it("needs the password, then removes the account", async () => {
    const visitor = await register();
    refused(400, await call("deleteAccount", { jwt: visitor.jwt, body: { password: "not the password" } }));
    succeeded("deleteAccount", await call("deleteAccount", { jwt: visitor.jwt, body: { password: visitor.password } }));
    refused(401, await call("me", { jwt: visitor.jwt }));
    refused(400, await call("signIn", { body: { identifier: visitor.email, password: visitor.password } }));
  });
});
