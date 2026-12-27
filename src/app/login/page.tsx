import type { Metadata } from "next";
import Link from "next/link";
import { isAuthConfigured, isGoogleConfigured } from "@/lib/auth/config";
import { redirectSignedInUser } from "@/lib/auth/guards";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Securely sign in to your FileForge account.",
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

function loginError(code?: string) {
  if (code === "OAuthAccountNotLinked") {
    return "This email already has a password account. Sign in with your password first; accounts are not linked automatically.";
  }
  if (code === "session-expired") return "Your session expired or your password changed. Please sign in again.";
  if (code === "forbidden") return "You don't have access to that page.";
  if (code === "auth-not-configured") return "Authentication isn't configured yet. See the Auth.js setup steps in README.md.";
  return "";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const authReady = isAuthConfigured();
  const googleEnabled = authReady && isGoogleConfigured();
  if (authReady) await redirectSignedInUser();

  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">WELCOME BACK</span>
        <h1>Sign in to FileForge</h1>
        <p>Pick up right where your files left off.</p>
        {!authReady && (
          <div className="notice-box auth-setup-note" role="status">
            Add <code>MONGODB_URI</code> and <code>AUTH_SECRET</code> to <code>.env.local</code> to enable sign-in.
            Setup steps are in the project README.
          </div>
        )}
        <LoginForm
          authReady={authReady}
          googleEnabled={googleEnabled}
          returnTo={safeReturnTo(params.callbackUrl)}
          initialError={loginError(params.error)}
        />
        <p className="auth-privacy-note">Google accounts must use Continue with Google. Email/password sign-in requires a verified FileForge password account.</p>
        <p className="auth-bottom">Need a hand? <Link href="/tools">Use FileForge without signing in</Link></p>
      </section>
    </main>
  );
}
