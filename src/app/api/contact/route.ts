import { ObjectId } from "mongodb";
import { consumeEmailAndAddressLimits } from "@/lib/auth/rate-limit";
import {
  isContactFormConfigured,
  isEmailDeliveryConfigured,
  isLocalEmailPreviewEnabled,
} from "@/lib/auth/config";
import { jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { sendAuthEmail } from "@/lib/auth/email";
import { contactFormSchema } from "@/lib/contact/validation";
import type { ContactMessageDocument, ContactNotificationStatus } from "@/lib/contact/messages";
import { getMongoDb } from "@/lib/mongodb";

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

    const safeName = name || "Not provided";
    const preview = isLocalEmailPreviewEnabled();
    const recipient = process.env.CONTACT_EMAIL?.trim() ||
      (preview ? "contact-preview@localhost.invalid" : "");
    const shouldNotify = Boolean(recipient && isEmailDeliveryConfigured());
    const notificationStatus: ContactNotificationStatus = shouldNotify ? "pending" : "not-configured";
    const createdAt = new Date();
    const messageId = new ObjectId();
    const db = await getMongoDb();
    await db.collection<ContactMessageDocument>("contact_messages").insertOne({
      _id: messageId,
      name: name ?? null,
      email,
      topic,
      message,
      status: "new",
      notificationStatus,
      createdAt,
      updatedAt: createdAt,
      resolvedAt: null,
      resolvedBy: null,
    });

    let finalNotificationStatus: ContactNotificationStatus = notificationStatus;
    if (shouldNotify) {
      try {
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
        finalNotificationStatus = preview ? "preview" : "sent";
      } catch (error) {
        finalNotificationStatus = "failed";
        console.error("Contact email notification failed:", error instanceof Error ? error.name : "UnknownError");
      }

      try {
        await db.collection<ContactMessageDocument>("contact_messages").updateOne(
          { _id: messageId },
          { $set: { notificationStatus: finalNotificationStatus, updatedAt: new Date() } },
        );
      } catch (error) {
        console.error("Contact notification status could not be saved:", error instanceof Error ? error.name : "UnknownError");
      }
    }

    return Response.json({
      preview: finalNotificationStatus === "preview",
      message: finalNotificationStatus === "failed"
        ? "Your message was received and saved. Email notification is temporarily unavailable, so there is no need to submit it again."
        : preview && finalNotificationStatus === "preview"
          ? "Your message was saved to the support inbox. A local notification preview is in the development server terminal."
          : "Your message was received and saved to the support inbox.",
    }, { status: 201 });
  } catch (error) {
    console.error("Contact message delivery failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("We couldn't send your message right now. Please try again.", 503);
  }
}
