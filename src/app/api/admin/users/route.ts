import { ObjectId } from "mongodb";
import { getApiUser } from "@/lib/auth/guards";
import { isAdminEmail } from "@/lib/auth/config";
import { adminUserUpdateSchema } from "@/lib/auth/validation";
import { authServiceUnavailable, jsonError, readJson, sameOrigin } from "@/lib/auth/http";
import { getMongoDb } from "@/lib/mongodb";
import type { UserDocument } from "@/lib/auth/users";

export async function GET(request: Request) {
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);
  try {
    const context = await getApiUser();
    if (!context) return jsonError("Sign in to access administration.", 401);
    if (!isAdminEmail(context.user.email)) return jsonError("Administrator access is required.", 403);

    const requestedPage = Number(new URL(request.url).searchParams.get("page") ?? 1);
    if (!Number.isSafeInteger(requestedPage) || requestedPage < 1) {
      return jsonError("Choose a valid user-list page.", 400);
    }
    const pageSize = 50;
    const db = await getMongoDb();
    const users = await db.collection<UserDocument>("users")
      .find({})
      .sort({ createdAt: -1, _id: -1 })
      .skip((requestedPage - 1) * pageSize)
      .limit(pageSize)
      .toArray();
    const total = await db.collection<UserDocument>("users").countDocuments();
    const audit = requestedPage === 1
      ? await db.collection("admin_audit_logs")
        .find({ result: "succeeded" })
        .sort({ createdAt: -1 })
        .limit(25)
        .toArray()
      : [];

    return Response.json({
      page: requestedPage,
      pageSize,
      total,
      users: users.map((user) => ({
        id: user._id.toHexString(),
        email: user.email,
        name: user.name,
        role: isAdminEmail(user.email) ? "admin" : "user",
        emailVerified: Boolean(user.emailVerified),
        isDisabled: user.isDisabled === true,
        createdAt: user.createdAt.toISOString(),
      })),
      audit: audit.map((entry) => ({
        id: entry._id.toString(),
        actorEmail: entry.actorEmail,
        targetEmail: entry.targetEmail,
        action: entry.action,
        createdAt: entry.createdAt instanceof Date ? entry.createdAt.toISOString() : "",
      })),
    });
  } catch (error) {
    console.error("Admin user list failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("Administration data could not be loaded.", 503);
  }
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return jsonError("Request origin could not be verified.", 403);
  const unavailable = authServiceUnavailable();
  if (unavailable) return jsonError(unavailable, 503);

  const parsed = adminUserUpdateSchema.safeParse(await readJson(request));
  if (!parsed.success) return jsonError("Check the account update details.", 400);

  try {
    const context = await getApiUser();
    if (!context) return jsonError("Sign in to access administration.", 401);
    if (!isAdminEmail(context.user.email)) return jsonError("Administrator access is required.", 403);
    if (parsed.data.userId === context.user._id.toHexString()) {
      return jsonError("You cannot suspend your own administrator account.", 400);
    }

    const targetId = new ObjectId(parsed.data.userId);
    const db = await getMongoDb();
    const target = await db.collection<UserDocument>("users").findOne({ _id: targetId });
    if (!target) return jsonError("That account could not be found.", 404);
    if (isAdminEmail(target.email)) {
      return jsonError("Administrator access is managed by the server-side email allowlist.", 403);
    }
    if (target.isDisabled === parsed.data.isDisabled) {
      return jsonError("That account already has the requested status.", 409);
    }

    const action = parsed.data.isDisabled ? "suspend-user" : "reactivate-user";
    const auditEntry = await db.collection("admin_audit_logs").insertOne({
      actorUserId: context.user._id.toHexString(),
      actorEmail: context.user.email,
      targetUserId: target._id.toHexString(),
      targetEmail: target.email,
      action,
      result: "pending",
      createdAt: new Date(),
    });
    const updated = await db.collection<UserDocument>("users").updateOne(
      { _id: targetId, isDisabled: { $ne: parsed.data.isDisabled } },
      {
        $set: { isDisabled: parsed.data.isDisabled, updatedAt: new Date() },
        $inc: { sessionVersion: 1 },
      },
    );
    if (updated.modifiedCount !== 1) {
      await db.collection("admin_audit_logs").updateOne(
        { _id: auditEntry.insertedId },
        { $set: { result: "failed" } },
      );
      return jsonError("That account changed. Refresh and try again.", 409);
    }

    await db.collection("admin_audit_logs").updateOne(
      { _id: auditEntry.insertedId },
      { $set: { result: "succeeded" } },
    );
    return Response.json({ message: parsed.data.isDisabled ? "Account suspended." : "Account reactivated." });
  } catch (error) {
    console.error("Admin account update failed:", error instanceof Error ? error.name : "UnknownError");
    return jsonError("The account status could not be changed.", 503);
  }
}
