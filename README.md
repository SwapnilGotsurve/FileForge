# FileForge

FileForge is a responsive Next.js document toolkit. Its PDF and JPG tools process files locally in the browser. The AI File Assistant can send a file and prompt to Google Gemini after the user explicitly agrees.


Live Link : https://file-forge-sand-zeta.vercel.app/

## Requirements

- Node.js 20.19 or newer
- npm

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Available processing tools

- **Merge PDF** combines two or more PDFs in the order selected.
- **Split PDF** extracts one page or a continuous page range.
- **Compress PDF** lets you set a target size with a range control or a direct size entry. It tries lossless optimization first; if that cannot meet the target, it attempts a high-quality image-based version. Image-based compression rasterizes pages, so selectable text, links, and forms are not preserved. If the target would require more quality loss than the high-quality pass allows, the best-quality non-rasterized version is kept and the result says the target was not reached.
- **JPG to PDF** converts selected JPEG images into one PDF.
- **PDF to JPG** renders each page and downloads the JPG images as a ZIP archive.
- **Compress Image** targets a chosen file size for JPG, PNG, and WebP images, automatically balancing output quality where the format allows.
- **Resize Image** resizes an image to exact dimensions and can preserve its aspect ratio.
- **Convert Image** converts between JPG, PNG, and WebP.
- **Protect PDF** adds AES-256 password encryption while preserving the PDF content. Passwords are entered and processed in your browser.
- **Unlock PDF** removes encryption when you provide a password you already know. It does not crack or bypass passwords; AES-128-encrypted files are not currently supported.

Files are limited to 50 MB each, with a maximum of 20 files per selection. Image tools process files locally in the user's browser; image files are never uploaded. Image outputs are limited to 12,000 px per side and 40 megapixels. Processing may use substantial memory for large documents.

## Authentication and AI setup

The app uses Auth.js credentials and Google sign-in, MongoDB Atlas, bcrypt password hashes, Resend for email verification and password recovery, and an email allowlist for administrator access. New password accounts can sign in immediately with limited access; email verification is required for account settings, history, and administrator access. Auth.js uses signed, HTTP-only JWT cookies; password-reset increments a per-user session version so protected pages reject older sessions.

1. Copy `.env.example` to `.env.local` and fill in the required values. Keep `.env.local` private; it is git-ignored.
2. **MongoDB Atlas:** create a cluster and a database user with access only to the FileForge database. In Network Access, allow your development IP and the production app's outbound IPs. Do not use `0.0.0.0/0` in production. Select **Connect > Drivers**, copy the URI, replace its username/password, and set `MONGODB_URI`. Set `MONGODB_DB=fileforge` (or your chosen database).
3. **Auth.js secret:** generate one in a terminal with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"` and put the output in `AUTH_SECRET`. Do not send it in chat or commit it.
4. Set `APP_URL` to the exact canonical public origin (`http://localhost:3000` locally and the HTTPS production domain in Vercel). Origin checks also recognize Vercel's exact system-provided deployment URLs; they never trust an arbitrary request host. `AUTH_TRUST_HOST=true` is for local development or deployments behind a trusted proxy; only enable it in production when the proxy sets and validates the forwarded host.
5. **Local email:** `AUTH_EMAIL_DELIVERY=console` prints verification, reset, and account-deletion links in the local Next.js server terminal. With `AUTH_EMAIL_DELIVERY=resend`, configure `RESEND_API_KEY`, `AUTH_EMAIL_FROM` with a verified sender, and `APP_URL`. If Resend fails in development, verification links fall back to the server terminal; production requires a verified Resend sender.
6. **Production email:** create a Resend API key and verify a sender domain/address. Set `RESEND_API_KEY` and `AUTH_EMAIL_FROM`, for example `FileForge <auth@your-verified-domain.com>`. Verification and reset links expire after 30 minutes.
7. **Optional Google sign-in and sign-up:** in Google Cloud Console, configure the OAuth consent screen and create an OAuth Client ID for a Web application. Add `http://localhost:3000` as an authorized JavaScript origin and `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI. Add the production origin and callback URI before deployment. Put the client ID and secret in `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`. The Google button appears on both sign-in and account-creation pages when configured; new users must have a Google-verified email.
8. Set `ADMIN_EMAILS` to a comma-separated list of verified administrator email addresses. Registration never accepts a role from the client. Remove an address from this list to revoke its administrator access.
9. **Contact form:** submissions are stored in MongoDB and appear in the allowlisted admin dashboard under **Contact inbox**. Set `CONTACT_EMAIL` and configure the Resend sender/API key to receive email notifications; inbox storage does not depend on email delivery. In development, the local email preview prints notifications to the server terminal.
10. Start the app with `npm run dev`. Credentials sign-in requires MongoDB and `AUTH_SECRET`; registration additionally requires local email preview or configured Resend delivery. New password accounts are signed in immediately with limited access while email verification is pending. Google sign-in appears only when both OAuth values are set.
11. **AI File Assistant:** create a Gemini API key in Google AI Studio and set `GEMINI_API_KEY=your-key` in the root `.env` or `.env.local` file. Never prefix it with `NEXT_PUBLIC_`; restart the server after adding it. The assistant tries Gemini 4 Neon first and retries once with Gemini 4 Hydrogen if Neon is rate-limited; Google charges for usage, and Gemini 4 Neon may require a paid API plan. It supports PDF, DOCX, TXT, MD, CSV, JSON, PNG, and JPG files up to 10 MB. Submitted files and prompts are sent to Google Gemini only after the user checks the consent box; FileForge does not save the input or AI result, and requests use Gemini's stateless mode. MongoDB enforces the five-request-per-10-minute IP rate limit in production; local development falls back to a process-local limit if MongoDB is unavailable. Persistent provider rate limits can indicate that the project's Gemini API quotas or billing need attention. The result can be copied or downloaded as a PDF.

The app stores account email, optional name, bcrypt password hash, verified status, role, and session version in MongoDB; OAuth identities and hashed, expiring recovery tokens are stored separately. Rate-limit identifiers are hashed and expire automatically. Credentials are never stored in browser local storage. MongoDB indexes are created on first use; a database with duplicate user emails must be cleaned up before the unique email index can be created.

The dashboard allows a signed-in, unverified password account to request a fresh verification email; settings, history, and account APIs require a verified email. Admin routes additionally check the server-side email allowlist and verified status. Allowlisted administrators are routed to the separate admin dashboard after verification. Signed-in processing history stores only operation metadata in browser local storage (up to 50 entries per account on that device); file contents and output files are never saved there or uploaded. First-party service analytics store daily aggregate counts for completed file tools and successful AI requests, without account identity or file metadata; MongoDB expires these totals after 365 days. The admin dashboard also checks MongoDB connectivity and reports configuration for optional integrations without sending test emails or making AI requests. Account deletion is confirmed by a one-time email link and removes the account and linked authentication records. TOTP authenticator MFA is available for password and Google sign-ins; users enter their code in a dedicated challenge after password sign-in, and eight one-time recovery codes are shown at setup. Keep `AUTH_SECRET` stable because it encrypts stored MFA secrets. MFA changes require signing in again. Admins can list accounts, suspend or reactivate standard accounts, and manage contact inbox submissions; suspensions revoke existing sessions. Admin roles remain controlled exclusively by `ADMIN_EMAILS`. Document processing continues to run locally in the browser.

For local login testing, `npm run db:seed:auth` creates or resets one verified synthetic account in the separate `fileforge_dev` database. It refuses to run in production, loads `.env.local` or `.env`, and prints a randomly generated test password after a successful seed. The server logs MongoDB connection success or the error type when the app first accesses the database.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
