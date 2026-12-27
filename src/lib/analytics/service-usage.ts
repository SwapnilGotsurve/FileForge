import { getMongoDb } from "@/lib/mongodb";

export type ServiceUsageDocument = {
  service: string;
  date: string;
  count: number;
  expiresAt: Date;
};

export async function recordServiceUsage(service: string, now = new Date()) {
  const date = now.toISOString().slice(0, 10);
  const expiresAt = new Date(`${date}T00:00:00.000Z`);
  expiresAt.setUTCDate(expiresAt.getUTCDate() + 365);
  const db = await getMongoDb();
  const collection = db.collection<ServiceUsageDocument>("service_usage");
  const filter = { service, date };

  try {
    await collection.updateOne(
      filter,
      {
        $inc: { count: 1 },
        $setOnInsert: { expiresAt },
      },
      { upsert: true },
    );
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    ) {
      await collection.updateOne(filter, { $inc: { count: 1 } });
      return;
    }
    throw error;
  }
}
