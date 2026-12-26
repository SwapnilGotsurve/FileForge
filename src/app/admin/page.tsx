import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/guards";
import { getMongoDb } from "@/lib/mongodb";
import { isAdminEmail } from "@/lib/auth/config";
import type { UserDocument } from "@/lib/auth/users";
import { UserManagement, type AdminAuditRow, type AdminUserRow } from "@/components/admin/user-management";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", description: "FileForge administration." };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { user } = await requireAdmin();
  const requestedPage = Number((await searchParams).page ?? 1);
  const pageSize = 50;
  const db = await getMongoDb();
  const total = await db.collection<UserDocument>("users").countDocuments();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, pageCount)
    : 1;
  const users = await db.collection<UserDocument>("users")
    .find({})
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();
  const audit = page === 1
    ? await db.collection("admin_audit_logs")
      .find({ result: "succeeded" })
      .sort({ createdAt: -1 })
      .limit(25)
      .toArray()
    : [];
  const rows: AdminUserRow[] = users.map((account) => ({
    id: account._id.toHexString(),
    email: account.email,
    name: account.name,
    role: isAdminEmail(account.email) ? "admin" : "user",
    emailVerified: Boolean(account.emailVerified),
    isDisabled: account.isDisabled === true,
    createdAt: account.createdAt.toISOString(),
  }));
  const auditRows: AdminAuditRow[] = audit.map((entry) => ({
    id: entry._id.toString(),
    actorEmail: String(entry.actorEmail ?? ""),
    targetEmail: String(entry.targetEmail ?? ""),
    action: String(entry.action ?? ""),
    createdAt: entry.createdAt instanceof Date ? entry.createdAt.toISOString() : "",
  }));

  return (
    <main className="page-shell">
      <div className="simple-page">
        <span className="eyebrow">RESTRICTED AREA</span>
        <h1>Admin dashboard</h1>
        <div className="notice-box" role="status">
          Signed in as {user.email}. Administrator access and role protection are controlled by the server-side <code>ADMIN_EMAILS</code> allowlist.
        </div>
        <p className="admin-intro">Suspend or reactivate standard accounts. Suspending an account immediately revokes its active sessions. Administrator access cannot be changed here.</p>
        <UserManagement
          users={rows}
          audit={auditRows}
          page={page}
          total={total}
          pageSize={pageSize}
          currentUserId={user._id.toHexString()}
        />
      </div>
    </main>
  );
}
