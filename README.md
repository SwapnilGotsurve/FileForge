# FileForge

FileForge is a responsive Next.js document toolkit. The currently available PDF and JPG tools process files locally in the browser; files are not uploaded to a processing server.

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
- **Compress PDF** rewrites PDF structure without rasterizing pages or lowering image quality. It keeps the original when rewriting would make the file larger; PDFs with large embedded images may not shrink.
- **JPG to PDF** converts selected JPEG images into one PDF.
- **PDF to JPG** renders each page and downloads the JPG images as a ZIP archive.

Files are limited to 50 MB each, with a maximum of 20 files per selection. Processing happens in the user's browser and may use substantial memory for large documents.

## Authentication setup

The app uses Auth.js credentials and Google sign-in, MongoDB Atlas, bcrypt password hashes, Resend for email verification and password recovery, and an email allowlist for administrator access. Auth.js uses signed, HTTP-only JWT cookies; password-reset increments a per-user session version so protected pages reject older sessions.

1. Copy `.env.example` to `.env.local`. Keep `.env.local` private; it is git-ignored.
2. **MongoDB Atlas:** create a cluster and a database user with access only to the FileForge database. In Network Access, allow your development IP and the production app's outbound IPs. Do not use `0.0.0.0/0` in production. Select **Connect > Drivers**, copy the URI, replace its username/password, and set `MONGODB_URI`. Set `MONGODB_DB=fileforge` (or your chosen database).
3. **Auth.js secret:** generate one in a terminal with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"` and put the output in `AUTH_SECRET`. Do not send it in chat or commit it.
4. **Google sign-in:** in Google Cloud Console, configure the OAuth consent screen and create an OAuth Client ID for a Web application. Add `http://localhost:3000` as an authorized JavaScript origin and `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI. Add the production origin and callback URI before deployment. Put the client ID and secret in `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.
5. **Resend:** create an API key in the Resend dashboard and verify a sending domain/address. Set `RESEND_API_KEY` and `AUTH_EMAIL_FROM`, for example `FileForge <auth@your-verified-domain.com>`. Verification and reset links expire after 30 minutes.
6. Set `APP_URL` to the exact public origin (`http://localhost:3000` locally and an HTTPS URL in production). `AUTH_TRUST_HOST=true` is for local development or deployments behind a trusted proxy; only enable it in production when the proxy sets and validates the forwarded host.
7. Set `ADMIN_EMAILS` to a comma-separated list of verified administrator email addresses. Registration never accepts a role from the client. Remove an address from this list to revoke its administrator access.
8. Start the app with `npm run dev`. Registration is disabled until MongoDB, Auth.js, and Resend are configured. Google sign-in appears only when both OAuth values are set.

The app stores account email, optional name, bcrypt password hash, verified status, role, and session version in MongoDB; OAuth identities and hashed, expiring recovery tokens are stored separately. Rate-limit identifiers are hashed and expire automatically. Credentials are never stored in browser local storage. MongoDB indexes are created on first use; a database with duplicate user emails must be cleaned up before the unique email index can be created.

The dashboard, profile, history, and admin routes now require a valid session; the admin route additionally checks the server-side email allowlist. File-processing history, account deletion, MFA, and full administration controls are not implemented. Document processing still runs locally in the browser.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
