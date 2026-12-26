"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSignOut() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/mfa/clear", { method: "POST" });
      if (!response.ok) {
        setError("Could not safely clear the authenticator challenge. Try signing out again.");
        return;
      }
      await signOut({ redirectTo: "/" });
    } catch {
      setError("Could not safely clear the authenticator challenge. Try signing out again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <button className="button button-secondary" type="button" onClick={handleSignOut} disabled={busy}>
        {busy ? "Signing out…" : "Sign out"}
      </button>
    </>
  );
}
