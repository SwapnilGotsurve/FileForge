import { createHmac, timingSafeEqual } from "node:crypto";
import { requiredEnv } from "./config";

export const mfaChallengeCookieName = "fileforge-mfa";

const challengeLifetimeSeconds = 30 * 60;

function signature(payload: string) {
  return createHmac("sha256", requiredEnv("AUTH_SECRET")).update(payload).digest("base64url");
}

export function createMfaChallengeToken(userId: string, sessionVersion: number) {
  const expiresAt = Math.floor(Date.now() / 1000) + challengeLifetimeSeconds;
  const payload = `${userId}.${sessionVersion}.${expiresAt}`;
  return `${payload}.${signature(payload)}`;
}

export function verifyMfaChallengeToken(
  token: string | undefined,
  userId: string,
  sessionVersion: number,
) {
  if (!token) return false;
  const [tokenUserId, tokenVersion, expiryValue, tokenSignature, ...extra] = token.split(".");
  if (!tokenUserId || !tokenVersion || !expiryValue || !tokenSignature || extra.length) return false;
  if (tokenUserId !== userId || Number(tokenVersion) !== sessionVersion) return false;
  const expiry = Number(expiryValue);
  if (!Number.isSafeInteger(expiry) || expiry <= Math.floor(Date.now() / 1000)) return false;

  const payload = `${tokenUserId}.${tokenVersion}.${expiryValue}`;
  const expected = Buffer.from(signature(payload));
  const actual = Buffer.from(tokenSignature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
