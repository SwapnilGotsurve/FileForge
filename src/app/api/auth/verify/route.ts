import { ObjectId } from "mongodb";
import { getMongoDb } from "@/lib/mongodb";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { consumeRateLimit, requestClientAddress } from "@/lib/auth/rate-limit";
import { tokenSchema } from "@/lib/auth/validation";
import { consumeAuthToken } from "@/lib/auth/tokens";
import type { UserDocument } from "@/lib/auth/users";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);

  const body = await readJson(request);
  const parsed = tokenSchema.safeParse(body);
  if (!parsed.success) return jsonError("This verification link is invalid or expired.", 400);

  try {
    const allowed = await consumeRateLimit(
      "verify-email",
      requestClientAddress(request),
      20,
      15 * 60 * 1000,
    );
    if (!allowed) return jsonError("Too many attempts. Try again later.", 429);

    const token = await consumeAuthToken("verify-email", parsed.data.token);
    if (!token) return jsonError("This verification link is invalid or expired.", 400);
    const db = await getMongoDb();
    const result = await db.collection<UserDocument>("users").updateOne(
      { _id: new ObjectId(token.userId), email: token.email, emailVerified: null },
      { $set: { emailVerified: new Date(), updatedAt: new Date() } },
    );
    if (result.matchedCount !== 1) {
      const user = await db.collection<UserDocument>("users").findOne({
        _id: new ObjectId(token.userId),
        email: token.email,
      });
      if (!user?.emailVerified) return jsonError("This verification link is invalid or expired.", 400);
    }
    return Response.json({ message: "Email verified. Your account access is now active." });
  } catch (error) {
    console.error("Email verification failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("We couldn't verify your email right now. Try again later.", 503);
  }
}
