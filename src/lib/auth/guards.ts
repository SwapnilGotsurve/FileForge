import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { auth } from "@/auth";
import { mfaChallengeCookieName, verifyMfaChallengeToken } from "./mfa-challenge";
import { isAdminEmail, isAuthConfigured } from "./config";
import { getMongoDb } from "@/lib/mongodb";
import { objectIdFromString, type UserDocument } from "./users";

type SessionClaims = {
  user: {
    id: string;
    sessionVersion: number;
    mfaVerified: boolean;
  };
};

async function sessionUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const id = objectIdFromString(session.user.id);
  if (!id) return null;
  const db = await getMongoDb();
  const user = await db.collection<UserDocument>("users").findOne({ _id: id });
  if (!user || user.isDisabled || (user.sessionVersion ?? 0) !== session.user.sessionVersion) return null;
  return { session, user };
}

export async function redirectSignedInUser() {
  if (!isAuthConfigured()) return;
  const result = await sessionUser();
  if (result) {
    redirect(result.user.emailVerified && isAdminEmail(result.user.email) ? "/admin" : "/dashboard");
  }
}

async function hasMfaChallenge(session: SessionClaims) {
  const challenge = (await cookies()).get(mfaChallengeCookieName)?.value;
  return verifyMfaChallengeToken(
    challenge,
    session.user.id,
    session.user.sessionVersion,
  );
}

export async function requireUser(returnTo = "/dashboard") {
  if (!isAuthConfigured()) redirect("/login?error=auth-not-configured");
  const result = await sessionUser();
  if (!result) {
    const callback = returnTo === "/dashboard"
      ? ""
      : `&callbackUrl=${encodeURIComponent(returnTo)}`;
    redirect(`/login?error=session-expired${callback}`);
  }
  if (!result.user.emailVerified && returnTo !== "/dashboard") {
    redirect("/dashboard?verification=required");
  }
  if (
    result.user.emailVerified &&
    result.user.mfaEnabled &&
    !result.session.user.mfaVerified &&
    !(await hasMfaChallenge(result.session))
  ) redirect(`/mfa?callbackUrl=${encodeURIComponent(returnTo)}`);
  return result;
}

export async function requireAdmin() {
  const result = await requireUser("/admin");
  if (!isAdminEmail(result.user.email)) redirect("/dashboard?error=forbidden");
  return result;
}

export async function requireMfaChallenge() {
  if (!isAuthConfigured()) redirect("/login?error=auth-not-configured");
  const result = await sessionUser();
  if (!result) redirect("/login?error=session-expired");
  if (!result.user.emailVerified) redirect("/dashboard?verification=required");
  if (!result.user.mfaEnabled) redirect("/settings");
  if (result.session.user.mfaVerified || (await hasMfaChallenge(result.session))) {
    redirect("/dashboard");
  }
  return result;
}

export async function getApiUser(requireMfa = true, allowUnverified = false) {
  if (!isAuthConfigured()) return null;
  const result = await sessionUser();
  if (!result) return null;
  if (!allowUnverified && !result.user.emailVerified) return null;
  if (
    requireMfa &&
    result.user.mfaEnabled &&
    !result.session.user.mfaVerified &&
    !(await hasMfaChallenge(result.session))
  ) return null;
  return result;
}
