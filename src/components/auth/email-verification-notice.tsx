"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";

type DeliveryState = "pending" | "preview" | "failed" | "required";

export function EmailVerificationNotice({ state }: { state: DeliveryState }) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(
    state === "failed"
      ? "We couldn't deliver the verification email. Check the sender configuration, then request a fresh link."
      : state === "preview"
        ? "This development setup prints the verification link in the terminal running npm run dev."
        : state === "required"
          ? "Verify your email to unlock account settings, history, and other account features."
          : "Your account is signed in with limited access until you verify your email.",
  );
  const [error, setError] = useState("");

  async function resend() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/verification/resend", { method: "POST" });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error ?? "We couldn't send a verification link. Try again later.");
        return;
      }
      setFeedback(result.message ?? "A fresh verification link has been sent.");
    } catch {
      setError("Verification email is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="simple-card" aria-labelledby="verify-email-heading">
      <span className="eyebrow">LIMITED ACCOUNT ACCESS</span>
      <h2 id="verify-email-heading">Verify your email</h2>
      <p>{feedback}</p>
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <button className="button button-secondary" type="button" onClick={resend} disabled={busy}>
        {busy ? <><LoaderCircle className="spin" size={16} /> Sending…</> : "Resend verification email"}
      </button>
    </section>
  );
}
