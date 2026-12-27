"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CheckCircle2, Circle, Eye, EyeOff, LoaderCircle, MailCheck } from "lucide-react";
import { GoogleSignInButton } from "./google-sign-in-button";

export function RegisterForm({ enabled, googleEnabled }: { enabled: boolean; googleEnabled: boolean }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [registered, setRegistered] = useState(false);

  const passwordRequirements = [
    { label: "At least 12 characters", met: password.length >= 12 },
    { label: "A lowercase letter", met: /[a-z]/.test(password) },
    { label: "An uppercase letter", met: /[A-Z]/.test(password) },
    { label: "A number", met: /\d/.test(password) },
  ];
  const passwordValid = passwordRequirements.every((requirement) => requirement.met);
  const passwordsMatch = confirmation.length > 0 && password === confirmation;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabled) {
      setError("Account creation isn’t available yet. Complete the setup shown above, then try again.");
      return;
    }
    if (!passwordValid) {
      setError("Choose a password that meets all the requirements.");
      return;
    }
    if (!passwordsMatch) {
      setError("Your passwords don’t match.");
      return;
    }
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || undefined, email, password }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error ?? "We couldn't create your account. Please try again.");
        return;
      }
      setMessage(result.message ?? "Check your email for a verification link.");
      setPassword("");
      setConfirmation("");
      setRegistered(true);
    } catch {
      setError("Sign-up is temporarily unavailable. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function startAnotherRegistration() {
    setRegistered(false);
    setMessage("");
    setError("");
    setName("");
    setEmail("");
    setPassword("");
    setConfirmation("");
    setShowPassword(false);
    setShowConfirmation(false);
  }

  return (
    <div className="auth-form-wrap">
      {registered ? (
        <div className="auth-completion" role="status">
          <span className="auth-completion-icon"><MailCheck size={25} /></span>
          <h2>Check your inbox</h2>
          <p>{message}</p>
          <div className="auth-completion-note">Verification links expire after 30 minutes. Check your spam folder if you don’t see the email.</div>
          <Link className="button auth-submit" href="/login">Continue to sign in</Link>
          <button className="text-button auth-retry" type="button" onClick={startAnotherRegistration}>Use a different email</button>
        </div>
      ) : (
        <>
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
                onChange={(event) => {
                  setName(event.target.value);
                  setError("");
                }}
                disabled={busy}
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
                suppressHydrationWarning
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
                disabled={busy}
              />
            </label>
            <label htmlFor="register-password">
              Password
              <span className="password-field-wrap">
                <input
                  id="register-password"
                  className="password-field-input"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={128}
                  required
                  value={password}
                  aria-describedby="register-password-requirements"
                  aria-invalid={password.length > 0 && !passwordValid}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError("");
                  }}
                  disabled={busy}
                />
                <button
                  className="password-visibility-button"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  disabled={busy}
                >{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
              <ul className="auth-password-requirements" id="register-password-requirements">
                {passwordRequirements.map((requirement) => {
                  const RequirementIcon = requirement.met ? CheckCircle2 : Circle;
                  return (
                    <li className={requirement.met ? "requirement-met" : ""} key={requirement.label}>
                      <RequirementIcon size={13} aria-hidden="true" /> {requirement.label}
                    </li>
                  );
                })}
              </ul>
            </label>
            <label htmlFor="register-confirmation">
              Confirm password
              <span className="password-field-wrap">
                <input
                  id="register-confirmation"
                  className="password-field-input"
                  name="confirmation"
                  type={showConfirmation ? "text" : "password"}
                  autoComplete="new-password"
                  maxLength={128}
                  required
                  value={confirmation}
                  aria-invalid={confirmation.length > 0 && !passwordsMatch}
                  aria-describedby={confirmation.length > 0 && !passwordsMatch ? "register-confirmation-error" : undefined}
                  onChange={(event) => {
                    setConfirmation(event.target.value);
                    setError("");
                  }}
                  disabled={busy}
                />
                <button
                  className="password-visibility-button"
                  type="button"
                  onClick={() => setShowConfirmation(!showConfirmation)}
                  aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"}
                  aria-pressed={showConfirmation}
                  disabled={busy}
                >{showConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
              {confirmation.length > 0 && !passwordsMatch && (
                <small className="auth-field-error" id="register-confirmation-error">Passwords do not match.</small>
              )}
            </label>
            <button className="button auth-submit" type="submit" disabled={busy}>
              {busy ? <><LoaderCircle className="spin" size={17} /> Creating account…</> : "Create account"}
            </button>
          </form>
          {googleEnabled && (
            <>
              <div className="auth-divider"><span>or</span></div>
              <GoogleSignInButton returnTo="/dashboard" disabled={busy} />
            </>
          )}
          <p className="auth-consent">By continuing, you agree to our <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.</p>
          <p className="auth-bottom">Already have an account? <Link href="/login">Sign in</Link></p>
        </>
      )}
    </div>
  );
}
