import { ErrorBody, operations, type AuthSession, type OperationName } from "@in2eat/api-contract";
import { expect } from "vitest";

const base = (process.env.IN2EAT_API_URL ?? "").replace(/\/+$/, "");
if (base === "") throw new Error("IN2EAT_API_URL is not set: run the suite with `node conformance/run.mjs`");

/** `/api` is part of the contract; a server's root URL (as camis-servers gives it) is accepted too. */
export const apiUrl = base.endsWith("/api") ? base : `${base}/api`;

export interface Answer {
  status: number;
  body: unknown;
}

export const send = async (method: string, path: string, options: { body?: unknown; jwt?: string } = {}): Promise<Answer> => {
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: {
      ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      ...(options.jwt === undefined ? {} : { Authorization: `Bearer ${options.jwt}` }),
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  });
  const text = await response.text();
  let body: unknown;
  try {
    body = text === "" ? undefined : JSON.parse(text);
  } catch {
    body = text;
  }
  return { status: response.status, body };
};

export const call = (name: OperationName, options: { body?: unknown; jwt?: string } = {}): Promise<Answer> =>
  send(operations[name].method, operations[name].path, options);

/** The answer is the operation's success, and its body is what the contract says. Returns the parsed body. */
export const succeeded = <T = unknown>(name: OperationName, answer: Answer): T => {
  const operation = operations[name];
  expect(answer.status, `${operation.method} ${operation.path}: ${JSON.stringify(answer.body)}`).toBe(operation.status);
  if (!("response" in operation)) return undefined as T;
  const parsed = operation.response.safeParse(answer.body);
  expect(parsed.error?.issues ?? [], `${operation.method} ${operation.path} body`).toEqual([]);
  return parsed.data as T;
};

/** The answer is a refusal with this status, in the error envelope. Returns the error's name. */
export const refused = (status: number, answer: Answer): string => {
  expect(answer.status, JSON.stringify(answer.body)).toBe(status);
  const parsed = ErrorBody.safeParse(answer.body);
  expect(parsed.error?.issues ?? [], "error envelope").toEqual([]);
  expect(parsed.data?.error.status).toBe(status);
  return parsed.data?.error.name ?? "";
};

let made = 0;
const run = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export interface Visitor {
  username: string;
  email: string;
  password: string;
}

/** A person nobody has registered yet, so the suite runs on a database that already has accounts. */
export const newVisitor = (): Visitor => {
  const username = `c${run}n${++made}`;
  return { username, email: `${username}@conformance.example.com`, password: `pw-${username}-Long1!` };
};

export interface SignedIn extends Visitor {
  session: AuthSession;
  jwt: string;
}

export const register = async (visitor: Visitor = newVisitor()): Promise<SignedIn> => {
  const { username, email, password } = visitor;
  const session = succeeded<AuthSession>("register", await call("register", { body: { username, email, password } }));
  return { ...visitor, session, jwt: session.jwt };
};
