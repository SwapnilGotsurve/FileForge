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
  await sendAuthEmail({
    to: email,
    subject: "Verify your FileForge email",
    text: `Verify your FileForge account within 30 minutes: ${link}`,
    html: `<p>Verify your FileForge account within 30 minutes.</p><p><a href="${link}">Verify email</a></p>`,
  });
}
