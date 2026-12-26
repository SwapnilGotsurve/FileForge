"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { LoaderCircle } from "lucide-react";

export function DeleteAccountConfirmation({ token, userId }: { token: string; userId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "Your account could not be deleted.");
        return;
      }
      let historyClearFailed = false;
      try {
        window.localStorage.removeItem(`fileforge:history:${userId}`);
      } catch {
        historyClearFailed = true;
      }
      await signOut({
        redirectTo: historyClearFailed
          ? "/account-deleted?historyClearFailed=true"
          : "/account-deleted",
      });
      router.refresh();
    } catch {
      setError("Account deletion is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <form className="auth-fields" onSubmit={submit}>
        <button className="button auth-submit danger-button" type="submit" disabled={busy}>
          {busy ? <><LoaderCircle className="spin" size={17} /> Deleting account…</> : "Permanently delete account"}
        </button>
      </form>
    </div>
  );
}
