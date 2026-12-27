"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { LoaderCircle } from "lucide-react";

export function GoogleSignInButton({
  returnTo,
  disabled = false,
  label = "Continue with Google",
}: {
  returnTo: string;
  disabled?: boolean;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function continueWithGoogle() {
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
    <>
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <button
        className="button button-secondary auth-google"
        type="button"
        onClick={continueWithGoogle}
        disabled={disabled || busy}
      >
        {busy ? (
          <LoaderCircle className="spin" size={17} aria-hidden="true" />
        ) : (
          <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
            <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.2H24v8h11a9.4 9.4 0 0 1-4.1 6.2v5.2h6.7c3.9-3.6 6-8.9 6-15.2Z" />
            <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.2c-1.8 1.2-4 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H5.9v5.4A20 20 0 0 0 24 44Z" />
            <path fill="#FBBC05" d="M12.8 27.6a12 12 0 0 1 0-7.2V15H5.9a20 20 0 0 0 0 18Z" />
            <path fill="#EA4335" d="M24 12.2c3 0 5.7 1 7.8 3.1l5.9-5.9A19.7 19.7 0 0 0 24 4 20 20 0 0 0 5.9 15l6.9 5.4c1.6-4.7 6-8.2 11.2-8.2Z" />
          </svg>
        )}
        {busy ? "Connecting to Google…" : label}
      </button>
    </>
  );
}
