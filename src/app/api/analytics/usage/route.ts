import { getTool } from "@/lib/tools";
import { serviceUsageSchema } from "@/lib/analytics/validation";
import { recordServiceUsage } from "@/lib/analytics/service-usage";
import { consumeRateLimit, requestClientAddress } from "@/lib/auth/rate-limit";
import { jsonError, readJson, sameOrigin } from "@/lib/auth/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const parsed = serviceUsageSchema.safeParse(await readJson(request));
  if (!parsed.success || !getTool(parsed.data.service)) {
    return jsonError("Choose a valid FileForge tool.", 400);
  }

  try {
    const allowed = await consumeRateLimit(
      "service-usage-analytics",
      requestClientAddress(request),
      120,
      60 * 1000,
    );
    if (!allowed) return jsonError("Usage reporting is temporarily rate limited.", 429);
    await recordServiceUsage(parsed.data.service);
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Aggregate service usage could not be recorded:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("Usage reporting is temporarily unavailable.", 503);
  }
}
