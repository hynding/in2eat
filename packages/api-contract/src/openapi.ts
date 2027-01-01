import { z } from "zod";
import { operations, type Operation } from "./operations.js";
import { ErrorBody } from "./schemas.js";
import { CONTRACT_VERSION } from "./version.js";

const jsonSchema = (schema: z.ZodType): unknown => {
  const { $schema: _dialect, ...rest } = z.toJSONSchema(schema, { io: "input" }) as Record<string, unknown>;
  return rest;
};

const json = (schema: z.ZodType) => ({ "application/json": { schema: jsonSchema(schema) } });

const ERROR_TEXT: Record<number, string> = {
  400: "The request was refused as sent",
  401: "The credential is unknown or has expired",
  403: "No credential was sent",
  429: "Too many requests; Retry-After says when to try again",
};

const refusals = (operation: Operation): number[] =>
  [...new Set([...operation.errors, ...(operation.access === "user" ? [401, 403] : [])])].sort((a, b) => a - b);

const describe = (id: string, operation: Operation) => ({
  operationId: id,
  summary: operation.summary,
  ...(operation.access === "user" ? { security: [{ bearer: [] }] } : {}),
  ...(operation.request ? { requestBody: { required: true, content: json(operation.request) } } : {}),
  responses: {
    [operation.status]: { description: "Success", ...(operation.response ? { content: json(operation.response) } : {}) },
    ...Object.fromEntries(refusals(operation).map((status) => [status, { description: ERROR_TEXT[status] ?? "Refused", content: json(ErrorBody) }])),
  },
});

/** The contract as an OpenAPI 3.1 document, in a stable order so the committed file only changes with the contract. */
export const buildOpenApi = () => {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const [id, operation] of Object.entries(operations)) {
    (paths[operation.path] ??= {})[operation.method.toLowerCase()] = describe(id, operation);
  }
  return {
    openapi: "3.1.0",
    info: { title: "In2Eat API", version: CONTRACT_VERSION },
    servers: [{ url: "/api" }],
    components: { securitySchemes: { bearer: { type: "http", scheme: "bearer" } } },
    paths,
  };
};

export const renderOpenApi = (): string => `${JSON.stringify(buildOpenApi(), null, 2)}\n`;
