import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth/guards";
import { DeleteAccountConfirmation } from "@/components/auth/delete-account-confirmation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Delete account",
  description: "Confirm permanent deletion of your FileForge account.",
};

export default async function DeleteAccountPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const validToken = token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : "";
  const context = validToken
    ? await requireUser(`/delete-account?token=${encodeURIComponent(validToken)}`)
    : null;
  return (
    <main className="page-shell auth-page">
      <section className="auth-card">
        <span className="eyebrow">ACCOUNT CONTROL</span>
        <h1>Delete your account</h1>
        <p>This permanently removes your FileForge account, linked sign-in accounts, and authentication tokens. This cannot be undone.</p>
        {validToken ? (
          <DeleteAccountConfirmation token={validToken} userId={context?.user._id.toHexString() ?? ""} />
        ) : (
          <div className="notice-box auth-setup-note" role="alert">
            This deletion link is missing or invalid. Request a new link from your account settings.
          </div>
        )}
        <p className="auth-bottom"><Link href="/settings">Back to settings</Link></p>
      </section>
    </main>
  );
}
