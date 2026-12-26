import type { Metadata } from "next";
import { HistoryList } from "@/components/history-list";
import { requireUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "File history", description: "Your recent FileForge file history." };

export default async function HistoryPage() {
  const { user } = await requireUser("/history");
  return (
    <main className="page-shell">
      <div className="simple-page">
        <span className="eyebrow">YOUR FILES</span>
        <h1>File history</h1>
        <HistoryList userId={user._id.toHexString()} />
      </div>
    </main>
  );
}
