import { createHash } from "node:crypto";
import { getMongoDb } from "@/lib/mongodb";

type RateLimitDocument = {
  _id: string;
  count: number;
  expiresAt: Date;
};

export function requestClientAddress(request: Request) {
  const realIp = request.headers.get("x-real-ip")?.trim();
  const forwardedIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return realIp || forwardedIp || "unknown";
}

export async function consumeRateLimit(
  action: string,
  identifier: string,
  limit: number,
  windowMs: number,
) {
  const bucket = Math.floor(Date.now() / windowMs);
  const identityHash = createHash("sha256").update(identifier).digest("hex");
  const key = `${action}:${identityHash}:${bucket}`;
  const db = await getMongoDb();
  const counter = await db.collection<RateLimitDocument>("auth_rate_limits").findOneAndUpdate(
    { _id: key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expiresAt: new Date((bucket + 2) * windowMs) },
    },
    { upsert: true, returnDocument: "after" },
  );
  return (counter?.count ?? limit + 1) <= limit;
}

export async function consumeEmailAndAddressLimits(
  action: string,
  email: string,
  request: Request,
  emailLimit: number,
  addressLimit: number,
  windowMs: number,
) {
  const address = requestClientAddress(request);
  const emailAllowed = await consumeRateLimit(`${action}:email`, email, emailLimit, windowMs);
  const addressAllowed = await consumeRateLimit(`${action}:address`, address, addressLimit, windowMs);
  return emailAllowed && addressAllowed;
}
