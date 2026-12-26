import type { Metadata } from "next";
import Link from "next/link";
import { AccountSecuritySettings } from "@/components/auth/account-security-settings";
import { requireUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile and settings", description: "Your FileForge profile and settings." };

export default async function SettingsPage() {
  const { user } = await requireUser("/settings");
  return (
    <main className="page-shell">
      <div className="simple-page">
        <span className="eyebrow">PREFERENCES</span>
        <h1>Profile &amp; settings</h1>
        <div className="simple-card account-summary">
          <h2>Profile</h2>
          <dl>
            <div><dt>Name</dt><dd>{user.name || "Not set"}</dd></div>
            <div><dt>Email</dt><dd>{user.email}</dd></div>
            <div><dt>Email verified</dt><dd>{user.emailVerified ? "Yes" : "No"}</dd></div>
          </dl>
        </div>
        <div className="simple-card">
          <h2>Password</h2>
          <p>To change a password, request a secure reset link sent to your verified email address.</p>
          <Link className="button button-secondary" href="/forgot-password">Reset password</Link>
        </div>
        <div className="simple-card">
          <h2>Processing history</h2>
          <p>Review or clear operation details stored on this device.</p>
          <Link className="button button-secondary" href="/history">View file history</Link>
        </div>
        <AccountSecuritySettings mfaEnabled={user.mfaEnabled === true} userId={user._id.toHexString()} />
      </div>
    </main>
  );
}
