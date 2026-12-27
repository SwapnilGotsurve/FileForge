import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy", description: "How FileForge handles your privacy and files." };

export default function PrivacyPage() {
  return (
    <main className="page-shell">
      <article className="simple-page">
        <span className="eyebrow">YOUR PRIVACY MATTERS</span><h1>Privacy policy</h1>
        <p className="lead">Last updated: December 25, 2026</p>
        <div className="simple-card">
          <h2>Files processed in your browser</h2>
          <p>The document tools currently available on FileForge process the files you select locally in your browser. File contents are not uploaded to FileForge servers by these tools. FileForge does not currently provide saved file history or server-side document processing.</p>
          <h2>Account information</h2>
          <p>When authentication is configured, FileForge stores your email address, optional name, bcrypt password hash, email-verification status, account role, and session version in MongoDB. Google sign-in stores the provider account identifier. Passwords are not stored in plaintext. Resend delivers verification and password-reset messages. Verification and reset tokens are stored as hashes and expire after 30 minutes.</p>
          <h2>Abuse prevention and sessions</h2>
          <p>Authentication endpoints use rate limits. Rate-limit identifiers are hashed before storage and expire automatically. Auth.js sessions use signed, HTTP-only cookies; production cookies require HTTPS. Password resets invalidate older sessions when protected routes next check the session version.</p>
          <h2>Information and cookies</h2>
          <p>This app stores your light or dark theme preference in your browser’s local storage and uses authentication cookies when you sign in. No analytics or advertising trackers are configured in this build.</p>
          <h2>Security and limitations</h2>
          <p>Local processing reduces file transfer but does not replace your own backups or security practices. Treat downloaded files as you would other documents and use a trusted, up-to-date browser.</p>
          <h2>Changes and contact</h2>
          <p>This policy may be updated as the service develops. Account deletion and file-processing history are not currently available. Contact details will be added before the service is opened to production users.</p>
        </div>
      </article>
    </main>
  );
}
