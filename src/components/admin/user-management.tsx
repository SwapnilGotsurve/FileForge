"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BadgeCheck,
  Globe2,
  KeyRound,
  LoaderCircle,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react";

export type AdminUserStatusFilter = "all" | "active" | "suspended" | "unverified";

export type AdminUserRow = {
  id: string;
  email: string;
  name: string | null;
  role: "user" | "admin";
  emailVerified: boolean;
  isDisabled: boolean;
  signInMethod: string;
  mfaEnabled: boolean;
  createdAt: string;
};

export type AdminAuditRow = {
  id: string;
  actorEmail: string;
  targetEmail: string;
  action: string;
  result: string;
  createdAt: string;
};

export type AdminSignupDay = {
  date: string;
  label: string;
  count: number;
};

export type AdminDashboardStats = {
  totalUsers: number;
  verifiedUsers: number;
  suspendedUsers: number;
  activeUsers: number;
  adminUsers: number;
  newUsersSevenDays: number;
  newUsersThirtyDays: number;
  googleLinkedUsers: number;
  passwordUsers: number;
  mfaUsers: number;
};

function pageHref(page: number, query: string, status: AdminUserStatusFilter) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (query) params.set("q", query);
  if (status !== "all") params.set("status", status);
  const search = params.toString();
  return search ? `/admin?${search}` : "/admin";
}

function auditDescription(action: string) {
  switch (action) {
    case "suspend-user": return "suspended";
    case "reactivate-user": return "reactivated";
    case "resolve-contact-message": return "resolved a contact message from";
    case "reopen-contact-message": return "reopened a contact message from";
    case "delete-contact-message": return "deleted a contact message from";
    default: return "updated an account related to";
  }
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  detail: string;
  icon: typeof Users;
  tone: "teal" | "green" | "amber" | "blue";
}) {
  return (
    <article className={`admin-metric-card admin-metric-${tone}`}>
      <span className="admin-metric-icon"><Icon size={18} aria-hidden="true" /></span>
      <span className="admin-metric-label">{label}</span>
      <strong>{value.toLocaleString()}</strong>
      <small>{detail}</small>
    </article>
  );
}

export function UserManagement({
  users,
  audit,
  page,
  total,
  totalUsers,
  pageSize,
  currentUserId,
  query,
  status,
  stats,
  signupTrend,
}: {
  users: AdminUserRow[];
  audit: AdminAuditRow[];
  page: number;
  total: number;
  totalUsers: number;
  pageSize: number;
  currentUserId: string;
  query: string;
  status: AdminUserStatusFilter;
  stats: AdminDashboardStats;
  signupTrend: AdminSignupDay[];
}) {
  const router = useRouter();
  const [rows, setRows] = useState(users);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const firstResult = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastResult = Math.min(page * pageSize, total);
  const maximumSignups = Math.max(1, ...signupTrend.map((day) => day.count));

  async function toggle(user: AdminUserRow) {
    const action = user.isDisabled ? "reactivate" : "suspend";
    if (!window.confirm(`${action === "suspend" ? "Suspend" : "Reactivate"} ${user.email}?`)) return;
    setBusyId(user.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, isDisabled: !user.isDisabled }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error ?? "The account status could not be changed.");
        return;
      }
      setRows((current) => current.map((row) =>
        row.id === user.id ? { ...row, isDisabled: !user.isDisabled } : row,
      ));
      setMessage(result.message ?? "Account status updated.");
      router.refresh();
    } catch {
      setError("The account status could not be changed. Please try again.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <>
      <section className="admin-metrics-grid" aria-label="Account overview">
        <MetricCard label="Total accounts" value={stats.totalUsers} detail={`${stats.adminUsers} administrator${stats.adminUsers === 1 ? "" : "s"}`} icon={Users} tone="teal" />
        <MetricCard label="Verified" value={stats.verifiedUsers} detail={`${stats.totalUsers ? Math.round(stats.verifiedUsers / stats.totalUsers * 100) : 0}% of accounts`} icon={BadgeCheck} tone="green" />
        <MetricCard label="Active" value={stats.activeUsers} detail={`${stats.suspendedUsers} suspended`} icon={ShieldCheck} tone="blue" />
        <MetricCard label="New accounts" value={stats.newUsersThirtyDays} detail={`${stats.newUsersSevenDays} in the last 7 days`} icon={UserPlus} tone="amber" />
      </section>

      <section className="admin-analytics-grid" aria-label="Account analytics">
        <article className="simple-card admin-analytics-card">
          <div className="admin-panel-heading">
            <div><span className="eyebrow">GROWTH</span><h2>Sign-up trend</h2></div>
            <span className="admin-period-label">Last 30 days</span>
          </div>
          <div className="admin-trend-chart" role="img" aria-label="Daily new account registrations over the last 30 days">
            {signupTrend.map((day, index) => (
              <div className="admin-trend-column" key={day.date} title={`${day.label}: ${day.count} new account${day.count === 1 ? "" : "s"}`}>
                <div className="admin-trend-track">
                  <span
                    className="admin-trend-bar"
                    style={{ height: `${Math.max(day.count ? 8 : 3, day.count / maximumSignups * 100)}%` }}
                  />
                </div>
                <small>{index % 5 === 0 || index === signupTrend.length - 1 ? day.label : ""}</small>
              </div>
            ))}
          </div>
          <p className="admin-chart-note"><Activity size={13} /> File processing stays in users’ browsers and is not included in server analytics.</p>
        </article>

        <article className="simple-card admin-analytics-card">
          <div className="admin-panel-heading">
            <div><span className="eyebrow">SECURITY</span><h2>Sign-in methods</h2></div>
          </div>
          <div className="admin-provider-row">
            <span><Users size={15} /> Password-enabled</span>
            <strong>{stats.passwordUsers.toLocaleString()}</strong>
          </div>
          <div className="admin-provider-row">
            <span><Globe2 size={15} /> Google-linked</span>
            <strong>{stats.googleLinkedUsers.toLocaleString()}</strong>
          </div>
          <div className="admin-provider-row">
            <span><KeyRound size={15} /> MFA enabled</span>
            <strong>{stats.mfaUsers.toLocaleString()}</strong>
          </div>
          <p className="admin-chart-note">Accounts may use more than one sign-in method.</p>
        </article>
      </section>

      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      {message && <p className="auth-message auth-message-success" role="status">{message}</p>}
      <section className="simple-card admin-table-card">
        <div className="admin-table-heading">
          <div>
            <span className="eyebrow">USER MANAGEMENT</span>
            <h2>Accounts <span className="admin-count">{totalUsers.toLocaleString()} total</span></h2>
          </div>
          <p>Showing {firstResult.toLocaleString()}–{lastResult.toLocaleString()} of {total.toLocaleString()} matching users</p>
        </div>
        <form className="admin-user-filters" action="/admin" method="get">
          <label htmlFor="admin-user-search">Search users
            <span className="admin-search-input">
              <Search size={15} aria-hidden="true" />
              <input
                id="admin-user-search"
                type="search"
                name="q"
                maxLength={100}
                defaultValue={query}
                placeholder="Name or email"
                suppressHydrationWarning
              />
            </span>
          </label>
          <label htmlFor="admin-user-status">Account status
            <select id="admin-user-status" name="status" defaultValue={status}>
              <option value="all">All users</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="unverified">Unverified</option>
            </select>
          </label>
          <button className="button button-small admin-filter-button" type="submit">Apply filters</button>
          {(query || status !== "all") && <Link className="text-button admin-clear-filter" href="/admin">Clear</Link>}
        </form>
        <p className="admin-action-note">Suspend access to revoke a user’s active sessions. Administrator access is controlled by the server-side allowlist.</p>
        {rows.length === 0 ? <p className="admin-empty-state">No accounts match these filters.</p> : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Account</th><th>Access</th><th>Sign-in</th><th>MFA</th><th>Status</th><th>Joined</th><th>Action</th></tr></thead>
              <tbody>
                {rows.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name || user.email}</strong>
                      <span>{user.email}</span>
                    </td>
                    <td>{user.role === "admin" ? "Administrator" : "Standard"}</td>
                    <td>{user.signInMethod}</td>
                    <td>{user.mfaEnabled ? "Enabled" : "—"}</td>
                    <td>
                      <span className={`status-pill ${user.isDisabled ? "status-disabled" : user.emailVerified ? "status-active" : "status-pending"}`}>
                        {user.isDisabled ? "Suspended" : user.emailVerified ? "Active" : "Unverified"}
                      </span>
                    </td>
                    <td><time dateTime={user.createdAt}>{user.createdAt.slice(0, 10)}</time></td>
                    <td>
                      {user.role === "admin" || user.id === currentUserId ? (
                        <span className="muted-small">Protected</span>
                      ) : (
                        <button
                          className="text-button"
                          type="button"
                          disabled={busyId === user.id}
                          onClick={() => toggle(user)}
                        >
                          {busyId === user.id ? <LoaderCircle className="spin" size={15} /> : user.isDisabled ? "Reactivate" : "Suspend"}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <nav className="admin-pagination" aria-label="Account pages">
          {page > 1
            ? <Link href={pageHref(page - 1, query, status)}>Previous</Link>
            : <span aria-disabled="true">Previous</span>}
          <span>Page {page} of {pageCount}</span>
          {page < pageCount
            ? <Link href={pageHref(page + 1, query, status)}>Next</Link>
            : <span aria-disabled="true">Next</span>}
        </nav>
      </section>

      <section className="simple-card admin-audit-card">
        <div className="admin-panel-heading">
          <div><span className="eyebrow">ACCOUNTABILITY</span><h2>Recent administrator activity</h2></div>
          <span className="admin-period-label">Latest 20 events</span>
        </div>
        {audit.length === 0 ? <p className="admin-empty-state">No administrator actions have been recorded yet.</p> : (
          <ul className="admin-audit-list">
            {audit.map((entry) => (
              <li key={entry.id}>
                <span>
                  <strong>{entry.actorEmail}</strong>{" "}
                  {auditDescription(entry.action)}{" "}
                  <strong>{entry.targetEmail}</strong>
                  {entry.result === "failed" && <em className="admin-audit-failed">Failed</em>}
                </span>
                <time dateTime={entry.createdAt}>{entry.createdAt ? entry.createdAt.slice(0, 16).replace("T", " ") : "—"}</time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
