import type { Metadata } from "next";
import Link from "next/link";
import { VerifyEmail } from "@/components/auth/verify-email";

export const metadata: Metadata = {
  title: "Verify your email",
  description: "Verify your FileForge email address.",
};

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const validTokenShape = Boolean(token && /^[A-Za-z0-9_-]{43}$/.test(token));
  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">ONE LAST STEP</span>
        <h1>Verify your email</h1>
        <p>Confirm that this email address belongs to you to unlock full account access.</p>
        {!validTokenShape && (
          <div className="notice-box auth-setup-note" role="alert">
            This verification link is missing or malformed. Sign in to your account and request a fresh link from the dashboard.
          </div>
        )}
        <VerifyEmail token={validTokenShape && token ? token : ""} />
        <p className="auth-bottom"><Link href="/login">Back to sign in</Link></p>
      </section>
    </main>
  );
}
