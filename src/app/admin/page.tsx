import type { Metadata } from "next";
import type { Filter, ObjectId } from "mongodb";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { ServiceUsageAnalytics, type ServiceUsagePoint } from "@/components/admin/service-usage-analytics";
import { SystemHealth } from "@/components/admin/system-health";
import { requireAdmin } from "@/lib/auth/guards";
import { getMongoDb } from "@/lib/mongodb";
import { isAdminEmail } from "@/lib/auth/config";
import { getTool } from "@/lib/tools";
import type { UserDocument } from "@/lib/auth/users";
import type { ContactMessageDocument } from "@/lib/contact/messages";
import type { ServiceUsageDocument } from "@/lib/analytics/service-usage";
import {
  UserManagement,
  type AdminAuditRow,
  type AdminDashboardStats,
  type AdminSignupDay,
  type AdminUserRow,
  type AdminUserStatusFilter,
} from "@/components/admin/user-management";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", description: "FileForge administration." };

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  const { user } = await requireAdmin();
  const params = await searchParams;
  const requestedPage = Number(params.page ?? 1);
  const query = (params.q ?? "").trim().slice(0, 100);
  const status = isUserStatusFilter(params.status) ? params.status : "all";
  const pageSize = 50;
  const db = await getMongoDb();
  const usersCollection = db.collection<UserDocument>("users");
  const contactMessagesCollection = db.collection<ContactMessageDocument>("contact_messages");
  const filter = buildUserFilter(query, status);
  const today = new Date();
  const chartStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  chartStart.setUTCDate(chartStart.getUTCDate() - 29);
  const usageStart = chartStart.toISOString().slice(0, 10);
  const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
  const adminEmails = [...new Set((process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().normalize("NFKC").toLowerCase())
    .filter(Boolean))];

  const [
    totalUsers,
    verifiedUsers,
    suspendedUsers,
    adminUsers,
    newUsersSevenDays,
    newUsersThirtyDays,
    googleLinkedUsers,
    passwordUsers,
    mfaUsers,
    filteredTotal,
    trendBuckets,
    contactMessageCount,
    newContactMessageCount,
    recentContactMessages,
    serviceUsageBuckets,
  ] = await Promise.all([
    usersCollection.countDocuments(),
    usersCollection.countDocuments({ emailVerified: { $ne: null } }),
    usersCollection.countDocuments({ isDisabled: true }),
    adminEmails.length ? usersCollection.countDocuments({ email: { $in: adminEmails } }) : Promise.resolve(0),
    usersCollection.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
    usersCollection.countDocuments({ createdAt: { $gte: chartStart } }),
    db.collection("accounts").countDocuments({ provider: "google" }),
    usersCollection.countDocuments({ passwordHash: { $type: "string" } }),
    usersCollection.countDocuments({ mfaEnabled: true }),
    usersCollection.countDocuments(filter),
    usersCollection.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: chartStart } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "UTC" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]).toArray(),
    contactMessagesCollection.countDocuments(),
    contactMessagesCollection.countDocuments({ status: "new" }),
    contactMessagesCollection.find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .toArray(),
    db.collection<ServiceUsageDocument>("service_usage")
      .aggregate<{ _id: string; operations: number }>([
        { $match: { date: { $gte: usageStart } } },
        { $group: { _id: "$service", operations: { $sum: "$count" } } },
        { $sort: { operations: -1, _id: 1 } },
      ])
      .toArray(),
  ]);

  const pageCount = Math.max(1, Math.ceil(filteredTotal / pageSize));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, pageCount)
    : 1;
  const users = await usersCollection
    .find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();
  const googleAccounts = users.length
    ? await db.collection<{ userId: ObjectId; provider: string }>("accounts")
      .find({ provider: "google", userId: { $in: users.map((account) => account._id) } })
      .project<{ userId: ObjectId }>({ userId: 1 })
      .toArray()
    : [];
  const googleAccountIds = new Set(googleAccounts.map((account) => account.userId.toHexString()));
  const audit = await db.collection("admin_audit_logs")
    .find({ result: { $in: ["succeeded", "failed"] } })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();
  const trendCounts = new Map(trendBuckets.map((bucket) => [bucket._id, bucket.count]));
  const signupTrend: AdminSignupDay[] = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(chartStart);
    date.setUTCDate(chartStart.getUTCDate() + index);
    const dateKey = date.toISOString().slice(0, 10);
    return {
      date: dateKey,
      label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(date),
      count: trendCounts.get(dateKey) ?? 0,
    };
  });
  const stats: AdminDashboardStats = {
    totalUsers,
    verifiedUsers,
    suspendedUsers,
    activeUsers: totalUsers - suspendedUsers,
    adminUsers,
    newUsersSevenDays,
    newUsersThirtyDays,
    googleLinkedUsers,
    passwordUsers,
    mfaUsers,
  };
  const rows: AdminUserRow[] = users.map((account) => ({
    id: account._id.toHexString(),
    email: account.email,
    name: account.name,
    role: isAdminEmail(account.email) ? "admin" : "user",
    emailVerified: Boolean(account.emailVerified),
    isDisabled: account.isDisabled === true,
    signInMethod: googleAccountIds.has(account._id.toHexString())
      ? account.passwordHash ? "Google + password" : "Google"
      : account.passwordHash ? "Email and password" : "Unknown",
    mfaEnabled: account.mfaEnabled === true,
    createdAt: account.createdAt.toISOString(),
  }));
  const auditRows: AdminAuditRow[] = audit.map((entry) => ({
    id: entry._id.toString(),
    actorEmail: String(entry.actorEmail ?? ""),
    targetEmail: String(entry.targetEmail ?? ""),
    action: String(entry.action ?? ""),
    result: String(entry.result ?? "unknown"),
    createdAt: entry.createdAt instanceof Date ? entry.createdAt.toISOString() : "",
  }));
  const serviceUsage: ServiceUsagePoint[] = serviceUsageBuckets.map((bucket) => ({
    service: bucket._id,
    label: bucket._id === "ai-assistant" ? "AI Assistant" : getTool(bucket._id)?.name ?? bucket._id,
    operations: bucket.operations,
  }));

  return (
    <main className="page-shell">
      <div className="simple-page">
        <span className="eyebrow">RESTRICTED AREA</span>
        <div className="admin-title-row">
          <h1>Admin dashboard</h1>
          <SignOutButton />
        </div>
        <div className="admin-welcome notice-box" role="status">
          Signed in as {user.email}. Administrator access and role protection are controlled by the server-side <code>ADMIN_EMAILS</code> allowlist.
        </div>
        <SystemHealth />
        <section className="simple-card admin-inbox-preview" aria-labelledby="admin-inbox-title">
          <div className="admin-panel-heading">
            <div>
              <span className="eyebrow">SUPPORT</span>
              <h2 id="admin-inbox-title">Contact inbox <span className="admin-count">{newContactMessageCount} new</span></h2>
              <p>{contactMessageCount.toLocaleString()} total contact messages</p>
            </div>
            <Link className="button button-small" href="/admin/contact">Open inbox</Link>
          </div>
          {recentContactMessages.length === 0 ? (
            <p className="admin-empty-state">No contact messages received yet.</p>
          ) : (
            <ul className="admin-inbox-preview-list">
              {recentContactMessages.map((message) => (
                <li key={message._id.toHexString()}>
                  <Link href="/admin/contact">
                    <strong>{message.topic}</strong>
                    <span>{message.name || message.email} · {message.email}</span>
                  </Link>
                  <time dateTime={message.createdAt.toISOString()}>{message.createdAt.toISOString().slice(0, 16).replace("T", " ")}</time>
                </li>
              ))}
            </ul>
          )}
        </section>
        <ServiceUsageAnalytics services={serviceUsage} />
        <UserManagement
          key={`${page}:${query}:${status}`}
          users={rows}
          audit={auditRows}
          page={page}
          total={filteredTotal}
          totalUsers={totalUsers}
          pageSize={pageSize}
          currentUserId={user._id.toHexString()}
          query={query}
          status={status}
          stats={stats}
          signupTrend={signupTrend}
        />
      </div>
    </main>
  );
}

function isUserStatusFilter(value?: string): value is AdminUserStatusFilter {
  return value === "all" || value === "active" || value === "suspended" || value === "unverified";
}

function buildUserFilter(query: string, status: AdminUserStatusFilter): Filter<UserDocument> {
  const filters: Filter<UserDocument>[] = [];
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filters.push({
      $or: [
        { email: { $regex: escaped, $options: "i" } },
        { name: { $regex: escaped, $options: "i" } },
      ],
    });
  }
  if (status === "active") filters.push({ isDisabled: { $ne: true } });
  if (status === "suspended") filters.push({ isDisabled: true });
  if (status === "unverified") filters.push({ emailVerified: null });
  return filters.length ? { $and: filters } : {};
}
