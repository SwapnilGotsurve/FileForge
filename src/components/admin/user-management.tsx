"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";

export type AdminUserRow = {
  id: string;
  email: string;
  name: string | null;
  role: "user" | "admin";
  emailVerified: boolean;
  isDisabled: boolean;
  createdAt: string;
};

export type AdminAuditRow = {
  id: string;
  actorEmail: string;
  targetEmail: string;
  action: string;
  createdAt: string;
};

export function UserManagement({
  users,
  audit,
  page,
  total,
  pageSize,
  currentUserId,
}: {
  users: AdminUserRow[];
  audit: AdminAuditRow[];
  page: number;
  total: number;
  pageSize: number;
  currentUserId: string;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(users);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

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
        row.id === user.id ? { ...row, isDisabled: !row.isDisabled } : row,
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
      {error && <p className="auth-message auth-message-error" role="alert">{error}</p>}
      {message && <p className="auth-message auth-message-success" role="status">{message}</p>}
      <section className="simple-card admin-table-card">
        <h2>Accounts <span className="admin-count">{total}</span></h2>
        {rows.length === 0 ? <p>No accounts have been registered.</p> : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead><tr><th>Account</th><th>Status</th><th>Joined</th><th>Action</th></tr></thead>
              <tbody>
                {rows.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name || user.email}</strong>
                      <span>{user.email}</span>
                      <small>{user.role === "admin" ? "Administrator" : user.emailVerified ? "Verified" : "Unverified"}</small>
                    </td>
                    <td><span className={`status-pill ${user.isDisabled ? "status-disabled" : "status-active"}`}>{user.isDisabled ? "Suspended" : "Active"}</span></td>
                    <td><time dateTime={user.createdAt}>{new Date(user.createdAt).toLocaleDateString()}</time></td>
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
          <a aria-disabled={page <= 1} href={page > 1 ? `/admin?page=${page - 1}` : undefined}>Previous</a>
          <span>Page {page} of {pageCount}</span>
          <a aria-disabled={page >= pageCount} href={page < pageCount ? `/admin?page=${page + 1}` : undefined}>Next</a>
        </nav>
      </section>
      {audit.length > 0 && (
        <section className="simple-card">
          <h2>Recent administrator activity</h2>
          <ul className="admin-audit-list">
            {audit.map((entry) => (
              <li key={entry.id}>
                <span><strong>{entry.actorEmail}</strong> {entry.action === "suspend-user" ? "suspended" : "reactivated"} <strong>{entry.targetEmail}</strong></span>
                <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
