import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/recovery-form";

export const metadata: Metadata = {
  title: "Choose a new password",
  description: "Set a new secure FileForge password.",
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const validTokenShape = Boolean(token && /^[A-Za-z0-9_-]{43}$/.test(token));
  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">ACCOUNT RECOVERY</span>
        <h1>Choose a new password</h1>
        <p>Use at least 12 characters, including uppercase and lowercase letters and a number.</p>
        {!validTokenShape && (
          <div className="notice-box auth-setup-note" role="alert">
            This password-reset link is missing or malformed. Request a new link to continue.
          </div>
        )}
        <ResetPasswordForm token={validTokenShape && token ? token : ""} />
        <p className="auth-bottom"><Link href="/forgot-password">Request another reset link</Link></p>
      </section>
    </main>
  );
}
