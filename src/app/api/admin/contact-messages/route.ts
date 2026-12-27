import { ObjectId, type UpdateFilter } from "mongodb";
import { getApiUser } from "@/lib/auth/guards";
import { isAdminEmail } from "@/lib/auth/config";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { getMongoDb } from "@/lib/mongodb";
import { adminContactMessageActionSchema } from "@/lib/contact/validation";
import type { ContactMessageDocument, ContactMessageStatus } from "@/lib/contact/messages";

async function authorizeAdmin() {
  const unavailable = authServiceUnavailable();
  if (unavailable) return { context: null, response: jsonError(unavailable, 503) };
  const context = await getApiUser();
  if (!context) return { context: null, response: jsonError("Sign in to access administration.", 401) };
  if (!isAdminEmail(context.user.email)) {
    return { context: null, response: jsonError("Administrator access is required.", 403) };
  }
  return { context, response: null };
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const parsed = adminContactMessageActionSchema.safeParse(await readJson(request));
  if (!parsed.success || parsed.data.action === "delete") {
    return jsonError("Check the contact message action details.", 400);
  }

  const { context, response } = await authorizeAdmin();
  if (response || !context) return response;

  try {
    const db = await getMongoDb();
    const messages = db.collection<ContactMessageDocument>("contact_messages");
    const messageId = new ObjectId(parsed.data.messageId);
    const message = await messages.findOne({ _id: messageId });
    if (!message) return jsonError("That contact message could not be found.", 404);

    const nextStatus: ContactMessageStatus = parsed.data.action === "resolve" ? "resolved" : "new";
    if (message.status === nextStatus) {
      return jsonError("That contact message already has the requested status.", 409);
    }

    const now = new Date();
    const auditEntry = await db.collection("admin_audit_logs").insertOne({
      actorUserId: context.user._id.toHexString(),
      actorEmail: context.user.email,
      targetUserId: messageId.toHexString(),
      targetEmail: message.email,
      action: parsed.data.action === "resolve" ? "resolve-contact-message" : "reopen-contact-message",
      result: "pending",
      createdAt: now,
    });
    const update: UpdateFilter<ContactMessageDocument> = nextStatus === "resolved"
      ? {
          $set: {
            status: nextStatus,
            updatedAt: now,
            resolvedAt: now,
            resolvedBy: context.user.email,
          },
        }
      : {
          $set: { status: nextStatus, updatedAt: now },
          $unset: { resolvedAt: "", resolvedBy: "" },
        };
    const changed = await messages.updateOne(
      { _id: messageId, status: message.status },
      update,
    );
    if (changed.modifiedCount !== 1) {
      await db.collection("admin_audit_logs").updateOne(
        { _id: auditEntry.insertedId },
        { $set: { result: "failed" } },
      );
      return jsonError("That contact message changed. Refresh and try again.", 409);
    }
    await db.collection("admin_audit_logs").updateOne(
      { _id: auditEntry.insertedId },
      { $set: { result: "succeeded" } },
    );
    return Response.json({ message: nextStatus === "resolved" ? "Message marked resolved." : "Message reopened." });
  } catch (error) {
    console.error("Admin contact message update failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("The contact message could not be updated.", 503);
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const parsed = adminContactMessageActionSchema.safeParse(await readJson(request));
  if (!parsed.success || parsed.data.action !== "delete") {
    return jsonError("Check the contact message action details.", 400);
  }

  const { context, response } = await authorizeAdmin();
  if (response || !context) return response;

  try {
    const db = await getMongoDb();
    const messages = db.collection<ContactMessageDocument>("contact_messages");
    const messageId = new ObjectId(parsed.data.messageId);
    const message = await messages.findOne({ _id: messageId });
    if (!message) return jsonError("That contact message could not be found.", 404);

    const auditEntry = await db.collection("admin_audit_logs").insertOne({
      actorUserId: context.user._id.toHexString(),
      actorEmail: context.user.email,
      targetUserId: messageId.toHexString(),
      targetEmail: message.email,
      action: "delete-contact-message",
      result: "pending",
      createdAt: new Date(),
    });
    const deleted = await messages.deleteOne({ _id: messageId });
    if (deleted.deletedCount !== 1) {
      await db.collection("admin_audit_logs").updateOne(
        { _id: auditEntry.insertedId },
        { $set: { result: "failed" } },
      );
      return jsonError("That contact message changed. Refresh and try again.", 409);
    }
    await db.collection("admin_audit_logs").updateOne(
      { _id: auditEntry.insertedId },
      { $set: { result: "succeeded" } },
    );
    return Response.json({ message: "Contact message deleted." });
  } catch (error) {
    console.error("Admin contact message deletion failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("The contact message could not be deleted.", 503);
  }
}
