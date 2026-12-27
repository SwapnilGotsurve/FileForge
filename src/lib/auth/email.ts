import { getAppUrl, isEmailDeliveryConfigured, isLocalEmailPreviewEnabled, requiredEnv } from "./config";
import { createAuthToken } from "./tokens";

export async function sendAuthEmail({
  to,
  subject,
  text,
  html,
  replyTo,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}) {
  if (isLocalEmailPreviewEnabled()) {
    console.info(`[FileForge development email]\nTo: ${to}\nReply-To: ${replyTo ?? "not set"}\nSubject: ${subject}\n\n${text}`);
    return;
  }
  if (!isEmailDeliveryConfigured()) {
    throw new Error("Email delivery is not configured.");
  }
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${requiredEnv("RESEND_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: requiredEnv("AUTH_EMAIL_FROM"),
      to: [to],
      subject,
      ...(replyTo ? { reply_to: replyTo } : {}),
      text,
      html,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Resend rejected the message with status ${response.status}.`);
  }
}

export function authLink(path: string, token: string) {
  const url = new URL(path, getAppUrl());
  url.searchParams.set("token", token);
  return url.toString();
}

export async function sendVerificationEmail(userId: string, email: string) {
  const token = await createAuthToken("verify-email", userId, email, 30 * 60 * 1000);
  const link = authLink("/verify-email", token);
  const preview = isLocalEmailPreviewEnabled();
  try {
    await sendAuthEmail({
      to: email,
      subject: "Verify your FileForge email",
      text: `Verify your FileForge account within 30 minutes: ${link}`,
      html: `<p>Verify your FileForge account within 30 minutes.</p><p><a href="${link}">Verify email</a></p>`,
    });
    return { preview, fallback: false };
  } catch (error) {
    if (process.env.NODE_ENV !== "development" || preview) throw error;
    console.error("Resend verification email failed:", error instanceof Error ? error.message : "UnknownError");
    console.info(`[FileForge development email fallback]\nTo: ${email}\nSubject: Verify your FileForge email\n\nVerify your FileForge account within 30 minutes: ${link}`);
    return { preview: true, fallback: true };
  }
}
