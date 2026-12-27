"use client";

import { useState, type FormEvent } from "react";
import { LoaderCircle } from "lucide-react";

export function ForgotPasswordForm({ enabled }: { enabled: boolean }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error ?? "We couldn't process that request.");
        return;
      }
      setMessage(result.message ?? "If an account can be recovered, a reset link will be sent.");
    } catch {
      setError("Password recovery is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      {message && <p className="auth-message auth-message-success" role="status">{message}</p>}
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <form className="auth-fields" onSubmit={submit}>
        <label htmlFor="recovery-email">
          Email address
          <input
            id="recovery-email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={!enabled || busy}
          />
        </label>
        <button className="button auth-submit" type="submit" disabled={!enabled || busy}>
          {busy ? <><LoaderCircle className="spin" size={17} /> Sending…</> : "Send reset link"}
        </button>
      </form>
    </div>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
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
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error ?? "We couldn't reset your password.");
        return;
      }
      setMessage(result.message ?? "Password updated. You can now sign in.");
      setPassword("");
    } catch {
      setError("Password reset is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      {message && <p className="auth-message auth-message-success" role="status">{message}</p>}
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <form className="auth-fields" onSubmit={submit}>
        <label htmlFor="reset-password">
          New password
          <input
            id="reset-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy || !token}
          />
          <small>At least 12 characters, with upper- and lowercase letters and a number.</small>
        </label>
        <button className="button auth-submit" type="submit" disabled={busy || !token}>
          {busy ? <><LoaderCircle className="spin" size={17} /> Updating…</> : "Set new password"}
        </button>
      </form>
    </div>
  );
}
