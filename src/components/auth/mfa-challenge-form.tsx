"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

export function MfaChallengeForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/mfa/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "That code could not be verified.");
        return;
      }
      router.replace(returnTo);
      router.refresh();
    } catch {
      setError("Authenticator verification is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <form className="auth-fields" onSubmit={submit}>
        <label htmlFor="mfa-code">
          {useRecoveryCode ? "Recovery code" : "Authenticator code"}
          <input
            id="mfa-code"
            name="code"
            type="text"
            inputMode={useRecoveryCode ? "text" : "numeric"}
            autoComplete="one-time-code"
            pattern={useRecoveryCode ? "[A-Za-z0-9_-]{12}" : "[0-9]{6}"}
            maxLength={useRecoveryCode ? 12 : 6}
            required
            value={code}
            onChange={(event) => setCode(event.target.value.slice(0, useRecoveryCode ? 12 : 6))}
            disabled={busy}
          />
        </label>
        <button
          className="text-button auth-mfa-toggle"
          type="button"
          onClick={() => {
            setCode("");
            setUseRecoveryCode(!useRecoveryCode);
            setError("");
          }}
          disabled={busy}
        >
          {useRecoveryCode ? "Use authenticator app" : "Use a recovery code"}
        </button>
        <button
          className="button auth-submit"
          type="submit"
          disabled={busy || (useRecoveryCode
            ? !/^[A-Za-z0-9_-]{12}$/.test(code)
            : !/^\d{6}$/.test(code))}
        >
          {busy ? <><LoaderCircle className="spin" size={17} /> Verifying…</> : "Verify and continue"}
        </button>
      </form>
    </div>
  );
}
