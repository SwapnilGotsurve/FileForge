import { ObjectId } from "mongodb";
import { isAdminEmail } from "./config";

export type UserRole = "user" | "admin";

export type UserDocument = {
  _id: ObjectId;
  email: string;
  name: string | null;
  image: string | null;
  emailVerified: Date | null;
  passwordHash: string | null;
  role: UserRole;
  sessionVersion: number;
  isDisabled?: boolean;
  mfaEnabled?: boolean;
  mfaSecretEncrypted?: string;
  mfaPendingSecretEncrypted?: string;
  mfaLastCounter?: number;
  mfaRecoveryCodeHashes?: string[];
  createdAt: Date;
  updatedAt: Date;
};

export function normalizeEmail(value: string) {
  return value.normalize("NFKC").trim().toLowerCase();
}

export function roleForEmail(email: string): UserRole {
  return isAdminEmail(email) ? "admin" : "user";
}

export function objectIdFromString(id: string) {
  return /^[a-f\d]{24}$/i.test(id) ? new ObjectId(id) : null;
}

