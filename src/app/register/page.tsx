import type { Metadata } from "next";
import { isAuthConfigured, isEmailDeliveryConfigured, isGoogleConfigured } from "@/lib/auth/config";
import { redirectSignedInUser } from "@/lib/auth/guards";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create your account",
  description: "Create a verified FileForge account.",
};

export default async function RegisterPage() {
  const authReady = isAuthConfigured();
  const emailEnabled = authReady && isEmailDeliveryConfigured();
  const googleEnabled = authReady && isGoogleConfigured();
  if (authReady) await redirectSignedInUser();

  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">A BETTER WAY TO WORK</span>
        <h1>Create your account</h1>
        {!authReady && (
          <div className="notice-box auth-setup-note" role="status">
            Add MongoDB and an Auth.js secret to enable account access.
            Add the values to <code>.env.local</code>; setup steps are in the project README.
          </div>
        )}
        {authReady && !emailEnabled && (
          <div className="notice-box auth-setup-note" role="status">
            Email registration needs local email preview or Resend delivery.
            {googleEnabled ? " You can also continue with Google below." : " Setup steps are in the project README."}
          </div>
        )}
        <RegisterForm enabled={emailEnabled} googleEnabled={googleEnabled} />
      </section>
    </main>
  );
}
