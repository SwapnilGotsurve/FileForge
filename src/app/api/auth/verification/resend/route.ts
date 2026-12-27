import { getApiUser } from "@/lib/auth/guards";
import { isEmailDeliveryConfigured } from "@/lib/auth/config";
import { sendVerificationEmail } from "@/lib/auth/email";
import { authServiceUnavailable, jsonError, sameOrigin } from "@/lib/auth/http";
import { consumeEmailAndAddressLimits } from "@/lib/auth/rate-limit";

const hour = 60 * 60 * 1000;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);
  if (!isEmailDeliveryConfigured()) return jsonError("Email verification is not configured.", 503);

  try {
    const context = await getApiUser(false, true);
    if (!context) return jsonError("Sign in to request email verification.", 401);
    if (context.user.emailVerified) {
      return Response.json({ message: "Your email is already verified." });
    }

    const allowed = await consumeEmailAndAddressLimits(
      "verify-email-resend",
      context.user.email,
      request,
      3,
      8,
      hour,
    );
    if (!allowed) return jsonError("Too many requests. Try again later.", 429);

    const delivery = await sendVerificationEmail(context.user._id.toHexString(), context.user.email);
    return Response.json({
      message: delivery.fallback
        ? "Resend could not deliver the email. A local verification link was printed in the development server terminal."
        : delivery.preview
          ? "The verification link was printed in the development server terminal."
          : "A fresh verification link has been sent. It expires in 30 minutes.",
    });
  } catch (error) {
    console.error("Verification email resend failed:", error instanceof Error ? error.message : "UnknownError");
    return jsonError(
      process.env.NODE_ENV === "development"
        ? "We couldn't prepare a verification link. Check the server logs and try again."
        : "We couldn't send the verification email right now. Try again later.",
      503,
    );
  }
}
