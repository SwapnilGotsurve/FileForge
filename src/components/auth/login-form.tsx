"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Globe2, LoaderCircle } from "lucide-react";

export function LoginForm({
  authReady,
  googleEnabled,
  returnTo,
  initialError,
}: {
  authReady: boolean;
  googleEnabled: boolean;
  returnTo: string;
  initialError: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await signIn("credentials", {
        email,
        password,
        code,
        redirect: false,
        redirectTo: returnTo,
      });
      if (!result || result.error) {
        setError("We couldn't sign you in. Check your details and make sure your email is verified.");
        return;
      }
      router.replace(result.url ?? returnTo);
      router.refresh();
    } catch {
      setError("Sign-in is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function googleSignIn() {
    setBusy(true);
    setError("");
    try {
      await signIn("google", { redirectTo: returnTo });
    } catch {
      setError("Google sign-in is temporarily unavailable. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <form className="auth-fields" onSubmit={submit}>
        <label htmlFor="login-email">
          Email address
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={!authReady || busy}
          />
        </label>
        <label htmlFor="login-password">
          Password
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={!authReady || busy}
          />
        </label>
        <label htmlFor="login-code">
          Authenticator or recovery code <span className="optional-label">If enabled</span>
          <input
            id="login-code"
            name="code"
            type="text"
            inputMode="text"
            autoComplete="one-time-code"
            pattern="(?:[0-9]{6}|[A-Za-z0-9_-]{12})"
            maxLength={12}
            value={code}
            onChange={(event) => setCode(event.target.value.slice(0, 12))}
            disabled={!authReady || busy}
          />
        </label>
        <div className="auth-options"><span>Use your account password</span><Link href="/forgot-password">Forgot password?</Link></div>
        <button className="button auth-submit" type="submit" disabled={!authReady || busy}>
          {busy ? <><LoaderCircle className="spin" size={17} /> Signing in…</> : "Sign in"}
        </button>
      </form>
      {googleEnabled && (
        <>
          <div className="auth-divider"><span>or</span></div>
          <button className="button button-secondary auth-google" type="button" onClick={googleSignIn} disabled={busy}>
            <Globe2 size={17} /> Continue with Google
          </button>
        </>
      )}
      <p className="auth-bottom">New to FileForge? <Link href="/register">Create an account</Link></p>
    </div>
  );
}
