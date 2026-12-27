"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Mail, MessageSquareText, Search, Trash2 } from "lucide-react";
import type { ContactMessageStatus, ContactNotificationStatus } from "@/lib/contact/messages";

export type AdminContactMessageRow = {
  id: string;
  name: string | null;
  email: string;
  topic: string;
  message: string;
  status: ContactMessageStatus;
  notificationStatus: ContactNotificationStatus;
  createdAt: string;
};

export type ContactInboxStatusFilter = "all" | ContactMessageStatus;

function inboxHref(page: number, query: string, status: ContactInboxStatusFilter) {
  const params = new URLSearchParams();
  if (page > 1) params.set("page", String(page));
  if (query) params.set("q", query);
  if (status !== "all") params.set("status", status);
  const search = params.toString();
  return search ? `/admin/contact?${search}` : "/admin/contact";
}

function notificationLabel(status: ContactNotificationStatus) {
  switch (status) {
    case "sent": return "Email notification sent";
    case "preview": return "Local email preview";
    case "failed": return "Email notification failed";
    case "not-configured": return "No email alert configured";
    default: return "Email notification pending";
  }
}

export function ContactInbox({
  messages,
  page,
  pageSize,
  total,
  totalMessages,
  newMessages,
  resolvedMessages,
  query,
  status,
}: {
  messages: AdminContactMessageRow[];
  page: number;
  pageSize: number;
  total: number;
  totalMessages: number;
  newMessages: number;
  resolvedMessages: number;
  query: string;
  status: ContactInboxStatusFilter;
}) {
  const router = useRouter();
  const [items, setItems] = useState(messages);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  async function runAction(item: AdminContactMessageRow, action: "resolve" | "reopen" | "delete") {
    if (action === "delete" && !window.confirm(`Permanently delete the message from ${item.email}?`)) return;
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/contact-messages", {
        method: action === "delete" ? "DELETE" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: item.id, action }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        setError(result.error ?? "The contact message could not be updated.");
        return;
      }
      if (action === "delete") {
        setItems((current) => current.filter((message) => message.id !== item.id));
      } else {
        const nextStatus = action === "resolve" ? "resolved" : "new";
        setItems((current) => current.map((message) =>
          message.id === item.id ? { ...message, status: nextStatus } : message,
        ));
      }
      setNotice(result.message ?? "Contact inbox updated.");
      router.refresh();
    } catch {
      setError("The contact inbox is temporarily unavailable. Please try again.");
    } finally {
      setBusyId("");
    }
  }

  const firstResult = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastResult = Math.min(page * pageSize, total);

  return (
    <>
      <section className="admin-contact-stats" aria-label="Contact inbox summary">
        <article className="admin-contact-stat"><span>All messages</span><strong>{totalMessages.toLocaleString()}</strong></article>
        <article className="admin-contact-stat"><span>New</span><strong>{newMessages.toLocaleString()}</strong></article>
        <article className="admin-contact-stat"><span>Resolved</span><strong>{resolvedMessages.toLocaleString()}</strong></article>
      </section>

      <section className="simple-card admin-inbox-card">
        <div className="admin-table-heading">
          <div>
            <span className="eyebrow">SUPPORT INBOX</span>
            <h2>Contact messages</h2>
          </div>
          <p>Showing {firstResult.toLocaleString()}–{lastResult.toLocaleString()} of {total.toLocaleString()} matching messages</p>
        </div>
        <form className="admin-user-filters" action="/admin/contact" method="get">
          <label htmlFor="contact-message-search">Search messages
            <span className="admin-search-input">
              <Search size={15} aria-hidden="true" />
              <input
                id="contact-message-search"
                type="search"
                name="q"
                maxLength={100}
                defaultValue={query}
                placeholder="Email, topic, or message"
                suppressHydrationWarning
              />
            </span>
          </label>
          <label htmlFor="contact-message-status">Status
            <select id="contact-message-status" name="status" defaultValue={status}>
              <option value="all">All messages</option>
              <option value="new">New</option>
              <option value="resolved">Resolved</option>
            </select>
          </label>
          <button className="button button-small admin-filter-button" type="submit">Apply filters</button>
          {(query || status !== "all") && <Link className="text-button admin-clear-filter" href="/admin/contact">Clear</Link>}
        </form>

        {error && <p className="auth-message auth-message-error admin-inbox-feedback" role="alert">{error}</p>}
        {notice && <p className="auth-message auth-message-success admin-inbox-feedback" role="status">{notice}</p>}
        {items.length === 0 ? <p className="admin-empty-state">No contact messages match these filters.</p> : (
          <div className="admin-contact-list">
            {items.map((item) => (
              <article className="admin-contact-message" key={item.id}>
                <div className="admin-contact-message-heading">
                  <div className="admin-contact-sender">
                    <span className="admin-contact-icon"><MessageSquareText size={17} aria-hidden="true" /></span>
                    <div>
                      <h3>{item.topic}</h3>
                      <p>{item.name || "Name not provided"} · <a href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.topic}`)}`}>{item.email}</a></p>
                    </div>
                  </div>
                  <span className={`status-pill ${item.status === "resolved" ? "status-active" : "status-pending"}`}>
                    {item.status === "resolved" ? "Resolved" : "New"}
                  </span>
                </div>
                <p className="admin-contact-message-body">{item.message}</p>
                <div className="admin-contact-message-footer">
                  <div>
                    <time dateTime={item.createdAt}>{item.createdAt.slice(0, 16).replace("T", " ")}</time>
                    <span className={`admin-notification-status admin-notification-${item.notificationStatus}`}>
                      <Mail size={12} aria-hidden="true" /> {notificationLabel(item.notificationStatus)}
                    </span>
                  </div>
                  <div className="admin-contact-actions">
                    <button
                      className="text-button"
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => runAction(item, item.status === "resolved" ? "reopen" : "resolve")}
                    >
                      {busyId === item.id ? <LoaderCircle className="spin" size={14} /> : item.status === "resolved" ? "Reopen" : "Mark resolved"}
                    </button>
                    <button
                      className="text-button admin-delete-message"
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => runAction(item, "delete")}
                    >
                      {busyId === item.id ? <LoaderCircle className="spin" size={14} /> : <><Trash2 size={13} /> Delete</>}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
        <nav className="admin-pagination" aria-label="Contact message pages">
          {page > 1
            ? <Link href={inboxHref(page - 1, query, status)}>Previous</Link>
            : <span aria-disabled="true">Previous</span>}
          <span>Page {page} of {pageCount}</span>
          {page < pageCount
            ? <Link href={inboxHref(page + 1, query, status)}>Next</Link>
            : <span aria-disabled="true">Next</span>}
        </nav>
      </section>
    </>
  );
}
