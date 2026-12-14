import { MongoClient, Db } from "mongodb";
const globalForMongo = globalThis as typeof globalThis & { mongoClient?: MongoClient };
function getMongoUri(): string {
 const uri=process.env.MONGODB_URI?.trim();
 if(!uri) throw new Error("MONGODB_URI is missing. Add your real MongoDB Atlas connection string to .env.local.");
 if(uri.includes("YOUR_CLUSTER")||uri.includes("YOUR_USER")||uri.includes("YOUR_PASSWORD")) throw new Error("MONGODB_URI still contains example placeholders. Replace YOUR_CLUSTER, YOUR_USER and YOUR_PASSWORD with your MongoDB Atlas values.");
 return uri;
}
export async function getDb():Promise<Db>{
 const client=globalForMongo.mongoClient??new MongoClient(getMongoUri(),{serverSelectionTimeoutMS:8000,connectTimeoutMS:8000});
 globalForMongo.mongoClient=client;
 await client.connect();
 return client.db(process.env.MONGODB_DB||"onexnews");
}
