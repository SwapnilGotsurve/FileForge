import type { Metadata } from "next";
import { MfaChallengeForm } from "@/components/auth/mfa-challenge-form";
import { requireMfaChallenge } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Verify authenticator",
  description: "Complete two-factor sign-in to FileForge.",
};

function safeReturnTo(value?: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }
  try {
    const url = new URL(value, "https://fileforge.invalid");
    return url.origin === "https://fileforge.invalid" ? `${url.pathname}${url.search}${url.hash}` : "/dashboard";
  } catch {
    return "/dashboard";
  }
}

export default async function MfaPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { user } = await requireMfaChallenge();
  const { callbackUrl } = await searchParams;
  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">TWO-FACTOR SECURITY</span>
        <h1>Verify your sign-in</h1>
        <p>Enter the six-digit code from your authenticator app, or choose a recovery code if you can’t access it.</p>
        <MfaChallengeForm returnTo={safeReturnTo(callbackUrl)} />
        <p className="auth-privacy-note">Signing in as {user.email}.</p>
      </section>
    </main>
  );
}
