import { MongoClient, type Db } from "mongodb";
import { requiredEnv } from "@/lib/auth/config";

type MongoGlobal = typeof globalThis & {
  fileForgeMongoClient?: Promise<MongoClient>;
  fileForgeMongoIndexes?: Promise<void>;
};

const globalForMongo = globalThis as MongoGlobal;

async function createIndexes(db: Db) {
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("users").createIndex({ createdAt: -1, _id: -1 }),
    db.collection("accounts").createIndex(
      { provider: 1, providerAccountId: 1 },
      { unique: true },
    ),
    db.collection("auth_tokens").createIndex({ purpose: 1, tokenHash: 1 }, { unique: true }),
    db.collection("auth_tokens").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("auth_rate_limits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("admin_audit_logs").createIndex({ createdAt: -1 }),
    db.collection("admin_audit_logs").createIndex({ actorUserId: 1, createdAt: -1 }),
    db.collection("contact_messages").createIndex({ status: 1, createdAt: -1, _id: -1 }),
    db.collection("contact_messages").createIndex({ createdAt: -1, _id: -1 }),
    db.collection("service_usage").createIndex({ service: 1, date: 1 }, { unique: true }),
    db.collection("service_usage").createIndex({ date: 1, service: 1 }),
    db.collection("service_usage").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

export async function getMongoDb(): Promise<Db> {
  if (!globalForMongo.fileForgeMongoClient) {
    const client = new MongoClient(requiredEnv("MONGODB_URI"), {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
    globalForMongo.fileForgeMongoClient = client
      .connect()
      .then((connectedClient) => {
        console.info("MongoDB connected.");
        return connectedClient;
      })
      .catch((error: unknown) => {
        console.error(
          "MongoDB connection failed:",
          error instanceof Error ? error.name : "UnknownError",
        );
        globalForMongo.fileForgeMongoClient = undefined;
        throw error;
      });
  }

  const client = await globalForMongo.fileForgeMongoClient;
  const db = client.db(process.env.MONGODB_DB?.trim() || undefined);
  if (!globalForMongo.fileForgeMongoIndexes) {
    globalForMongo.fileForgeMongoIndexes = createIndexes(db).catch((error: unknown) => {
      globalForMongo.fileForgeMongoIndexes = undefined;
      throw error;
    });
  }
  await globalForMongo.fileForgeMongoIndexes;
  return db;
}
