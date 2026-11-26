import { MongoClient, type Db } from "mongodb";

export async function connectMongo(url: string): Promise<{ client: MongoClient; db: Db }> {
  const client = new MongoClient(url);
  let lastError: unknown;
  for (let attempt = 1; attempt <= 30; attempt++) {
    try {
      await client.connect();
      await client.db().command({ ping: 1 });
      const db = client.db();
      await db.collection("methods").createIndex({ slug: 1 }, { unique: true });
      await db.collection("objects").createIndex({ methodSlug: 1, key: 1 }, { unique: true });
      await db.collection("objects").createIndex({ methodSlug: 1, rank: 1 });
      await db.collection("readings").createIndex({ createdAt: -1 });
      return { client, db };
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw lastError;
}
