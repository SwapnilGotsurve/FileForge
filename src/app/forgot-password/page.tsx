import type { Metadata } from "next";
import Link from "next/link";
import { isAuthConfigured, isEmailDeliveryConfigured } from "@/lib/auth/config";
import { ForgotPasswordForm } from "@/components/auth/recovery-form";

export const metadata: Metadata = {
  title: "Reset your password",
  description: "Request a secure FileForge password reset.",
};

export default function ForgotPasswordPage() {
  const enabled = isAuthConfigured() && isEmailDeliveryConfigured();
  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">ACCOUNT RECOVERY</span>
        <h1>Forgot your password?</h1>
        <p>Enter the email on your account. If it can be recovered, we’ll send a private reset link.</p>
        {!enabled && (
          <div className="notice-box auth-setup-note" role="status">
            Password recovery needs MongoDB, an Auth.js secret, and a verified Resend sender.
          </div>
        )}
        <ForgotPasswordForm enabled={enabled} />
        <p className="auth-bottom"><Link href="/login">Back to sign in</Link></p>
      </section>
    </main>
  );
}
