import { z } from "zod";

/** Every refusal, whatever the route: the server's error envelope. */
export const ErrorBody = z.object({
  data: z.null(),
  error: z.object({
    status: z.number().int(),
    name: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ErrorBody = z.infer<typeof ErrorBody>;

const timestamp = z.iso.datetime();

/** An account as its owner sees it. It never carries a password or a token. */
export const User = z.object({
  id: z.number().int(),
  documentId: z.string().min(1),
  username: z.string().min(1),
  email: z.email(),
  confirmed: z.boolean(),
  blocked: z.boolean(),
  createdAt: timestamp,
  updatedAt: timestamp,
});
export type User = z.infer<typeof User>;

export const RegisterRequest = z.object({
  username: z.string().min(1).max(255),
  email: z.email(),
  password: z.string().min(8).max(255),
});
export type RegisterRequest = z.infer<typeof RegisterRequest>;

export const SignInRequest = z.object({
  /** The account's email address or username. */
  identifier: z.string().min(1),
  password: z.string().min(1),
});
export type SignInRequest = z.infer<typeof SignInRequest>;

/** A short-lived access token and the refresh token that renews it once. */
export const TokenPair = z.object({
  jwt: z.string().min(1),
  refreshToken: z.string().min(1),
  /** Seconds until the access token stops working. */
  expiresIn: z.number().int().positive(),
});
export type TokenPair = z.infer<typeof TokenPair>;

export const AuthSession = TokenPair.extend({ user: User });
export type AuthSession = z.infer<typeof AuthSession>;

export const RefreshRequest = z.object({ refreshToken: z.string().min(1) });
export type RefreshRequest = z.infer<typeof RefreshRequest>;

export const SignOutResponse = z.object({ ok: z.literal(true) });

export const DeleteAccountRequest = z.object({ password: z.string().min(1) });
export type DeleteAccountRequest = z.infer<typeof DeleteAccountRequest>;

export const SavedLocation = z.object({
  label: z.string().max(200),
  point: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }),
  source: z.enum(["device", "address"]),
});
export type SavedLocation = z.infer<typeof SavedLocation>;

/** The themes an account can pin; the web app checks this list against its design tokens. */
export const THEMES = ["system", "light", "dark", "garden"] as const;

/** What an account personalises. The newest `updatedAt` wins when two devices disagree. */
export const AccountSettings = z.object({
  theme: z.enum(THEMES),
  units: z.enum(["metric", "imperial"]),
  location: SavedLocation.nullable(),
  updatedAt: timestamp,
});
export type AccountSettings = z.infer<typeof AccountSettings>;

const envelope = <T extends z.ZodType>(data: T) => z.object({ data });

/** `data` is null until the account saves settings for the first time. */
export const SettingsResponse = envelope(AccountSettings.nullable());
export type SettingsResponse = z.infer<typeof SettingsResponse>;

export const SaveSettingsRequest = envelope(AccountSettings);
export type SaveSettingsRequest = z.infer<typeof SaveSettingsRequest>;

export const SavedSettingsResponse = envelope(AccountSettings);

/** Everything the web app needs right after sign-in, in one request. */
export const BootstrapResponse = envelope(z.object({ user: User, settings: AccountSettings.nullable() }));
export type BootstrapResponse = z.infer<typeof BootstrapResponse>;

/** Optional parts of the API a server may have switched off. */
export const FEATURES = ["signUp"] as const;
export type Feature = (typeof FEATURES)[number];

export const ContractResponse = envelope(
  z.object({
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    features: z.record(z.string(), z.boolean()),
  }),
);
export type ContractResponse = z.infer<typeof ContractResponse>;
