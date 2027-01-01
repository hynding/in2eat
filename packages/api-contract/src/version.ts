/**
 * The contract's own version, in semver. A change that breaks a client or a
 * server is a major bump; the web app refuses a server on another major.
 */
export const CONTRACT_VERSION = "1.0.0";

export const contractMajor = (version: string): number => Number.parseInt(version.split(".")[0] ?? "", 10);
