import { getApiUser } from "@/lib/auth/guards";
import {
  createTotpSecret,
  createTotpUri,
  disableUserTotp,
  enableUserTotp,
  encryptTotpSecret,
} from "@/lib/auth/totp";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { consumeRateLimit, requestClientAddress } from "@/lib/auth/rate-limit";
import { mfaSetupSchema } from "@/lib/auth/validation";
import { getMongoDb } from "@/lib/mongodb";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);

  const parsed = mfaSetupSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Check the authenticator setup details.", 400);

  try {
    const context = await getApiUser();
    if (!context) return jsonError("Sign in again to manage authenticator security.", 401);
    const { session, user } = context;
    const db = await getMongoDb();

    if (parsed.data.action === "begin") {
      if (user.mfaEnabled) return jsonError("Authenticator security is already enabled.", 409);
      const secret = createTotpSecret();
      const result = await db.collection("users").updateOne(
        {
          _id: user._id,
          sessionVersion: session.user.sessionVersion,
          mfaEnabled: { $ne: true },
        },
        {
          $set: {
            mfaPendingSecretEncrypted: encryptTotpSecret(secret),
            updatedAt: new Date(),
          },
        },
      );
      if (result.modifiedCount !== 1) return jsonError("Your account changed. Refresh and try again.", 409);
      return Response.json({ secret, uri: createTotpUri(secret, user.email) });
    }

    const allowed = await consumeRateLimit(
      "mfa-settings",
      `${user._id.toHexString()}:${requestClientAddress(request)}`,
      8,
      15 * 60 * 1000,
    );
    if (!allowed) return jsonError("Too many authenticator attempts. Try again later.", 429);

    if (parsed.data.action === "enable") {
      if (user.mfaEnabled) return jsonError("Authenticator security is already enabled.", 409);
      const enabled = await enableUserTotp(user, parsed.data.code, session.user.sessionVersion);
      if (!enabled) return jsonError("That code is invalid or the setup expired. Start again.", 400);
      return Response.json({
        message: "Authenticator security enabled. Sign in again and enter a current authenticator code.",
        recoveryCodes: enabled,
      });
    }

    if (!user.mfaEnabled) return jsonError("Authenticator security is not enabled.", 409);
    const disabled = await disableUserTotp(user, parsed.data.code, session.user.sessionVersion);
    if (!disabled) return jsonError("That code is invalid or already used.", 400);
    return Response.json({
      message: "Authenticator security disabled. Sign in again to refresh your session.",
    });
  } catch (error) {
    console.error("Authenticator security update failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("Authenticator security could not be updated right now.", 503);
  }
}

