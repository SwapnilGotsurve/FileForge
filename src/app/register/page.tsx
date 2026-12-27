import type { Metadata } from "next";
import Link from "next/link";
import { isAuthConfigured, isEmailDeliveryConfigured } from "@/lib/auth/config";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a verified FileForge account.",
};

export default function RegisterPage() {
  const enabled = isAuthConfigured() && isEmailDeliveryConfigured();

  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">A BETTER WAY TO WORK</span>
        <h1>Create your account</h1>
        <p>One account for your FileForge workspace.</p>
        {!enabled && (
          <div className="notice-box auth-setup-note" role="status">
            Account creation needs MongoDB, an Auth.js secret, and a verified Resend sender.
            Add the values to <code>.env.local</code>; setup steps are in the project README.
          </div>
        )}
        <RegisterForm enabled={enabled} />
        <p className="auth-privacy-note">Email verification is required before password sign-in is enabled.</p>
        <p className="auth-bottom">Already have an account? <Link href="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
