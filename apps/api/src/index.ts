import { connectMongo } from "./db.js";
import { buildApp } from "./app.js";
import { seedBuiltins } from "./seed/run.js";

const port = Number(process.env.PORT ?? 8787);
const mongoUrl = process.env.MONGO_URL ?? "mongodb://127.0.0.1:27017/oracle";
const { db } = await connectMongo(mongoUrl);
const seeded = await seedBuiltins(db, process.env.RESEED_BUILTINS === "true");
const app = buildApp(db);
if (seeded.seeded) app.log.info({ objects: seeded.objects }, "seeded built-in desks");
await app.listen({ port, host: "0.0.0.0" });
