import type { Db } from "mongodb";
import { buildCorpus } from "./build.js";
import type { MethodDoc, ObjectDoc } from "../types.js";

const BUILTIN_SLUGS = ["rws-tarot", "lenormand", "iching", "ifa"];

export async function seedBuiltins(db: Db, force = false): Promise<{ seeded: boolean; objects: number }> {
  const methods = db.collection<MethodDoc>("methods");
  const objects = db.collection<ObjectDoc>("objects");
  const existing = await methods.countDocuments({ slug: { $in: BUILTIN_SLUGS } });
  if (existing && !force) return { seeded: false, objects: 0 };
  await methods.deleteMany({ slug: { $in: BUILTIN_SLUGS } });
  await objects.deleteMany({ methodSlug: { $in: BUILTIN_SLUGS } });
  const corpus = buildCorpus();
  await methods.insertMany(corpus.methods);
  await objects.insertMany(corpus.objects);
  return { seeded: true, objects: corpus.objects.length };
}
