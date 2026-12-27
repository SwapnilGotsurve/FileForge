"use client";

import { useState } from "react";
import { LoaderCircle } from "lucide-react";

type DeliveryState = "pending" | "preview" | "fallback" | "failed" | "required";

const deliveryMessages: Record<DeliveryState, string> = {
  pending: "Verify your email to unlock account settings and history.",
  preview: "The verification link is in the development server terminal.",
  fallback: "Resend couldn't deliver the email. The verification link is in the development server terminal.",
  failed: "We couldn't prepare a verification link. Check the server logs and try again.",
  required: "Verify your email to unlock account settings and history.",
};

export function EmailVerificationNotice({ state }: { state: DeliveryState }) {
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(deliveryMessages[state]);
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
