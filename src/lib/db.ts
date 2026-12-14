import { MongoClient, Db } from "mongodb";
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is missing. Add it to .env.local.");
const globalForMongo = globalThis as typeof globalThis & { mongoClientPromise?: Promise<MongoClient> };
const clientPromise = globalForMongo.mongoClientPromise ?? new MongoClient(uri).connect();
if (process.env.NODE_ENV !== "production") globalForMongo.mongoClientPromise = clientPromise;
export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  return client.db(process.env.MONGODB_DB || "onexnews");
}
