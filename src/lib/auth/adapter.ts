import type { Adapter, AdapterUser } from "next-auth/adapters";
import { ObjectId, type Document } from "mongodb";
import { getMongoDb } from "@/lib/mongodb";
import { normalizeEmail, objectIdFromString, roleForEmail, type UserDocument } from "./users";

type ExtendedAdapterUser = AdapterUser & {
  role: "user" | "admin";
  sessionVersion: number;
};

type AccountDocument = Document & {
  _id: ObjectId;
  userId: ObjectId;
  provider: string;
  providerAccountId: string;
};

function toAdapterUser(user: UserDocument): ExtendedAdapterUser {
  return {
    id: user._id.toHexString(),
    email: user.email,
    emailVerified: user.emailVerified,
    name: user.name,
    image: user.image,
    role: user.role,
    sessionVersion: user.sessionVersion,
  };
}

async function findUserById(id: string) {
  const objectId = objectIdFromString(id);
  if (!objectId) return null;
  const db = await getMongoDb();
  return db.collection<UserDocument>("users").findOne({ _id: objectId });
}

export const mongoAuthAdapter: Adapter = {
  async createUser(user) {
    const db = await getMongoDb();
    const now = new Date();
    const record: UserDocument = {
      _id: new ObjectId(),
      email: normalizeEmail(user.email),
      name: user.name ?? null,
      image: user.image ?? null,
      emailVerified: user.emailVerified ?? null,
      passwordHash: null,
      role: roleForEmail(user.email),
      sessionVersion: 0,
      isDisabled: false,
      mfaEnabled: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.collection<UserDocument>("users").insertOne(record);
    return toAdapterUser(record);
  },

  async getUser(id) {
    const user = await findUserById(id);
    return user ? toAdapterUser(user) : null;
  },

  async getUserByEmail(email) {
    const db = await getMongoDb();
    const user = await db
      .collection<UserDocument>("users")
      .findOne({ email: normalizeEmail(email) });
    return user ? toAdapterUser(user) : null;
  },

  async getUserByAccount({ provider, providerAccountId }) {
    const db = await getMongoDb();
    const account = await db
      .collection<AccountDocument>("accounts")
      .findOne({ provider, providerAccountId });
    if (!account) return null;
    const user = await findUserById(account.userId.toHexString());
    return user ? toAdapterUser(user) : null;
  },

  async updateUser({ id, ...updates }) {
    const objectId = objectIdFromString(id);
    if (!objectId) throw new Error("Invalid Auth.js user ID.");
    const safeUpdates: Partial<UserDocument> = { updatedAt: new Date() };
    if (updates.name !== undefined) safeUpdates.name = updates.name;
    if (updates.image !== undefined) safeUpdates.image = updates.image;
    if (updates.email !== undefined) safeUpdates.email = normalizeEmail(updates.email);
    if (updates.emailVerified !== undefined) safeUpdates.emailVerified = updates.emailVerified;
    const db = await getMongoDb();
    const user = await db
      .collection<UserDocument>("users")
      .findOneAndUpdate({ _id: objectId }, { $set: safeUpdates }, { returnDocument: "after" });
    if (!user) throw new Error("Auth.js user was not found.");
    return toAdapterUser(user);
  },

  async deleteUser(id) {
    const objectId = objectIdFromString(id);
    if (!objectId) return null;
    const db = await getMongoDb();
    const user = await db.collection<UserDocument>("users").findOneAndDelete({ _id: objectId });
    if (user) {
      await db.collection<AccountDocument>("accounts").deleteMany({ userId: objectId });
      await db.collection("auth_tokens").deleteMany({ userId: objectId.toHexString() });
    }
    return user ? toAdapterUser(user) : null;
  },

  async linkAccount(account) {
    const userId = objectIdFromString(account.userId);
    if (!userId) throw new Error("Invalid Auth.js account user ID.");
    const db = await getMongoDb();
    await db.collection<AccountDocument>("accounts").insertOne({
      ...account,
      _id: new ObjectId(),
      userId,
    });
    return account;
  },

  async unlinkAccount({ provider, providerAccountId }) {
    const db = await getMongoDb();
    await db.collection<AccountDocument>("accounts").deleteOne({ provider, providerAccountId });
  },
};
