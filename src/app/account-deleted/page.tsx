import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Account deleted",
  description: "Your FileForge account has been deleted.",
};

export default async function AccountDeletedPage({
  searchParams,
}: {
  searchParams: Promise<{ historyClearFailed?: string }>;
}) {
  const { historyClearFailed } = await searchParams;
  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">ACCOUNT CONTROL</span>
        <h1>Account deleted</h1>
        <p>Your FileForge account and linked authentication data have been permanently removed.</p>
        {historyClearFailed === "true" && (
          <div className="notice-box auth-setup-note" role="alert">
            This browser could not clear its local processing history. If you used FileForge here, clear it from browser settings.
          </div>
        )}
        <p className="auth-bottom"><Link href="/">Return to FileForge</Link></p>
      </section>
    </main>
  );
}
