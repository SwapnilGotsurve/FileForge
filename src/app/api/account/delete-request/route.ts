import { getApiUser } from "@/lib/auth/guards";
import { authLink, sendAuthEmail } from "@/lib/auth/email";
import { isEmailDeliveryConfigured } from "@/lib/auth/config";
import { authServiceUnavailable, jsonError, sameOrigin } from "@/lib/auth/http";
import { createAuthToken } from "@/lib/auth/tokens";
import { consumeRateLimit, requestClientAddress } from "@/lib/auth/rate-limit";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);
  if (!isEmailDeliveryConfigured()) return jsonError("Account-deletion email is not configured.", 503);

  try {
    const context = await getApiUser();
    if (!context) return jsonError("Sign in again to request account deletion.", 401);
    if (!context.user.emailVerified) {
      return jsonError("Verify your email address before requesting account deletion.", 403);
    }
    const allowed = await consumeRateLimit(
      "account-deletion",
      `${context.user._id.toHexString()}:${requestClientAddress(request)}`,
      3,
      60 * 60 * 1000,
    );
    if (!allowed) return jsonError("Too many requests. Try again later.", 429);

    const token = await createAuthToken(
      "delete-account",
      context.user._id.toHexString(),
      context.user.email,
      30 * 60 * 1000,
    );
    const link = authLink("/delete-account", token);
    await sendAuthEmail({
      to: context.user.email,
      subject: "Confirm your FileForge account deletion",
      text: `This link permanently deletes your FileForge account and expires in 30 minutes: ${link}`,
      html: `<p>This link permanently deletes your FileForge account and expires in 30 minutes.</p><p><a href="${link}">Delete my account</a></p>`,
    });
    return Response.json({ message: "A confirmation link was sent to your verified email address." });
  } catch (error) {
    console.error("Account-deletion request failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("We couldn't send the account-deletion link right now.", 503);
  }
}
