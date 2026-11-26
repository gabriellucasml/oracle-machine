import { MongoClient } from "mongodb";
import { seedBuiltins } from "./seed/run.js";

const url = process.env.MONGO_URL ?? "mongodb://127.0.0.1:27017/oracle";
const client = new MongoClient(url);
await client.connect();
const result = await seedBuiltins(client.db(), true);
console.log(`Reseeded built-in desks (${result.objects} objects).`);
await client.close();
