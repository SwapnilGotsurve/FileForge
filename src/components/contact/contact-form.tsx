"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, LoaderCircle, Send } from "lucide-react";
import { contactTopics } from "@/lib/contact/constants";

function isContactTopic(value: string): value is (typeof contactTopics)[number] {
  return contactTopics.some((topic) => topic === value);
}

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<(typeof contactTopics)[number]>("General question");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [preview, setPreview] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || undefined, email, topic, message }),
      });
      const result = (await response.json()) as { message?: string; error?: string; preview?: boolean };
      if (!response.ok) {
        setError(result.error ?? "We couldn't send your message. Please try again.");
        return;
      }
      setPreview(result.preview === true);
      setSuccessMessage(result.message ?? "Your message was received.");
      setSent(true);
    } catch {
      setError("We couldn't reach the contact service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <section className="simple-card contact-form-panel contact-success" role="status">
        <span className="contact-success-icon"><CheckCircle2 size={24} /></span>
        <h2>{preview ? "Preview captured" : "Message sent"}</h2>
        <p>{successMessage}</p>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => {
            setSent(false);
            setName("");
            setEmail("");
            setTopic("General question");
            setMessage("");
            setPreview(false);
            setSuccessMessage("");
          }}
        >Send another message</button>
      </section>
    );
  }

  return (
    <section className="simple-card contact-form-panel" aria-labelledby="contact-form-title">
      <div className="contact-form-heading">
        <span className="eyebrow">SEND A MESSAGE</span>
        <h2 id="contact-form-title">We’re listening</h2>
        <p>Share a question, report a problem, or send feedback.</p>
      </div>
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      <form className="contact-form" onSubmit={submit}>
        <div className="contact-form-row">
          <label htmlFor="contact-name">Name <span>Optional</span>
            <input
              id="contact-name"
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
          <label htmlFor="contact-email">Email address
            <input
              id="contact-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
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
        </div>
        <label htmlFor="contact-topic">What can we help with?
          <select
            id="contact-topic"
            name="topic"
            value={topic}
            onChange={(event) => {
              if (isContactTopic(event.target.value)) setTopic(event.target.value);
              setError("");
            }}
            disabled={busy}
          >
            {contactTopics.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
        <label htmlFor="contact-message">Message
          <textarea
            id="contact-message"
            name="message"
            minLength={10}
            maxLength={5000}
            rows={6}
            required
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              setError("");
            }}
            disabled={busy}
          />
          <small>{message.length}/5,000 characters</small>
        </label>
        <p className="contact-form-privacy">Please don’t include passwords or private documents in your message.</p>
        <button className="button contact-submit" type="submit" disabled={busy}>
          {busy ? <><LoaderCircle className="spin" size={17} /> Sending…</> : <><Send size={16} /> Send message</>}
        </button>
      </form>
    </section>
  );
}
