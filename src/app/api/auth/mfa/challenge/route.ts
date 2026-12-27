import { NextResponse } from "next/server";
import { getApiUser } from "@/lib/auth/guards";
import { createMfaChallengeToken, mfaChallengeCookieName } from "@/lib/auth/mfa-challenge";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { consumeRateLimit, requestClientAddress } from "@/lib/auth/rate-limit";
import { consumeUserTotp } from "@/lib/auth/totp";
import { mfaCodeSchema } from "@/lib/auth/validation";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);

  const parsed = mfaCodeSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Enter a valid authenticator code or recovery code.", 400);

  try {
    const context = await getApiUser(false);
    if (!context) return jsonError("Your session expired. Sign in again.", 401);
    if (!context.user.mfaEnabled) return jsonError("Authenticator security is not enabled.", 409);
    const allowed = await consumeRateLimit(
      "mfa-challenge",
      `${context.user._id.toHexString()}:${requestClientAddress(request)}`,
      8,
      15 * 60 * 1000,
    );
    if (!allowed) return jsonError("Too many code attempts. Try again later.", 429);
    if (!(await consumeUserTotp(context.user, parsed.data.code))) {
      return jsonError("That code is invalid or already used.", 400);
    }

    const response = NextResponse.json({ message: "Authenticator code accepted." });
    response.cookies.set(
      mfaChallengeCookieName,
      createMfaChallengeToken(
        context.user._id.toHexString(),
        context.session.user.sessionVersion,
      ),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 60,
      },
    );
    return response;
  } catch (error) {
    console.error("Authenticator challenge failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("Authenticator verification is temporarily unavailable.", 503);
  }
}
