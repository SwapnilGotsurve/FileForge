import type { Metadata } from "next";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { requireUser } from "@/lib/auth/guards";
import { isAdminEmail } from "@/lib/auth/config";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard", description: "Your FileForge account dashboard." };

export default async function DashboardPage() {
  const { user } = await requireUser("/dashboard");
  if (isAdminEmail(user.email)) redirect("/admin");
  return (
    <main className="page-shell">
      <div className="simple-page">
        <div className="account-heading">
          <div>
            <span className="eyebrow">YOUR FILEFORGE</span>
            <h1>Welcome{user.name ? `, ${user.name}` : ""}.</h1>
            <p className="lead">Your account is ready. Your documents still stay on your device.</p>
          </div>
          <SignOutButton />
        </div>
        <div className="simple-card account-summary">
          <h2>Account details</h2>
          <dl>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Email status</dt><dd>{user.emailVerified ? "Verified" : "Not verified"}</dd></div>
            <div><dt>Access</dt><dd>{user.role === "admin" ? "Administrator" : "Standard account"}</dd></div>
          </dl>
          <Link className="button button-secondary dashboard-settings-link" href="/settings">Account settings</Link>
          {user.role === "admin" && <Link className="button button-secondary dashboard-settings-link" href="/admin">Open admin dashboard</Link>}
        </div>
        <div className="simple-card">
          <h2>Ready to work on a file?</h2>
          <p>Available processing tools run locally in your browser. Your account history keeps operation details on this device only.</p>
          <Link className="button" href="/tools">Browse tools</Link>
          <Link className="button button-secondary dashboard-secondary-action" href="/history">View file history</Link>
        </div>
      </div>
    </main>
  );
}
