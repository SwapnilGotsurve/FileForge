import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";
import { getMongoDb } from "@/lib/mongodb";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { consumeRateLimit, requestClientAddress } from "@/lib/auth/rate-limit";
import { resetPasswordSchema } from "@/lib/auth/validation";
import { consumeAuthToken } from "@/lib/auth/tokens";
import type { UserDocument } from "@/lib/auth/users";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);

  const body = await readJson(request);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Check your details.", 400);

  try {
    const allowed = await consumeRateLimit(
      "reset-password",
      requestClientAddress(request),
      8,
      60 * 60 * 1000,
    );
    if (!allowed) return jsonError("Too many attempts. Try again later.", 429);

    const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
    const db = await getMongoDb();
    const existingToken = await db.collection("auth_tokens").findOne({
      purpose: "reset-password",
      tokenHash,
      expiresAt: { $gt: new Date() },
    });
    if (!existingToken) return jsonError("This reset link is invalid or expired.", 400);

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const token = await consumeAuthToken("reset-password", parsed.data.token);
    if (!token) return jsonError("This reset link is invalid or expired.", 400);
    const result = await db.collection<UserDocument>("users").updateOne(
      { _id: new ObjectId(token.userId), email: token.email },
      { $set: { passwordHash, updatedAt: new Date() }, $inc: { sessionVersion: 1 } },
    );
    if (result.matchedCount !== 1) return jsonError("This reset link is invalid or expired.", 400);
    await db.collection("auth_tokens").deleteMany({
      purpose: "reset-password",
      userId: token.userId,
    });
    return Response.json({ message: "Password updated. You can now sign in." });
  } catch (error) {
    console.error("Password reset failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("We couldn't reset the password right now. Try again later.", 503);
  }
}
