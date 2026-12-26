import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { requiredEnv } from "./config";
import { getMongoDb } from "@/lib/mongodb";
import type { UserDocument } from "./users";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const periodSeconds = 30;

function encryptionKey() {
  return createHash("sha256").update(requiredEnv("AUTH_SECRET"), "utf8").digest();
}

function encodeBase32(bytes: Uint8Array) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) output += alphabet[(value << (5 - bits)) & 31];
  return output;
}

function decodeBase32(value: string) {
  let bits = 0;
  let buffer = 0;
  const output: number[] = [];
  for (const character of value.toUpperCase().replace(/=+$/g, "")) {
    const digit = alphabet.indexOf(character);
    if (digit < 0) throw new Error("The stored authenticator secret is invalid.");
    buffer = (buffer << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      output.push((buffer >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(output);
}

export function createTotpSecret() {
  return encodeBase32(randomBytes(20));
}

export function encryptTotpSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext].map((part) => part.toString("base64url")).join(".");
}

export function decryptTotpSecret(value: string) {
  const [ivValue, tagValue, ciphertextValue, ...extra] = value.split(".");
  if (!ivValue || !tagValue || !ciphertextValue || extra.length) {
    throw new Error("The stored authenticator secret is invalid.");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivValue, "base64url"));
  decipher.setAuthTag(Buffer.from(tagValue, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextValue, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

function codeForCounter(secret: string, counter: number) {
  const counterBytes = Buffer.alloc(8);
  counterBytes.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac("sha1", decodeBase32(secret)).update(counterBytes).digest();
  const offset = digest[digest.length - 1] & 15;
  const binary =
    ((digest[offset] & 127) << 24) |
    ((digest[offset + 1] & 255) << 16) |
    ((digest[offset + 2] & 255) << 8) |
    (digest[offset + 3] & 255);
  return String(binary % 1_000_000).padStart(6, "0");
}

export function verifyTotp(secret: string, code: string, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return null;
  const currentCounter = Math.floor(now / 1000 / periodSeconds);
  for (const counter of [currentCounter, currentCounter - 1, currentCounter + 1]) {
    const expected = Buffer.from(codeForCounter(secret, counter));
    const actual = Buffer.from(code);
    if (timingSafeEqual(expected, actual)) return counter;
  }
  return null;
}

export function generateTotpRecoveryCodes() {
  return Array.from({ length: 8 }, () => randomBytes(9).toString("base64url"));
}

export function createTotpUri(secret: string, email: string) {
  const label = encodeURIComponent(`FileForge:${email}`);
  const query = new URLSearchParams({
    secret,
    issuer: "FileForge",
    algorithm: "SHA1",
    digits: "6",
    period: String(periodSeconds),
  });
  return `otpauth://totp/${label}?${query.toString()}`;
}

export async function consumeUserTotp(user: UserDocument, code: string) {
  if (!user.mfaSecretEncrypted) return false;
  const db = await getMongoDb();
  const counter = verifyTotp(decryptTotpSecret(user.mfaSecretEncrypted), code);
  if (counter === null) {
    if (!/^[A-Za-z0-9_-]{12}$/.test(code)) return false;
    const codeHash = createHash("sha256").update(code, "utf8").digest("hex");
    const recoveryResult = await db.collection<UserDocument>("users").updateOne(
      { _id: user._id, mfaEnabled: true, mfaRecoveryCodeHashes: codeHash },
      {
        $pull: { mfaRecoveryCodeHashes: codeHash },
        $set: { updatedAt: new Date() },
      },
    );
    return recoveryResult.modifiedCount === 1;
  }

  const result = await db.collection<UserDocument>("users").updateOne(
    {
      _id: user._id,
      mfaEnabled: true,
      $or: [
        { mfaLastCounter: { $exists: false } },
        { mfaLastCounter: { $lt: counter } },
      ],
    },
    { $set: { mfaLastCounter: counter, updatedAt: new Date() } },
  );
  return result.modifiedCount === 1;
}

export async function enableUserTotp(user: UserDocument, code: string, sessionVersion: number) {
  if (!user.mfaPendingSecretEncrypted) return false;
  const secret = decryptTotpSecret(user.mfaPendingSecretEncrypted);
  const counter = verifyTotp(secret, code);
  if (counter === null) return false;
  const recoveryCodes = generateTotpRecoveryCodes();
  const recoveryCodeHashes = recoveryCodes.map((recoveryCode) =>
    createHash("sha256").update(recoveryCode, "utf8").digest("hex"),
  );

  const db = await getMongoDb();
  const result = await db.collection<UserDocument>("users").updateOne(
    {
      _id: user._id,
      sessionVersion,
      mfaEnabled: { $ne: true },
      mfaPendingSecretEncrypted: user.mfaPendingSecretEncrypted,
    },
    {
      $set: {
        mfaEnabled: true,
        mfaSecretEncrypted: user.mfaPendingSecretEncrypted,
        mfaLastCounter: counter,
        mfaRecoveryCodeHashes: recoveryCodeHashes,
        updatedAt: new Date(),
      },
      $unset: { mfaPendingSecretEncrypted: "" },
      $inc: { sessionVersion: 1 },
    },
  );
  return result.modifiedCount === 1 ? recoveryCodes : false;
}

export async function disableUserTotp(user: UserDocument, code: string, sessionVersion: number) {
  if (!(await consumeUserTotp(user, code))) return false;
  const db = await getMongoDb();
  const result = await db.collection<UserDocument>("users").updateOne(
    { _id: user._id, sessionVersion, mfaEnabled: true },
    {
      $set: { updatedAt: new Date() },
      $unset: {
        mfaEnabled: "",
        mfaSecretEncrypted: "",
        mfaPendingSecretEncrypted: "",
        mfaLastCounter: "",
        mfaRecoveryCodeHashes: "",
      },
      $inc: { sessionVersion: 1 },
    },
  );
  return result.modifiedCount === 1;
}
