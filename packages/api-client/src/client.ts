import {
  CONTRACT_VERSION,
  ErrorBody,
  contractMajor,
  operations,
  type AccountSettings,
  type AuthSession,
  type BootstrapResponse,
  type ContractResponse,
  type OperationName,
  type RegisterRequest,
  type SignInRequest,
  type User,
} from "@in2eat/api-contract";

/** The tokens of one sign-in. Where they are kept is the caller's choice. */
export interface StoredTokens {
  jwt: string;
  refreshToken: string;
}

export interface TokenStore {
  load(): StoredTokens | null;
  save(tokens: StoredTokens | null): void;
}

export const memoryTokenStore = (): TokenStore => {
  let tokens: StoredTokens | null = null;
  return { load: () => tokens, save: (next) => void (tokens = next) };
};

/** A refusal from the API, or a body that is not what the contract says. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly errorName: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface ApiClientOptions {
  /** The API's base URL, ending in `/api`. */
  baseUrl: string;
  fetch?: typeof fetch;
  tokens?: TokenStore;
}

export interface ApiClient {
  readonly signedIn: boolean;
  /** Whether the server speaks this client's contract major; false when it cannot be reached. */
  compatible(): Promise<boolean>;
  contract(): Promise<ContractResponse["data"]>;
  register(input: RegisterRequest): Promise<User>;
  signIn(input: SignInRequest): Promise<User>;
  signOut(): Promise<void>;
  me(): Promise<User>;
  deleteAccount(password: string): Promise<void>;
  bootstrap(): Promise<BootstrapResponse["data"]>;
  settings(): Promise<AccountSettings | null>;
  saveSettings(settings: AccountSettings): Promise<AccountSettings>;
}

export const createApiClient = (options: ApiClientOptions): ApiClient => {
  const send = options.fetch ?? globalThis.fetch;
  const tokens = options.tokens ?? memoryTokenStore();
  const base = options.baseUrl.replace(/\/+$/, "");

  const request = (name: OperationName, body: unknown, jwt: string | undefined): Promise<Response> =>
    send(`${base}${operations[name].path}`, {
      method: operations[name].method,
      headers: {
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(jwt === undefined ? {} : { Authorization: `Bearer ${jwt}` }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

  const read = async (name: OperationName, response: Response): Promise<unknown> => {
    const operation = operations[name];
    if (response.status !== operation.status) {
      const refusal = ErrorBody.safeParse(await response.json().catch(() => undefined));
      if (refusal.success) throw new ApiError(response.status, refusal.data.error.name, refusal.data.error.message);
      throw new ApiError(response.status, "HttpError", `${operation.method} ${operation.path} answered ${response.status}`);
    }
    if (!("response" in operation)) return undefined;
    const parsed = operation.response.safeParse(await response.json().catch(() => undefined));
    if (!parsed.success) throw new ApiError(response.status, "ContractError", `${operation.method} ${operation.path} answered a body the contract does not allow`);
    return parsed.data;
  };

  /** One refresh at a time: a refresh token works once, so parallel calls must share the new pair. */
  let refreshing: Promise<StoredTokens | null> | null = null;
  const refresh = (): Promise<StoredTokens | null> =>
    (refreshing ??= (async () => {
      const current = tokens.load();
      if (current === null) return null;
      const response = await request("refresh", { refreshToken: current.refreshToken }, undefined);
      const pair = response.status === 200 ? ((await read("refresh", response)) as StoredTokens) : null;
      const next = pair === null ? null : { jwt: pair.jwt, refreshToken: pair.refreshToken };
      tokens.save(next);
      return next;
    })().finally(() => (refreshing = null)));

  const call = async (name: OperationName, body?: unknown): Promise<unknown> => {
    if (operations[name].access === "anyone") return read(name, await request(name, body, undefined));
    const current = tokens.load();
    if (current === null) throw new ApiError(403, "ForbiddenError", "Not signed in");
    const first = await request(name, body, current.jwt);
    if (first.status !== 401) return read(name, first);
    const renewed = await refresh();
    if (renewed === null) throw new ApiError(401, "UnauthorizedError", "The session has ended");
    return read(name, await request(name, body, renewed.jwt));
  };

  const begin = async (name: "register" | "signIn", input: unknown): Promise<User> => {
    const session = (await call(name, input)) as AuthSession;
    tokens.save({ jwt: session.jwt, refreshToken: session.refreshToken });
    return session.user;
  };

  const contract = async () => ((await call("contract")) as ContractResponse).data;

  return {
    get signedIn() {
      return tokens.load() !== null;
    },
    contract,
    compatible: () =>
      contract().then(
        ({ version }) => contractMajor(version) === contractMajor(CONTRACT_VERSION),
        () => false,
      ),
    register: (input) => begin("register", input),
    signIn: (input) => begin("signIn", input),
    signOut: async () => {
      // Signed out here whatever the server says: a dead session must not keep the visitor signed in.
      await call("signOut").catch(() => undefined);
      tokens.save(null);
    },
    me: async () => (await call("me")) as User,
    deleteAccount: async (password) => {
      await call("deleteAccount", { password });
      tokens.save(null);
    },
    bootstrap: async () => ((await call("bootstrap")) as BootstrapResponse).data,
    settings: async () => ((await call("settings")) as { data: AccountSettings | null }).data,
    saveSettings: async (settings) => ((await call("saveSettings", { data: settings })) as { data: AccountSettings }).data,
  };
};
