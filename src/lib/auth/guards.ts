import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdminEmail, isAuthConfigured } from "./config";
import { getMongoDb } from "@/lib/mongodb";
import { objectIdFromString, type UserDocument } from "./users";

export async function requireUser() {
  if (!isAuthConfigured()) redirect("/login?error=auth-not-configured");
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const id = objectIdFromString(session.user.id);
  if (!id) redirect("/login?error=session-expired");
  const db = await getMongoDb();
  const user = await db.collection<UserDocument>("users").findOne({ _id: id });
  if (!user || user.sessionVersion !== session.user.sessionVersion) {
    redirect("/login?error=session-expired");
  }
  return { session, user };
}

export async function requireAdmin() {
  const result = await requireUser();
  if (!isAdminEmail(result.user.email)) redirect("/dashboard?error=forbidden");
  return result;
}
