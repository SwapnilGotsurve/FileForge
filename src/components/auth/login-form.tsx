"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { GoogleSignInButton } from "./google-sign-in-button";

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
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [showMfaField, setShowMfaField] = useState(false);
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
        setError("We couldn't sign you in. Use your FileForge password and verify your email first. If you signed up with Google, choose Continue with Google. If you use multi-factor authentication, enter your code.");
        return;
      }
      router.replace(result.url ?? returnTo);
    } catch {
      setError("Sign-in is temporarily unavailable. Please try again.");
    } finally {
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
            onChange={(event) => {
              setEmail(event.target.value);
              setError("");
            }}
            disabled={!authReady || busy}
          />
        </label>
        <label htmlFor="login-password">
          Password
          <span className="password-field-wrap">
            <input
              id="login-password"
              className="password-field-input"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              maxLength={128}
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setError("");
              }}
              disabled={!authReady || busy}
            />
            <button
              className="password-visibility-button"
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              disabled={!authReady || busy}
            >{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </span>
        </label>
        <div className="auth-mfa-option">
          <button
            className="text-button auth-mfa-toggle"
            type="button"
            aria-expanded={showMfaField}
            aria-controls="login-code-panel"
            onClick={() => {
              if (showMfaField) setCode("");
              setShowMfaField(!showMfaField);
            }}
            disabled={!authReady || busy}
          >{showMfaField ? "Hide authenticator code" : "Use an authenticator or recovery code"}</button>
          <div id="login-code-panel" hidden={!showMfaField}>
            <label htmlFor="login-code">
              Authenticator or recovery code
              <input
                id="login-code"
                name="code"
                type="text"
                inputMode="text"
                autoComplete="one-time-code"
                pattern="(?:[0-9]{6}|[A-Za-z0-9_-]{12})"
                maxLength={12}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.slice(0, 12));
                  setError("");
                }}
                disabled={!authReady || busy}
              />
            </label>
          </div>
        </div>
        <div className="auth-options"><span>Use your account password</span><Link href="/forgot-password">Forgot password?</Link></div>
        <button className="button auth-submit" type="submit" disabled={!authReady || busy}>
          {busy ? <><LoaderCircle className="spin" size={17} /> Signing in…</> : "Sign in"}
        </button>
      </form>
      {googleEnabled && (
        <>
          <div className="auth-divider"><span>or</span></div>
          <GoogleSignInButton returnTo={returnTo} disabled={busy} />
        </>
      )}
      <p className="auth-bottom">New to FileForge? <Link href="/register">Create an account</Link></p>
    </div>
  );
}
