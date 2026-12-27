import { getApiUser } from "@/lib/auth/guards";
import { isAdminEmail, isEmailDeliveryConfigured, isGoogleConfigured, isLocalEmailPreviewEnabled } from "@/lib/auth/config";
import { getMongoDb } from "@/lib/mongodb";
import { jsonError } from "@/lib/auth/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const context = await getApiUser();
  if (!context) return jsonError("Sign in with a verified account to view system health.", 401);
  if (!isAdminEmail(context.user.email)) return jsonError("Administrator access is required.", 403);

  let database: "healthy" | "unavailable" = "unavailable";
  let databaseLatencyMs: number | null = null;
  try {
    const db = await getMongoDb();
    const startedAt = performance.now();
    await db.command({ ping: 1 });
    databaseLatencyMs = Math.round(performance.now() - startedAt);
    database = "healthy";
  } catch (error) {
    console.error("Admin health database check failed:", error instanceof Error ? error.name : "UnknownError");
  }

  const emailStatus = isLocalEmailPreviewEnabled()
    ? "development-preview"
    : process.env.CONTACT_EMAIL?.trim() && isEmailDeliveryConfigured()
      ? "configured"
      : "not-configured";
  const checks = [
    { id: "application", label: "Web application", status: "healthy", detail: "Admin health endpoint is responding." },
    {
      id: "database",
      label: "MongoDB",
      status: database,
      detail: database === "healthy" ? `Ping succeeded in ${databaseLatencyMs} ms.` : "Database connectivity is unavailable.",
    },
    {
      id: "google",
      label: "Google sign-in",
      status: isGoogleConfigured() ? "configured" : "not-configured",
      detail: isGoogleConfigured() ? "OAuth credentials are configured." : "OAuth credentials are not configured.",
    },
    {
      id: "email",
      label: "Support email",
      status: emailStatus,
      detail: emailStatus === "configured"
        ? "Email delivery and support recipient are configured."
        : emailStatus === "development-preview"
          ? "Email is running in local preview mode."
          : "Email notifications are not configured; inbox submissions are still stored.",
    },
    {
      id: "gemini",
      label: "AI assistant",
      status: process.env.GEMINI_API_KEY?.trim() ? "configured" : "not-configured",
      detail: process.env.GEMINI_API_KEY?.trim()
        ? "Gemini credentials are configured; no quota-consuming test was run."
        : "Gemini credentials are not configured.",
    },
  ];

  return Response.json({
    status: database === "healthy" ? "healthy" : "degraded",
    checkedAt: new Date().toISOString(),
    checks,
  }, { headers: { "Cache-Control": "no-store" } });
}
