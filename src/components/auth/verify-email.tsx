"use client";

import Link from "next/link";
import { useState } from "react";
import { LoaderCircle } from "lucide-react";

export function VerifyEmail({ token }: { token: string }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function verify() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error ?? "This verification link is invalid or expired.");
        return;
      }
      setMessage(result.message ?? "Email verified. Your account access is now active.");
    } catch {
      setError("Email verification is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      {message && <p className="auth-message auth-message-success" role="status">{message}</p>}
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <button className="button auth-submit" type="button" onClick={verify} disabled={!token || busy || Boolean(message)}>
        {busy ? <><LoaderCircle className="spin" size={17} /> Verifying…</> : "Verify email address"}
      </button>
      {message && <p className="auth-bottom"><Link href="/login">Continue to FileForge</Link></p>}
    </div>
  );
}
