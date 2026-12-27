import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { EmailVerificationNotice } from "@/components/auth/email-verification-notice";
import { requireUser } from "@/lib/auth/guards";
import { isAdminEmail } from "@/lib/auth/config";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard", description: "Your FileForge account dashboard." };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ verification?: string }>;
}) {
  const { user } = await requireUser("/dashboard");
  const { verification } = await searchParams;
  const verified = Boolean(user.emailVerified);
  const isAdmin = verified && isAdminEmail(user.email);
  if (isAdmin) redirect("/admin");
  const verificationState = verification === "failed" || verification === "preview" || verification === "fallback" || verification === "required"
    ? verification
    : "pending";
  return (
    <main className="page-shell">
      <div className="simple-page">
        <div className="account-heading">
          <div>
            <span className="eyebrow">YOUR FILEFORGE</span>
            <h1>Welcome{user.name ? `, ${user.name}` : ""}.</h1>
          </div>
          <SignOutButton />
        </div>
        {!verified && <EmailVerificationNotice state={verificationState} />}
        <div className="simple-card account-summary">
          <h2>Account details</h2>
          <dl>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Email status</dt><dd>{user.emailVerified ? "Verified" : "Not verified"}</dd></div>
            <div><dt>Access</dt><dd>{isAdmin ? "Administrator" : "Standard account"}</dd></div>
          </dl>
          {verified && <Link className="button button-secondary dashboard-settings-link" href="/settings">Account settings</Link>}
          {isAdmin && <Link className="button button-secondary dashboard-settings-link" href="/admin">Open admin dashboard</Link>}
        </div>
        <div className="simple-card">
          <h2>File tools</h2>
          <p>Tools run in your browser. History stays on this device.</p>
          <Link className="button" href="/tools">Browse tools</Link>
          {verified && <Link className="button button-secondary dashboard-secondary-action" href="/history">View file history</Link>}
        </div>
      </div>
    </main>
  );
}
