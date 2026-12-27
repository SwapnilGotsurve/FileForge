import { getMongoDb } from "@/lib/mongodb";
import { isEmailDeliveryConfigured } from "@/lib/auth/config";
import { authLink, sendAuthEmail } from "@/lib/auth/email";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { consumeEmailAndAddressLimits } from "@/lib/auth/rate-limit";
import { emailOnlySchema } from "@/lib/auth/validation";
import { normalizeEmail, type UserDocument } from "@/lib/auth/users";
import { createAuthToken } from "@/lib/auth/tokens";

const genericMessage = "If an account can be recovered, check its inbox for password-reset instructions.";
const hour = 60 * 60 * 1000;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);
  if (!isEmailDeliveryConfigured()) return jsonError("Password recovery email is not configured.", 503);

  const body = await readJson(request);
  const parsed = emailOnlySchema.safeParse(body);
  if (!parsed.success) return jsonError("Enter a valid email address.", 400);
  const email = normalizeEmail(parsed.data.email);

  try {
    const allowed = await consumeEmailAndAddressLimits("forgot-password", email, request, 3, 8, hour);
    if (!allowed) return jsonError("Too many requests. Try again later.", 429);

    const db = await getMongoDb();
    const user = await db.collection<UserDocument>("users").findOne({ email });
    if (user?.passwordHash && user.emailVerified) {
      const token = await createAuthToken(
        "reset-password",
        user._id.toHexString(),
        user.email,
        30 * 60 * 1000,
      );
      const link = authLink("/reset-password", token);
      await sendAuthEmail({
        to: user.email,
        subject: "Reset your FileForge password",
        text: `Reset your FileForge password within 30 minutes: ${link}`,
        html: `<p>Reset your FileForge password within 30 minutes.</p><p><a href="${link}">Reset password</a></p>`,
      });
    }
    return Response.json({ message: genericMessage });
  } catch (error) {
    console.error("Password recovery request failed:", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ message: genericMessage });
  }
}
