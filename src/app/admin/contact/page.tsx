import type { Metadata } from "next";
import type { Filter } from "mongodb";
import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import {
  ContactInbox,
  type AdminContactMessageRow,
  type ContactInboxStatusFilter,
} from "@/components/admin/contact-inbox";
import { requireAdmin } from "@/lib/auth/guards";
import { getMongoDb } from "@/lib/mongodb";
import type { ContactMessageDocument } from "@/lib/contact/messages";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact inbox",
  description: "Review and manage FileForge support messages.",
};

export default async function AdminContactPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const requestedPage = Number(params.page ?? 1);
  const query = (params.q ?? "").trim().slice(0, 100);
  const status = isInboxStatusFilter(params.status) ? params.status : "all";
  const pageSize = 25;
  const db = await getMongoDb();
  const messagesCollection = db.collection<ContactMessageDocument>("contact_messages");
  const filter = buildContactFilter(query, status);
  const [totalMessages, newMessages, resolvedMessages, filteredTotal] = await Promise.all([
    messagesCollection.countDocuments(),
    messagesCollection.countDocuments({ status: "new" }),
    messagesCollection.countDocuments({ status: "resolved" }),
    messagesCollection.countDocuments(filter),
  ]);
  const pageCount = Math.max(1, Math.ceil(filteredTotal / pageSize));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, pageCount)
    : 1;
  const messages = await messagesCollection
    .find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .skip((page - 1) * pageSize)
    .limit(pageSize)
    .toArray();
  const rows: AdminContactMessageRow[] = messages.map((message) => ({
    id: message._id.toHexString(),
    name: message.name,
    email: message.email,
    topic: message.topic,
    message: message.message,
    status: message.status,
    notificationStatus: message.notificationStatus,
    createdAt: message.createdAt.toISOString(),
  }));

  return (
    <main className="page-shell">
      <div className="simple-page admin-contact-page">
        <div className="admin-subpage-header">
          <div>
            <Link className="text-button admin-back-link" href="/admin">← Admin dashboard</Link>
            <span className="eyebrow">SUPPORT OPERATIONS</span>
            <h1>Contact inbox</h1>
            <p className="lead">Review every contact form submission and follow up with its sender.</p>
          </div>
          <SignOutButton />
        </div>
        <ContactInbox
          key={`${page}:${query}:${status}`}
          messages={rows}
          page={page}
          pageSize={pageSize}
          total={filteredTotal}
          totalMessages={totalMessages}
          newMessages={newMessages}
          resolvedMessages={resolvedMessages}
          query={query}
          status={status}
        />
      </div>
    </main>
  );
}

function isInboxStatusFilter(value?: string): value is ContactInboxStatusFilter {
  return value === "all" || value === "new" || value === "resolved";
}

function buildContactFilter(query: string, status: ContactInboxStatusFilter): Filter<ContactMessageDocument> {
  const filters: Filter<ContactMessageDocument>[] = [];
  if (query) {
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filters.push({
      $or: [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { topic: { $regex: escaped, $options: "i" } },
        { message: { $regex: escaped, $options: "i" } },
      ],
    });
  }
  if (status !== "all") filters.push({ status });
  return filters.length ? { $and: filters } : {};
}
