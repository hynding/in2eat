import {
  AccountSettings,
  CONTRACT_VERSION,
  DeleteAccountRequest,
  FEATURES,
  RefreshRequest,
  RegisterRequest,
  SaveSettingsRequest,
  SignInRequest,
  operations,
  type OperationName,
  type User,
} from "@in2eat/api-contract";
import type { z } from "zod";

export interface MockApiOptions {
  /** The clock, so a test can let an access token expire. */
  now?: () => number;
  /** Seconds an access token lasts. */
  accessTokenLifespan?: number;
}

export interface MockApi {
  /** Answers a request as the real API would; its URL's path starts with `/api`. */
  handle(request: Request): Promise<Response>;
  /** A `fetch` that never touches the network, for tests of the client. */
  fetch: typeof fetch;
}

interface Account {
  user: User;
  password: string;
  settings: AccountSettings | null;
}

interface Session {
  account: Account;
  jwt: string;
  refreshToken: string;
  expiresAt: number;
}

class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly errorName: string,
    message: string,
    readonly details: unknown = {},
  ) {
    super(message);
  }
}

const ERROR_NAMES: Record<number, string> = { 400: "ValidationError", 401: "UnauthorizedError", 403: "ForbiddenError", 404: "NotFoundError" };
const refuse = (status: number, message: string, name = ERROR_NAMES[status] ?? "HttpError"): never => {
  throw new Refusal(status, name, message);
};

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const PREFIX = "/api";
const routes = new Map<string, OperationName>(
  (Object.keys(operations) as OperationName[]).map((name) => [`${operations[name].method} ${PREFIX}${operations[name].path}`, name]),
);

/** A whole In2Eat API in memory: accounts, sessions and settings, with the real API's refusals. */
export const createMockApi = (options: MockApiOptions = {}): MockApi => {
  const now = options.now ?? Date.now;
  const lifespan = options.accessTokenLifespan ?? 600;
  const accounts: Account[] = [];
  const sessions: Session[] = [];
  let nextId = 1;
  let nextToken = 1;

  const token = (kind: string): string => `mock-${kind}-${nextToken++}-${Math.random().toString(36).slice(2)}`;

  const open = (account: Account) => {
    const session: Session = { account, jwt: token("jwt"), refreshToken: token("refresh"), expiresAt: now() + lifespan * 1000 };
    sessions.push(session);
    return { jwt: session.jwt, refreshToken: session.refreshToken, expiresIn: lifespan };
  };

  const close = (session: Session): void => void sessions.splice(sessions.indexOf(session), 1);

  const sessionOf = (request: Request): Session => {
    const header = request.headers.get("Authorization");
    if (header === null) return refuse(403, "Forbidden");
    const session = sessions.find((candidate) => header === `Bearer ${candidate.jwt}` && candidate.expiresAt > now());
    return session ?? refuse(401, "Missing or invalid credentials");
  };

  const body = async <T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> => {
    const parsed = schema.safeParse(await request.json().catch(() => undefined));
    if (parsed.success) return parsed.data;
    const issue = parsed.error.issues[0];
    throw new Refusal(400, "ValidationError", issue ? `${issue.path.join(".")}: ${issue.message}` : "Invalid body", {
      errors: parsed.error.issues.map((each) => ({ path: each.path, message: each.message, name: "ValidationError" })),
    });
  };

  const same = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

  const handlers: Record<OperationName, (request: Request) => Promise<Response> | Response> = {
    health: () => new Response(null, { status: 204 }),

    contract: () => json(200, { data: { version: CONTRACT_VERSION, features: Object.fromEntries(FEATURES.map((feature) => [feature, true])) } }),

    register: async (request) => {
      const input = await body(request, RegisterRequest);
      if (accounts.some(({ user }) => same(user.email, input.email) || same(user.username, input.username))) {
        refuse(400, "Email or Username are already taken", "ApplicationError");
      }
      const at = new Date(now()).toISOString();
      const id = nextId++;
      const user: User = { id, documentId: `mockuser${id}`, username: input.username, email: input.email, confirmed: true, blocked: false, createdAt: at, updatedAt: at };
      const account: Account = { user, password: input.password, settings: null };
      accounts.push(account);
      return json(200, { ...open(account), user });
    },

    signIn: async (request) => {
      const input = await body(request, SignInRequest);
      const account = accounts.find(({ user }) => same(user.email, input.identifier) || same(user.username, input.identifier));
      if (account === undefined || account.password !== input.password) return refuse(400, "Invalid identifier or password");
      return json(200, { ...open(account), user: account.user });
    },

    refresh: async (request) => {
      const input = await body(request, RefreshRequest);
      const session = sessions.find((candidate) => candidate.refreshToken === input.refreshToken);
      if (session === undefined) return refuse(401, "Invalid refresh token");
      close(session);
      return json(200, open(session.account));
    },

    signOut: (request) => {
      close(sessionOf(request));
      return json(200, { ok: true });
    },

    me: (request) => json(200, sessionOf(request).account.user),

    deleteAccount: async (request) => {
      const { account } = sessionOf(request);
      const input = await request
        .json()
        .then((value) => DeleteAccountRequest.safeParse(value))
        .catch(() => undefined);
      if (!input?.success || input.data.password !== account.password) return refuse(400, "The provided current password is invalid");
      accounts.splice(accounts.indexOf(account), 1);
      sessions.filter((session) => session.account === account).forEach(close);
      return json(200, account.user);
    },

    bootstrap: (request) => {
      const { account } = sessionOf(request);
      return json(200, { data: { user: account.user, settings: account.settings } });
    },

    settings: (request) => json(200, { data: sessionOf(request).account.settings }),

    saveSettings: async (request) => {
      const { account } = sessionOf(request);
      const { data } = await body(request, SaveSettingsRequest);
      const stored = account.settings;
      if (stored === null || Date.parse(data.updatedAt) >= Date.parse(stored.updatedAt)) account.settings = data;
      return json(200, { data: account.settings });
    },
  };

  const handle = async (request: Request): Promise<Response> => {
    const name = routes.get(`${request.method} ${new URL(request.url).pathname}`);
    try {
      if (name === undefined) refuse(404, "Not Found");
      return await handlers[name as OperationName](request);
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      return json(error.status, { data: null, error: { status: error.status, name: error.errorName, message: error.message, details: error.details } });
    }
  };

  return { handle, fetch: (input, init) => handle(new Request(input, init)) };
};
