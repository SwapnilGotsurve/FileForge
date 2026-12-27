import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "File history", description: "Your recent FileForge file history." };

export default async function HistoryPage() {
  await requireUser();
  return (
    <main className="page-shell">
      <div className="simple-page">
        <span className="eyebrow">YOUR FILES</span>
        <h1>File history</h1>
        <div className="simple-card">
          <h2>No saved history</h2>
          <p>Current processing tools run in your browser and do not upload or record your files.</p>
          <Link className="button" href="/tools">Choose a tool</Link>
        </div>
      </div>
    </main>
  );
}
