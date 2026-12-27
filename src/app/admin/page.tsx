import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", description: "FileForge administration." };

export default async function AdminPage() {
  const { user } = await requireAdmin();
  return (
    <main className="page-shell">
      <div className="simple-page">
        <span className="eyebrow">RESTRICTED AREA</span>
        <h1>Admin dashboard</h1>
        <div className="notice-box" role="status">
          Signed in as {user.email}. Administrator access is granted by the server-side <code>ADMIN_EMAILS</code> allowlist.
        </div>
        <div className="simple-card">
          <h2>Administration tools are not configured</h2>
          <p>This account is authorized, but user-management and audit-log controls have not been implemented.</p>
          <Link className="button button-secondary" href="/dashboard">Back to your dashboard</Link>
        </div>
      </div>
    </main>
  );
}
