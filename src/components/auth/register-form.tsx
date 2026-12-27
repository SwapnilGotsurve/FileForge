"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";

export function RegisterForm({ enabled }: { enabled: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error ?? "We couldn't create your account. Please try again.");
        return;
      }
      setMessage(result.message ?? "Check your email for a verification link.");
      setPassword("");
    } catch {
      setError("Sign-up is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      {message && <p className="auth-message auth-message-success" role="status">{message}</p>}
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <form className="auth-fields" onSubmit={submit}>
        <label htmlFor="register-name">
          Name <span className="optional-label">Optional</span>
          <input
            id="register-name"
            name="name"
            autoComplete="name"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={!enabled || busy}
          />
        </label>
        <label htmlFor="register-email">
          Email address
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={!enabled || busy}
          />
        </label>
        <label htmlFor="register-password">
          Password
          <input
            id="register-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={!enabled || busy}
          />
          <small>At least 12 characters, with upper- and lowercase letters and a number.</small>
        </label>
        <button className="button auth-submit" type="submit" disabled={!enabled || busy}>
          {busy ? <><LoaderCircle className="spin" size={17} /> Creating account…</> : "Create account"}
        </button>
      </form>
      <p className="auth-consent">By continuing, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
      <p className="auth-bottom">Already have an account? <Link href="/login">Sign in</Link></p>
    </div>
  );
}
