import { env, isLive } from "../env";
import { decrypt } from "../crypto";
import { MockXClient } from "./MockXClient";
import { RealXClient } from "./RealXClient";
import type { XClient } from "./types";

export * from "./types";

const mock = new MockXClient();

// Returns the appropriate X client. In live mode an OAuth2 access token is
// required (decrypted from the User record by the caller).
export function getXClient(encryptedAccessToken?: string | null): XClient {
  if (!isLive) return mock;
  if (!encryptedAccessToken) {
    throw new Error("X_MODE=live but no access token available — log in via /api/auth/x");
  }
  return new RealXClient(decrypt(encryptedAccessToken));
}

export function xModeLabel(): string {
  return isLive ? "live" : "mock";
}

export { env };
