import { consumeEmailAndAddressLimits } from "@/lib/auth/rate-limit";
import { isContactFormConfigured, isLocalEmailPreviewEnabled } from "@/lib/auth/config";
import { jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { sendAuthEmail } from "@/lib/auth/email";
import { contactFormSchema } from "@/lib/contact/validation";

const hour = 60 * 60 * 1000;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  if (!isContactFormConfigured()) {
    return jsonError("The contact form is not available right now. Please try again later.", 503);
  }

  const body = await readJson(request);
  const parsed = contactFormSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Check your message details.", 400);
  }

  const { name, email, topic, message } = parsed.data;
  try {
    const allowed = await consumeEmailAndAddressLimits("contact", email, request, 5, 15, hour);
    if (!allowed) return jsonError("Too many messages. Please try again later.", 429);

    const recipient = process.env.CONTACT_EMAIL?.trim() ||
      (isLocalEmailPreviewEnabled() ? "contact-preview@localhost.invalid" : "");
    if (!recipient) {
      return jsonError("The contact form is not available right now. Please try again later.", 503);
    }

    const safeName = name || "Not provided";
    const escapedName = escapeHtml(safeName);
    const escapedEmail = escapeHtml(email);
    const escapedTopic = escapeHtml(topic);
    const escapedMessage = escapeHtml(message);
    await sendAuthEmail({
      to: recipient,
      replyTo: email,
      subject: `FileForge contact: ${topic}`,
      text: `Name: ${safeName}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`,
      html: `<h2>New FileForge contact message</h2><p><strong>Name:</strong> ${escapedName}</p><p><strong>Reply to:</strong> ${escapedEmail}</p><p><strong>Topic:</strong> ${escapedTopic}</p><pre style="white-space:pre-wrap;font:inherit">${escapedMessage}</pre>`,
    });
    const preview = isLocalEmailPreviewEnabled();
    return Response.json({
      preview,
      message: preview
        ? "Message captured in the local email preview. Check the development server terminal."
        : "Thanks for reaching out. Your message has been sent.",
    });
  } catch (error) {
    console.error("Contact message delivery failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("We couldn't send your message right now. Please try again.", 503);
  }
}
