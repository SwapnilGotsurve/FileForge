import { createHash, randomBytes } from "node:crypto";
import { getMongoDb } from "@/lib/mongodb";

export type AuthTokenPurpose = "verify-email" | "reset-password" | "delete-account";

export type AuthTokenDocument = {
  purpose: AuthTokenPurpose;
  userId: string;
  email: string;
  tokenHash: string;
  createdAt: Date;
  expiresAt: Date;
};

export async function createAuthToken(
  purpose: AuthTokenPurpose,
  userId: string,
  email: string,
  lifetimeMs: number,
) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const now = new Date();
  const db = await getMongoDb();
  await db.collection<AuthTokenDocument>("auth_tokens").deleteMany({ purpose, userId });
  await db.collection<AuthTokenDocument>("auth_tokens").insertOne({
    purpose,
    userId,
    email,
    tokenHash,
    createdAt: now,
    expiresAt: new Date(now.getTime() + lifetimeMs),
  });
  return token;
}

export async function consumeAuthToken(purpose: AuthTokenPurpose, token: string) {
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const db = await getMongoDb();
  return db.collection<AuthTokenDocument>("auth_tokens").findOneAndDelete({
    purpose,
    tokenHash,
    expiresAt: { $gt: new Date() },
  });
}
