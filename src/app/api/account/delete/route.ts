import { createHash } from "node:crypto";
import { getApiUser } from "@/lib/auth/guards";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { consumeAuthToken, type AuthTokenDocument } from "@/lib/auth/tokens";
import { tokenSchema } from "@/lib/auth/validation";
import { mongoAuthAdapter } from "@/lib/auth/adapter";
import { getMongoDb } from "@/lib/mongodb";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);

  const parsed = tokenSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("This deletion link is invalid or expired.", 400);

  try {
    const context = await getApiUser();
    if (!context) return jsonError("Sign in again before confirming account deletion.", 401);
    const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
    const db = await getMongoDb();
    const pendingToken = await db.collection<AuthTokenDocument>("auth_tokens").findOne({
      purpose: "delete-account",
      tokenHash,
      userId: context.user._id.toHexString(),
      email: context.user.email,
      expiresAt: { $gt: new Date() },
    });
    if (!pendingToken) return jsonError("This deletion link is invalid or expired.", 400);

    const token = await consumeAuthToken("delete-account", parsed.data.token);
    if (!token || token.userId !== context.user._id.toHexString() || token.email !== context.user.email) {
      return jsonError("This deletion link is invalid or expired.", 400);
    }
    if (!mongoAuthAdapter.deleteUser) {
      throw new Error("The Auth.js adapter does not support account deletion.");
    }
    const deleted = await mongoAuthAdapter.deleteUser(context.user._id.toHexString());
    if (!deleted) return jsonError("The account could not be found.", 404);
    return Response.json({ message: "Your FileForge account has been permanently deleted." });
  } catch (error) {
    console.error("Account deletion failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("We couldn't delete your account right now.", 503);
  }
}
