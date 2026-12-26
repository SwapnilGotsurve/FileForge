import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { ObjectId, MongoClient } from "mongodb";
import bcrypt from "bcryptjs";

for (const envFile of [".env.local", ".env"]) {
  if (existsSync(envFile)) process.loadEnvFile(envFile);
}

async function seedAuthUser() {
  const databaseName = process.argv[2];
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed authentication data in production.");
  }
  if (databaseName !== "fileforge_dev") {
    throw new Error("The seed command only permits the fileforge_dev database.");
  }

  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) throw new Error("MONGODB_URI is required.");
  if (!process.env.AUTH_SECRET?.trim()) throw new Error("AUTH_SECRET is required.");

  const email = "fileforge-test@fileforge.test";
  const password = `Aa7-${randomBytes(24).toString("base64url")}`;
  const now = new Date();
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });

  try {
    await client.connect();
    const db = client.db(databaseName);
    await db.command({ ping: 1 });
    console.info(`MongoDB connected to ${databaseName}.`);

    const users = db.collection("users");
    await users.createIndex({ email: 1 }, { unique: true });
    await users.updateOne(
      { email },
      {
        $set: {
          email,
          name: "FileForge Development Test User",
          image: null,
          emailVerified: now,
          passwordHash: await bcrypt.hash(password, 12),
          role: "user",
          sessionVersion: 0,
          isDisabled: false,
          mfaEnabled: false,
          updatedAt: now,
        },
        $setOnInsert: {
          _id: new ObjectId(),
          createdAt: now,
        },
        $unset: {
          mfaSecretEncrypted: "",
          mfaPendingSecretEncrypted: "",
          mfaLastCounter: "",
          mfaRecoveryCodeHashes: "",
        },
      },
      { upsert: true },
    );

    console.info("Seeded one verified development test account.");
    console.info(`Test login email: ${email}`);
    console.info(`Test login password: ${password}`);
  } finally {
    await client.close();
  }
}

seedAuthUser().catch((error) => {
  const message =
    error instanceof Error && error.name.startsWith("Mongo")
      ? error.name
      : error instanceof Error
        ? error.message
        : "Unknown error";
  console.error("Development auth seed failed:", message);
  process.exitCode = 1;
});
