import type { z } from "zod";
import * as s from "./schemas.js";

export type Method = "GET" | "POST" | "PUT" | "DELETE";

/**
 * Who may call an operation. `user` needs `Authorization: Bearer <jwt>`: without
 * one the server answers 403, and with one it does not know, 401.
 */
export type Access = "anyone" | "user";

export interface Operation {
  readonly method: Method;
  /** Under the API's base URL, which ends in `/api`. */
  readonly path: string;
  readonly access: Access;
  readonly summary: string;
  readonly request?: z.ZodType;
  /** The success status, and its body when it has one. */
  readonly status: number;
  readonly response?: z.ZodType;
  /** The refusals a client must handle, beside 401 and 403 on a `user` operation. */
  readonly errors: readonly number[];
}

const operation = <T extends Operation>(value: T): T => value;

/** The whole API. The client, the mock and the conformance suite are built on this table. */
export const operations = {
  health: operation({ method: "GET", path: "/_health", access: "anyone", summary: "The server is up", status: 204, errors: [] }),
  contract: operation({
    method: "GET",
    path: "/contract",
    access: "anyone",
    summary: "The contract version the server implements and its optional features",
    status: 200,
    response: s.ContractResponse,
    errors: [],
  }),
  register: operation({
    method: "POST",
    path: "/auth/local/register",
    access: "anyone",
    summary: "Create an account and sign in to it",
    request: s.RegisterRequest,
    status: 200,
    response: s.AuthSession,
    errors: [400, 429],
  }),
  signIn: operation({
    method: "POST",
    path: "/auth/local",
    access: "anyone",
    summary: "Sign in with an address or username and a password",
    request: s.SignInRequest,
    status: 200,
    response: s.AuthSession,
    errors: [400, 429],
  }),
  refresh: operation({
    method: "POST",
    path: "/auth/refresh",
    access: "anyone",
    summary: "Trade a refresh token for a new pair; each refresh token works once",
    request: s.RefreshRequest,
    status: 200,
    response: s.TokenPair,
    errors: [401, 429],
  }),
  signOut: operation({
    method: "POST",
    path: "/auth/logout",
    access: "user",
    summary: "End the session the access token belongs to",
    status: 200,
    response: s.SignOutResponse,
    errors: [],
  }),
  me: operation({ method: "GET", path: "/users/me", access: "user", summary: "The signed-in account", status: 200, response: s.User, errors: [] }),
  deleteAccount: operation({
    method: "DELETE",
    path: "/users/me",
    access: "user",
    summary: "Delete the signed-in account and everything it owns",
    request: s.DeleteAccountRequest,
    status: 200,
    response: s.User,
    errors: [400],
  }),
  bootstrap: operation({
    method: "GET",
    path: "/bootstrap",
    access: "user",
    summary: "The account and its settings in one request",
    status: 200,
    response: s.BootstrapResponse,
    errors: [],
  }),
  settings: operation({
    method: "GET",
    path: "/me/settings",
    access: "user",
    summary: "The account's settings, or null before the first save",
    status: 200,
    response: s.SettingsResponse,
    errors: [],
  }),
  saveSettings: operation({
    method: "PUT",
    path: "/me/settings",
    access: "user",
    summary: "Save settings; the answer is whichever of the sent and stored settings is newer",
    request: s.SaveSettingsRequest,
    status: 200,
    response: s.SavedSettingsResponse,
    errors: [400],
  }),
} as const satisfies Record<string, Operation>;

export type OperationName = keyof typeof operations;
