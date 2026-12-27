import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import { consumeEmailAndAddressLimits } from "@/lib/auth/rate-limit";
import { isGoogleConfigured, isAdminEmail } from "@/lib/auth/config";
import { loginSchema } from "@/lib/auth/validation";
import { normalizeEmail, type UserDocument } from "@/lib/auth/users";
import { getMongoDb } from "@/lib/mongodb";
import { mongoAuthAdapter } from "@/lib/auth/adapter";

let timingHash: Promise<string> | undefined;

function getTimingHash() {
  timingHash ??= bcrypt.hash(randomUUID(), 12);
  return timingHash;
}

const credentialProvider = Credentials({
  name: "Email and password",
  credentials: {
    email: { label: "Email", type: "email" },
    password: { label: "Password", type: "password" },
  },
  async authorize(credentials, request) {
    const parsed = loginSchema.safeParse(credentials);
    if (!parsed.success) return null;
    const { email, password } = parsed.data;
    if (
      !(await consumeEmailAndAddressLimits(
        "login",
        email,
        request,
        10,
        30,
        15 * 60 * 1000,
      ))
    ) {
      return null;
    }

    const db = await getMongoDb();
    const user = await db.collection<UserDocument>("users").findOne({ email: normalizeEmail(email) });
    const hash = user?.passwordHash ?? (await getTimingHash());
    const passwordMatches = await bcrypt.compare(password, hash);
    if (
      !user ||
      user.isDisabled ||
      !user.passwordHash ||
      !passwordMatches
    ) return null;

    return {
      id: user._id.toHexString(),
      email: user.email,
      name: user.name,
      image: user.image,
      role: user.role,
      emailVerified: user.emailVerified,
      sessionVersion: user.sessionVersion,
      mfaVerified: !user.mfaEnabled,
    };
  },
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: mongoAuthAdapter,
  secret: process.env.AUTH_SECRET,
  trustHost: process.env.AUTH_TRUST_HOST === "true",
  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60,
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    credentialProvider,
    ...(isGoogleConfigured() ? [Google({})] : []),
  ],
  callbacks: {
    async signIn({ account, profile }) {
      if (account?.provider === "google") {
        if (profile?.email_verified !== true) return false;
        const email = profile.email ? normalizeEmail(profile.email) : "";
        if (!email) return false;
        const db = await getMongoDb();
        const user = await db.collection<UserDocument>("users").findOne({ email });
        return !user?.isDisabled;
      }
      return true;
    },
    async jwt({ token, user, account }) {
      if (user && account) {
        const email = user.email ? normalizeEmail(user.email) : "";
        token.isEmailVerified = Boolean(user.emailVerified);
        token.role = token.isEmailVerified && email && isAdminEmail(email) ? "admin" : "user";
        token.sessionVersion = user.sessionVersion ?? 0;
        if (account.provider === "credentials") {
          token.mfaVerified = user.mfaVerified === true;
        } else {
          const id = typeof user.id === "string" && /^[a-f\d]{24}$/i.test(user.id) ? user.id : "";
          const db = await getMongoDb();
          const storedUser = id
            ? await db.collection<UserDocument>("users").findOne({ _id: new ObjectId(id) })
            : null;
          token.isEmailVerified = Boolean(storedUser?.emailVerified ?? user.emailVerified);
          token.role = token.isEmailVerified && email && isAdminEmail(email) ? "admin" : "user";
          token.mfaVerified = !storedUser?.mfaEnabled;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.role = token.role === "admin" ? "admin" : "user";
        session.user.isEmailVerified = token.isEmailVerified === true;
        session.user.sessionVersion = Number(token.sessionVersion ?? 0);
        session.user.mfaVerified = token.mfaVerified === true;
      }
      return session;
    },
  },
});
