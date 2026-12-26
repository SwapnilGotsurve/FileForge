import bcrypt from "bcryptjs";
import { MongoServerError, ObjectId } from "mongodb";
import { getMongoDb } from "@/lib/mongodb";
import { isEmailDeliveryConfigured } from "@/lib/auth/config";
import { authLink, sendAuthEmail } from "@/lib/auth/email";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { consumeEmailAndAddressLimits } from "@/lib/auth/rate-limit";
import { registerSchema } from "@/lib/auth/validation";
import { normalizeEmail, roleForEmail, type UserDocument } from "@/lib/auth/users";
import { createAuthToken } from "@/lib/auth/tokens";

const hour = 60 * 60 * 1000;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);
  if (!isEmailDeliveryConfigured()) return jsonError("Email verification is not configured.", 503);

  const body = await readJson(request);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Check your details.", 400);
  const { email, password, name } = parsed.data;

  try {
    const allowed = await consumeEmailAndAddressLimits("register", email, request, 3, 8, hour);
    if (!allowed) return jsonError("Too many sign-up attempts. Try again later.", 429);

    const db = await getMongoDb();
    const users = db.collection<UserDocument>("users");
    let user = await users.findOne({ email: normalizeEmail(email) });

    if (!user) {
      const now = new Date();
      const record: UserDocument = {
        _id: new ObjectId(),
        email: normalizeEmail(email),
        name: name ?? null,
        image: null,
        emailVerified: null,
        passwordHash: await bcrypt.hash(password, 12),
        role: roleForEmail(email),
        sessionVersion: 0,
        isDisabled: false,
        mfaEnabled: false,
        createdAt: now,
        updatedAt: now,
      };
      try {
        await users.insertOne(record);
        user = record;
      } catch (error) {
        if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
        user = await users.findOne({ email: normalizeEmail(email) });
      }
    }

    if (user && !user.emailVerified && user.passwordHash) {
      const token = await createAuthToken(
        "verify-email",
        user._id.toHexString(),
        user.email,
        30 * 60 * 1000,
      );
      const link = authLink("/verify-email", token);
      try {
        await sendAuthEmail({
          to: user.email,
          subject: "Verify your FileForge email",
          text: `Verify your FileForge account within 30 minutes: ${link}`,
          html: `<p>Verify your FileForge account within 30 minutes.</p><p><a href="${link}">Verify email</a></p>`,
        });
      } catch (error) {
        console.error("Verification email delivery failed:", error instanceof Error ? error.name : "UnknownError");
        // Keep the response indistinguishable from requests for existing accounts.
      }
    }

    return Response.json({
      message: "If this address can be registered, a verification link has been sent.",
    });
  } catch (error) {
    console.error("Registration request failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("We couldn't complete sign-up right now. Try again later.", 503);
  }
}
