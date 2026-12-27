import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy", description: "How FileForge handles your privacy and files." };

export default function PrivacyPage() {
  return (
    <main className="page-shell">
      <article className="simple-page">
        <span className="eyebrow">YOUR PRIVACY MATTERS</span><h1>Privacy policy</h1>
        <p className="lead">Last updated: December 27, 2026</p>
        <div className="simple-card">
          <h2>Files processed in your browser</h2>
          <p>Most PDF and image tools process files locally in your browser; their file contents are not uploaded. Signed-in users can optionally retain up to 50 operation records (tool, file names and sizes, and output name and size) in this browser’s local storage. File contents and output bytes are not included in that history. The optional AI File Assistant is different: after you check the consent box and submit, your selected file and prompt are sent to Google Gemini to generate a response. FileForge does not store the AI file, prompt, or response, and requests use Gemini’s stateless mode. Google handles submitted content under its own privacy and retention terms. AI inputs and results are not saved in local processing history.</p>
          <h2>Account information</h2>
          <p>When authentication is configured, FileForge stores your email address, optional name, bcrypt password hash, email-verification status, account role, session version, account status, encrypted authenticator secret, and hashed one-time recovery codes (if enabled) in MongoDB. New password accounts may sign in before email verification, but account settings, history, and administrator access remain restricted until verification. Google sign-in stores the provider account identifier. Passwords are not stored in plaintext. Resend delivers verification, password-reset, and account-deletion messages. Verification, reset, and deletion tokens are stored as hashes and expire after 30 minutes.</p>
          <h2>Abuse prevention and sessions</h2>
          <p>Authentication endpoints use rate limits. Rate-limit identifiers are hashed before storage and expire automatically. Auth.js sessions use signed, HTTP-only cookies; production cookies require HTTPS. Password resets, account deletion, authenticator changes, and account suspensions invalidate older sessions when protected routes next check the session version. Authenticator MFA uses time-based one-time codes and encrypts its shared secret at rest.</p>
          <h2>Information and cookies</h2>
          <p>This app stores your light or dark theme preference in your browser’s local storage and uses authentication cookies when you sign in. FileForge records first-party aggregate counts of completed tools and successful AI requests by service and UTC day for up to 365 days. These daily totals do not include account identity, IP address, filenames, file sizes, prompts, or file contents. No third-party advertising trackers are configured in this build.</p>
          <h2>Security and limitations</h2>
          <p>Local processing reduces file transfer but does not replace your own backups or security practices. Treat downloaded files as you would other documents and use a trusted, up-to-date browser.</p>
          <h2>Changes and contact</h2>
          <p>Account deletion requires a time-limited email confirmation and removes the account and linked authentication records. It does not erase operation history stored separately in a browser; clear that history from the FileForge history page or settings. Contact form submissions, including the sender’s name, email, topic, and message, are stored in a restricted FileForge support inbox so administrators can respond. Email notifications are sent when delivery is configured; local development notifications are shown in the development server terminal. Administrators can resolve or delete submissions, and administrative actions are recorded in the audit log. Do not include passwords or private documents in a contact message.</p>
        </div>
      </article>
    </main>
  );
}
