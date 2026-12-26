"use client";

import { useState, type FormEvent } from "react";
import { signOut } from "next-auth/react";
import { LoaderCircle } from "lucide-react";
import { clearHistory } from "@/lib/history";

type SetupResult = { secret: string; uri: string };
type ActionResult = { message?: string; error?: string; secret?: string; uri?: string; recoveryCodes?: string[] };

async function postJson(path: string, body?: object) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body ?? {}),
  });
  const result = (await response.json()) as ActionResult;
  if (!response.ok) throw new Error(result.error ?? "The request could not be completed.");
  return result;
}

export function AccountSecuritySettings({
  mfaEnabled,
  userId,
}: {
  mfaEnabled: boolean;
  userId: string;
}) {
  const [setup, setSetup] = useState<SetupResult | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [deletionRequested, setDeletionRequested] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  async function beginSetup() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await postJson("/api/auth/mfa", { action: "begin" });
      if (!result.secret || !result.uri) throw new Error("Authenticator setup could not be started.");
      setSetup({ secret: result.secret, uri: result.uri });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authenticator setup could not be started.");
    } finally {
      setBusy(false);
    }
  }

  async function updateMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const action = mfaEnabled ? "disable" : "enable";
      const result = await postJson("/api/auth/mfa", { action, code });
      setCode("");
      setSetup(null);
      if (result.recoveryCodes) setRecoveryCodes(result.recoveryCodes);
      setMessage(result.message ?? "Authenticator settings updated. Sign in again to continue.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Authenticator settings could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  async function requestDeletion() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await postJson("/api/account/delete-request");
      setDeletionRequested(true);
      setMessage(result.message ?? "A confirmation link was sent to your email.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "A deletion link could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  function clearLocalHistory() {
    try {
      clearHistory(userId);
      setMessage("Local file history cleared from this browser.");
      setError("");
    } catch {
      setError("Local file history could not be cleared from this browser.");
    }
  }

  async function signOutForRefresh() {
    try {
      const response = await fetch("/api/auth/mfa/clear", { method: "POST" });
      if (!response.ok) {
        setError("Could not safely clear the authenticator challenge. Try signing out again.");
        return;
      }
      await signOut({ redirectTo: "/login" });
    } catch {
      setError("Could not safely clear the authenticator challenge. Try signing out again.");
    }
  }

  return (
    <div className="account-security-actions">
      <section className="simple-card">
        <h2>Authenticator security</h2>
        <p>{mfaEnabled ? "Authenticator verification is enabled for sign-in." : "Add a time-based code from an authenticator app at sign-in."}</p>
        {!mfaEnabled && !setup && (
          <button className="button button-secondary" type="button" onClick={beginSetup} disabled={busy}>
            {busy ? <><LoaderCircle className="spin" size={17} /> Preparing…</> : "Set up authenticator"}
          </button>
        )}
        {setup && (
          <div className="mfa-setup">
            <p>Add this key manually in your authenticator app, then verify its current code:</p>
            <code className="mfa-secret">{setup.secret}</code>
            <details>
              <summary>Show setup URI</summary>
              <code className="mfa-uri">{setup.uri}</code>
            </details>
          </div>
        )}
        {recoveryCodes.length > 0 && (
          <div className="mfa-setup" role="status">
            <strong>Save these one-time recovery codes now</strong>
            <p>Each code works once if you lose access to your authenticator. They will not be shown again.</p>
            <ul className="recovery-code-list">{recoveryCodes.map((recoveryCode) => <li key={recoveryCode}><code>{recoveryCode}</code></li>)}</ul>
          </div>
        )}
        {(setup || mfaEnabled) && (
          <form className="auth-fields mfa-settings-form" onSubmit={updateMfa}>
            <label htmlFor="settings-mfa-code">
              {mfaEnabled ? "Authenticator or recovery code" : "Verify authenticator code"}
              <input
                id="settings-mfa-code"
                type="text"
                inputMode={mfaEnabled ? "text" : "numeric"}
                autoComplete="one-time-code"
                pattern={mfaEnabled ? "(?:[0-9]{6}|[A-Za-z0-9_-]{12})" : "[0-9]{6}"}
                maxLength={mfaEnabled ? 12 : 6}
                required
                value={code}
                onChange={(event) => setCode(mfaEnabled ? event.target.value.slice(0, 12) : event.target.value.replace(/\D/g, "").slice(0, 6))}
                disabled={busy}
              />
            </label>
            <button className="button button-secondary" type="submit" disabled={busy || !(mfaEnabled ? /^(?:\d{6}|[A-Za-z0-9_-]{12})$/.test(code) : /^\d{6}$/.test(code))}>
              {busy ? <><LoaderCircle className="spin" size={17} /> Updating…</> : mfaEnabled ? "Disable authenticator" : "Enable authenticator"}
            </button>
            {setup && <button className="text-button" type="button" onClick={() => setSetup(null)}>Cancel setup</button>}
          </form>
        )}
        {message && <p className="auth-message auth-message-success" role="status">{message}</p>}
        {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
        {message.includes("Sign in again") && (
          <button className="text-button" type="button" onClick={signOutForRefresh}>Sign out now</button>
        )}
      </section>

      <section className="simple-card danger-card">
        <h2>Delete account</h2>
        <p>Request a confirmation link at your verified email. Confirming it permanently removes your account and linked sign-in data. Device-only file history is not part of your account and must be cleared separately.</p>
        <button
          className="button button-secondary"
          type="button"
          onClick={requestDeletion}
          disabled={busy || deletionRequested}
        >
          {busy ? <><LoaderCircle className="spin" size={17} /> Sending…</> : deletionRequested ? "Confirmation sent" : "Email me a deletion link"}
        </button>
        <button className="text-button" type="button" onClick={clearLocalHistory}>Clear local file history</button>
      </section>
    </div>
  );
}
