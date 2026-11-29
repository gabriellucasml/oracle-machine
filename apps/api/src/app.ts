import {
  COIN_LINES,
  ENGINE_VERSION,
  EngineError,
  MECHANICS,
  YARROW_LINES,
  hardwareEntropy,
  hashRitual,
  hexToBytes,
  isMechanicId,
  mixSeed,
  rejectionLimit,
  seedFingerprint,
  streamFromSeed,
  toHex,
  type MechanicId,
} from "@oracle/engine";
import cors from "@fastify/cors";
import Fastify, { type FastifyInstance } from "fastify";
import fs from "node:fs";
import path from "node:path";
import { ObjectId, type Db, type WithId } from "mongodb";
import { ZodError } from "zod";
import { composeCorpus } from "./corpus.js";
import { fetchEntropy } from "./entropy-source.js";
import {
  MAX_IMAGE_BYTES,
  declaredImageMime,
  imageMime,
  removeOwnedAsset,
  safeAssetFile,
  sniffImage,
  storeImage,
} from "./images.js";
import { answerFollowUp, interpretReading, testModel } from "./llm.js";
import { deckTitle, resolveCast, resolveClarify } from "./resolve.js";
import {
  CastBody,
  ClarifyBody,
  DuplicateBody,
  FollowUpBody,
  Key,
  MethodInput,
  MethodPatch,
  ObjectInput,
  ObjectPatch,
  RESERVED_SLUGS,
  SettingsBody,
  Slug,
} from "./schema.js";
import { openSeal, seal } from "./secrets.js";
import type { MethodDoc, ObjectDoc, ReadingDoc, SettingsDoc } from "./types.js";
import { snapOf } from "./types.js";

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

function publicReading(doc: WithId<ReadingDoc>, llmEnabled: boolean) {
  return {
    id: doc._id.toHexString(),
    createdAt: doc.createdAt.toISOString(),
    question: doc.question,
    title: doc.title,
    method: {
      slug: doc.methodSlug,
      name: doc.methodName,
      tradition: doc.tradition,
      presentation: doc.presentation,
      framing: doc.framing,
      corpus: doc.corpusKind,
    },
    spread: doc.spread,
    mechanic: doc.mechanic,
    reversals: doc.reversals,
    draws: doc.draws,
    figure: doc.figure,
    receipt: doc.receipt,
    corpusText: doc.corpusText,
    interpretation: doc.interpretation,
    followUps: (doc.followUps ?? []).map((turn) => ({
      role: turn.role,
      content: turn.content,
      at: turn.at.toISOString(),
      model: turn.model,
    })),
    llmEnabled,
  };
}

function keyHint(sealed: string | undefined): string | null {
  if (!sealed) return null;
  try {
    const plain = openSeal(sealed);
    if (plain.length < 4) return "saved";
    return `…${plain.slice(-4)}`;
  } catch {
    return "unreadable";
  }
}

function publicSettings(doc: SettingsDoc) {
  return {
    llm: {
      enabled: doc.llm.enabled,
      provider: doc.llm.provider,
      baseUrl: doc.llm.baseUrl,
      model: doc.llm.model,
      temperature: doc.llm.temperature,
      hasKey: Boolean(doc.llm.apiKeyEnc),
      keyHint: keyHint(doc.llm.apiKeyEnc),
    },
    entropy: doc.entropy,
  };
}

async function loadSettings(db: Db): Promise<SettingsDoc> {
  const collection = db.collection<SettingsDoc>("settings");
  const existing = await collection.findOne({ _id: "app" });
  if (existing) return existing;
  const created: SettingsDoc = {
    _id: "app",
    llm: {
      enabled: false,
      provider: "ollama",
      baseUrl: process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
      model: "llama3.2",
      temperature: 0.7,
    },
    entropy: { mode: "atmospheric", customUrl: "" },
  };
  await collection.insertOne(created);
  return created;
}

function readingId(value: string): ObjectId {
  if (!ObjectId.isValid(value)) throw new HttpError("That reading does not exist.", 404);
  return new ObjectId(value);
}

export function buildApp(db: Db): FastifyInstance {
  const app = Fastify({ logger: true });
  const methods = db.collection<MethodDoc>("methods");
  const objects = db.collection<ObjectDoc>("objects");
  const readings = db.collection<ReadingDoc>("readings");

  app.setErrorHandler((error, request, reply) => {
    const cause = error instanceof Error && "cause" in error ? error.cause : undefined;
    const zodError = error instanceof ZodError ? error : cause instanceof ZodError ? cause : null;
    if (zodError) {
      return reply.code(400).send({ error: zodError.issues[0]?.message ?? "Invalid request." });
    }
    if (error instanceof HttpError) return reply.code(error.status).send({ error: error.message });
    if (error instanceof EngineError) return reply.code(400).send({ error: error.message });
    const code = error instanceof Error && "code" in error ? String(error.code) : "";
    if (code === "FST_ERR_CTP_BODY_TOO_LARGE") {
      const image = String(request.headers["content-type"] ?? "").toLowerCase().startsWith("image/");
      return reply.code(413).send({ error: image ? "That image is larger than 4 MB." : "That request is too large." });
    }
    if (code === "FST_ERR_CTP_INVALID_MEDIA_TYPE" || code === "FST_ERR_CTP_INVALID_CONTENT_LENGTH") {
      return reply.code(415).send({ error: "Use a JPEG, PNG, WebP, or GIF." });
    }
    request.log.error(error);
    return reply.code(500).send({ error: "The machine failed on that request." });
  });

  app.addContentTypeParser(
    ["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/webp", "image/gif"],
    { parseAs: "buffer", bodyLimit: MAX_IMAGE_BYTES },
    (_request, body, done) => {
      done(null, body);
    },
  );

  app.register(cors, {
    origin: [/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/],
  });

  app.get("/api/health", async () => {
    await db.command({ ping: 1 });
    return { ok: true };
  });

  app.get("/api/engine", async () => ({
    version: ENGINE_VERSION,
    rejection: {
      tarot: { n: 78, space: 256, limit: rejectionLimit(78) },
      lenormand: { n: 36, space: 256, limit: rejectionLimit(36) },
    },
    yarrow: YARROW_LINES.map((line) => ({ ...line, total: 16 })),
    coins: COIN_LINES.map((line) => ({ ...line, total: 8 })),
    ifa: { bits: 8, principals: 16, figures: 256 },
    mechanics: MECHANICS,
  }));

  app.get("/api/methods", async () => {
    const rows = await methods.find({}, { projection: { _id: 0 } }).sort({ builtin: -1, name: 1 }).toArray();
    const counts = await objects
      .aggregate<{ _id: string; count: number }>([{ $group: { _id: "$methodSlug", count: { $sum: 1 } } }])
      .toArray();
    const bySlug = new Map(counts.map((row) => [row._id, row.count]));
    return { methods: rows.map((method) => ({ ...method, objectCount: bySlug.get(method.slug) ?? 0 })) };
  });

  app.get("/api/methods/:slug", async (request) => {
    const slugValue = Slug.parse((request.params as { slug: string }).slug);
    const method = await methods.findOne({ slug: slugValue }, { projection: { _id: 0 } });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    const objectCount = await objects.countDocuments({ methodSlug: slugValue });
    return { method: { ...method, objectCount } };
  });

  app.get("/api/methods/:slug/objects", async (request) => {
    const params = request.params as { slug: string };
    const query = request.query as { view?: string };
    const slug = Slug.parse(params.slug);
    const asked = query.view === "meji" || query.view === "all" ? query.view : "cards";
    const view = slug === "ifa" ? asked : "cards";
    const filter: Record<string, unknown> = { methodSlug: slug };
    if (view === "meji") filter["meta.meji"] = true;
    if (view === "cards") filter["meta.role"] = { $ne: "column" };
    const rows = await objects.find(filter, { projection: { _id: 0 } }).sort({ rank: 1, key: 1 }).toArray();
    return { objects: rows.map((object) => snapOf(object)) };
  });

  app.post("/api/methods", async (request, reply) => {
    const body = MethodInput.parse(request.body);
    if (RESERVED_SLUGS.has(body.slug)) throw new HttpError("That slug belongs to a built-in desk.", 409);
    if (await methods.findOne({ slug: body.slug })) throw new HttpError("A desk with that slug already exists.", 409);
    const ids = new Set<string>();
    for (const spread of body.spreads) {
      if (ids.has(spread.id)) throw new HttpError("Spread ids must be unique.");
      ids.add(spread.id);
    }
    const keys = new Set<string>();
    for (const object of body.objects) {
      if (keys.has(object.key)) throw new HttpError("Object keys must be unique.");
      keys.add(object.key);
    }
    if (body.mechanic === "binary-figure") {
      const bits = body.bits ?? 8;
      const group = body.group ?? 1;
      if (bits % group !== 0) throw new HttpError("The group size has to divide the number of bits.");
    }
    const largest = Math.max(...body.spreads.map((spread) => spread.positions.length));
    if (body.mechanic === "fisher-yates" && body.objects.length < largest) {
      throw new HttpError("A shuffled deck needs at least as many objects as the largest spread deals.");
    }
    const method: MethodDoc = {
      slug: body.slug,
      name: body.name,
      tradition: "custom",
      summary: body.summary,
      framing: body.framing,
      builtin: false,
      presentation: body.presentation,
      mechanic: body.mechanic,
      allowedMechanics: body.mechanic === "yarrow-stalk" || body.mechanic === "three-coin"
        ? ["yarrow-stalk", "three-coin"]
        : [body.mechanic],
      reversals: { supported: body.reversals, defaultOn: body.reversals },
      spreads: body.spreads,
      params: { bits: body.bits, group: body.group, naming: "objects" },
      corpus: "full",
    };
    await methods.insertOne(method);
    if (body.objects.length) {
      await objects.insertMany(
        body.objects.map((object, index) => ({
          methodSlug: body.slug,
          key: object.key,
          name: object.name,
          keywords: object.keywords,
          text: object.text,
          reversedText: object.reversedText,
          weight: object.weight,
          rank: object.rank ?? index,
          meta: object.bits ? { bits: object.bits } : {},
          assets: object.imageUrl ? { imageUrl: object.imageUrl } : {},
        })),
      );
    }
    return reply.code(201).send({ slug: body.slug });
  });

  app.put("/api/methods/:slug", async (request) => {
    const slug = Slug.parse((request.params as { slug: string }).slug);
    const body = MethodPatch.parse(request.body);
    const method = await methods.findOne({ slug });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    const update: Partial<MethodDoc> = {
      name: body.name,
      summary: body.summary,
      framing: body.framing,
    };
    if (!method.builtin) {
      if (body.mechanic) {
        update.mechanic = body.mechanic;
        update.allowedMechanics = body.mechanic === "yarrow-stalk" || body.mechanic === "three-coin"
          ? ["yarrow-stalk", "three-coin"]
          : [body.mechanic];
      }
      if (body.presentation) update.presentation = body.presentation;
      if (body.reversals !== undefined) update.reversals = { supported: body.reversals, defaultOn: body.reversals };
      if (body.spreads) update.spreads = body.spreads;
      if (body.bits !== undefined || body.group !== undefined) {
        update.params = { ...method.params, bits: body.bits ?? method.params.bits, group: body.group ?? method.params.group };
      }
    }
    await methods.updateOne({ slug }, { $set: update });
    return { ok: true };
  });

  app.delete("/api/methods/:slug", async (request) => {
    const slug = Slug.parse((request.params as { slug: string }).slug);
    const method = await methods.findOne({ slug });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    if (method.builtin) throw new HttpError("Built-in desks stay. Duplicate one if you want a variant.", 403);
    const rows = await objects.find({ methodSlug: slug }, { projection: { "assets.imageUrl": 1 } }).toArray();
    await methods.deleteOne({ slug });
    await objects.deleteMany({ methodSlug: slug });
    for (const row of rows) removeOwnedAsset(row.assets?.imageUrl);
    return { ok: true };
  });

  app.post("/api/methods/:slug/duplicate", async (request, reply) => {
    const slug = Slug.parse((request.params as { slug: string }).slug);
    const body = DuplicateBody.parse(request.body);
    if (RESERVED_SLUGS.has(body.slug)) throw new HttpError("That slug belongs to a built-in desk.", 409);
    const source = await methods.findOne({ slug });
    if (!source) throw new HttpError("That desk does not exist.", 404);
    if (await methods.findOne({ slug: body.slug })) throw new HttpError("A desk with that slug already exists.", 409);
    const { _id: _ignored, ...rest } = source as WithId<MethodDoc>;
    void _ignored;
    await methods.insertOne({ ...rest, slug: body.slug, name: body.name, builtin: false, sourceSlug: source.slug });
    const rows = await objects.find({ methodSlug: slug }).toArray();
    if (rows.length) {
      await objects.insertMany(
        rows.map((object) => {
          const { _id: _objectId, ...fields } = object;
          void _objectId;
          return { ...fields, methodSlug: body.slug };
        }),
      );
    }
    return reply.code(201).send({ slug: body.slug });
  });

  app.post("/api/methods/:slug/objects", async (request, reply) => {
    const slug = Slug.parse((request.params as { slug: string }).slug);
    const body = ObjectInput.parse(request.body);
    const method = await methods.findOne({ slug });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    if (method.builtin) throw new HttpError("Built-in desks keep their objects. Duplicate the desk to add more.", 403);
    if (await objects.findOne({ methodSlug: slug, key: body.key })) {
      throw new HttpError("An object with that key is already filed.", 409);
    }
    const count = await objects.countDocuments({ methodSlug: slug });
    await objects.insertOne({
      methodSlug: slug,
      key: body.key,
      name: body.name,
      keywords: body.keywords,
      text: body.text,
      reversedText: body.reversedText,
      weight: body.weight,
      rank: body.rank ?? count,
      meta: body.bits ? { bits: body.bits } : {},
      assets: body.imageUrl ? { imageUrl: body.imageUrl } : {},
    });
    return reply.code(201).send({ key: body.key });
  });

  app.put("/api/methods/:slug/objects/:key", async (request) => {
    const params = request.params as { slug: string; key: string };
    const slug = Slug.parse(params.slug);
    const key = Key.parse(params.key);
    const body = ObjectPatch.parse(request.body);
    const method = await methods.findOne({ slug });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    const existing = await objects.findOne({ methodSlug: slug, key });
    if (!existing) throw new HttpError("That object is not in this desk.", 404);
    const nextImage = body.imageUrl ?? "";
    const update: Partial<ObjectDoc> = {
      name: body.name,
      keywords: body.keywords,
      text: body.text,
      reversedText: body.reversedText,
      assets: nextImage ? { imageUrl: nextImage } : {},
    };
    if (!method.builtin) {
      if (body.weight !== undefined) update.weight = body.weight;
      if (body.bits) update.meta = { ...existing.meta, bits: body.bits };
    }
    await objects.updateOne({ methodSlug: slug, key }, { $set: update });
    const previousImage = existing.assets?.imageUrl;
    if (previousImage && previousImage !== nextImage) removeOwnedAsset(previousImage);
    return { ok: true };
  });

  app.post("/api/methods/:slug/objects/:key/image", async (request) => {
    const params = request.params as { slug: string; key: string };
    const slug = Slug.parse(params.slug);
    const key = Key.parse(params.key);
    const method = await methods.findOne({ slug });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    const existing = await objects.findOne({ methodSlug: slug, key });
    if (!existing) throw new HttpError("That object is not in this desk.", 404);
    const bytes = request.body;
    if (!Buffer.isBuffer(bytes) || bytes.length === 0) throw new HttpError("Send an image file.", 400);
    const sniffed = sniffImage(bytes);
    const declared = declaredImageMime(request.headers["content-type"]);
    if (!sniffed || declared !== sniffed.mime) throw new HttpError("Use a JPEG, PNG, WebP, or GIF.", 415);
    try {
      return storeImage(bytes);
    } catch (error) {
      request.log.error(error);
      throw new HttpError("The image was not stored.", 500);
    }
  });

  app.get("/api/assets/:name", async (request, reply) => {
    const name = (request.params as { name: string }).name;
    const file = safeAssetFile(name);
    if (!file || !fs.existsSync(file)) throw new HttpError("That image does not exist.", 404);
    const mime = imageMime(path.extname(file).slice(1));
    if (!mime) throw new HttpError("That image does not exist.", 404);
    return reply
      .type(mime)
      .header("x-content-type-options", "nosniff")
      .header("cache-control", "private, max-age=86400")
      .send(fs.createReadStream(file));
  });

  app.delete("/api/methods/:slug/objects/:key", async (request) => {
    const params = request.params as { slug: string; key: string };
    const slug = Slug.parse(params.slug);
    const key = Key.parse(params.key);
    const method = await methods.findOne({ slug });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    if (method.builtin) throw new HttpError("Built-in objects stay. You can revise their text.", 403);
    const existing = await objects.findOne({ methodSlug: slug, key });
    if (!existing) throw new HttpError("That object is not in this desk.", 404);
    await objects.deleteOne({ methodSlug: slug, key });
    removeOwnedAsset(existing.assets?.imageUrl);
    return { ok: true };
  });

  app.post("/api/cast", async (request, reply) => {
    const body = CastBody.parse(request.body);
    const method = await methods.findOne({ slug: body.methodSlug });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    const spread = method.spreads.find((item) => item.id === body.spreadId);
    if (!spread) throw new HttpError("That spread is not on this desk.");
    const requested = body.mechanic ?? method.mechanic;
    if (!isMechanicId(requested) || !method.allowedMechanics.includes(requested)) {
      throw new HttpError("That casting method is not used by this desk.");
    }
    const mechanic: MechanicId = requested;
    const reversals = method.reversals.supported ? (body.reversals ?? method.reversals.defaultOn) : false;
    const population = await objects.find({ methodSlug: method.slug }).toArray();
    const settings = await loadSettings(db);
    const [remote, hardware] = await Promise.all([fetchEntropy(settings), Promise.resolve(hardwareEntropy())]);
    const ritualHash = hashRitual(body.ritual);
    const seed = mixSeed({
      remote: remote.bytes,
      hardware,
      ritualHash,
      browser: body.clientEntropy ? hexToBytes(body.clientEntropy) : null,
    });
    const stream = streamFromSeed(seed);
    const resolved = resolveCast(method, population, stream, { spread, mechanic, reversals });
    const question = body.question.trim();
    const corpusText = composeCorpus({
      methodName: method.name,
      tradition: method.tradition,
      question,
      spread,
      draws: resolved.draws,
      figure: resolved.figure,
    });
    const doc: ReadingDoc = {
      createdAt: new Date(),
      question,
      title: resolved.title,
      methodSlug: method.slug,
      methodName: method.name,
      tradition: method.tradition,
      presentation: method.presentation,
      framing: method.framing,
      corpusKind: method.corpus,
      spread,
      mechanic,
      reversals,
      draws: resolved.draws,
      figure: resolved.figure,
      receipt: {
        remote: remote.remote,
        hardware: body.clientEntropy ? "os+browser" : "os",
        ritualSamples: body.ritual.length,
        ritualHash: toHex(ritualHash),
        fingerprint: seedFingerprint(seed),
        rejected: stream.rejected,
      },
      corpusText,
      interpretation: null,
      followUps: [],
    };
    const inserted = await readings.insertOne(doc);
    return reply.code(201).send(publicReading({ ...doc, _id: inserted.insertedId }, settings.llm.enabled));
  });

  app.post("/api/readings/:id/clarify", async (request) => {
    const id = readingId((request.params as { id: string }).id);
    const body = ClarifyBody.parse(request.body);
    const reading = await readings.findOne({ _id: id });
    if (!reading) throw new HttpError("That reading does not exist.", 404);
    if (reading.mechanic !== "fisher-yates") {
      throw new HttpError("Clarifiers are only drawn from a shuffled deck.");
    }
    if (reading.figure) throw new HttpError("This cast does not leave a deck to clarify from.");
    const method = await methods.findOne({ slug: reading.methodSlug });
    if (!method) throw new HttpError("That desk does not exist.", 404);
    const population = await objects.find({ methodSlug: method.slug }).toArray();
    const settings = await loadSettings(db);
    const [remote, hardware] = await Promise.all([fetchEntropy(settings), Promise.resolve(hardwareEntropy())]);
    const ritualHash = hashRitual(body.ritual);
    const seed = mixSeed({
      remote: remote.bytes,
      hardware,
      ritualHash,
      browser: body.clientEntropy ? hexToBytes(body.clientEntropy) : null,
    });
    const stream = streamFromSeed(seed);
    let added;
    try {
      added = resolveClarify(population, stream, reading.draws, body.count, reading.reversals);
    } catch (error) {
      if (error instanceof EngineError) throw new HttpError(error.message);
      throw error;
    }
    const draws = [...reading.draws, ...added];
    const corpusText = composeCorpus({
      methodName: reading.methodName,
      tradition: reading.tradition,
      question: reading.question,
      spread: reading.spread,
      draws,
      figure: reading.figure,
    });
    const title = deckTitle(draws);
    await readings.updateOne(
      { _id: id },
      {
        $set: {
          draws,
          corpusText,
          title,
          interpretation: null,
        },
      },
    );
    const next = await readings.findOne({ _id: id });
    if (!next) throw new HttpError("That reading does not exist.", 404);
    return publicReading(next, settings.llm.enabled);
  });

  app.post("/api/readings/:id/follow-up", async (request) => {
    const id = readingId((request.params as { id: string }).id);
    const body = FollowUpBody.parse(request.body);
    const reading = await readings.findOne({ _id: id });
    if (!reading) throw new HttpError("That reading does not exist.", 404);
    const settings = await loadSettings(db);
    try {
      const { followUps } = await answerFollowUp(reading, settings, body.question);
      await readings.updateOne({ _id: id }, { $set: { followUps } });
      return {
        followUps: followUps.map((turn) => ({
          role: turn.role,
          content: turn.content,
          at: turn.at.toISOString(),
          model: turn.model,
        })),
        llmEnabled: settings.llm.enabled,
      };
    } catch (error) {
      throw new HttpError(error instanceof Error ? error.message : "The model could not answer.", 502);
    }
  });

  app.get("/api/readings", async () => {
    const rows = await readings
      .find({}, { projection: { question: 1, title: 1, methodName: 1, methodSlug: 1, createdAt: 1, mechanic: 1 } })
      .sort({ createdAt: -1 })
      .limit(24)
      .toArray();
    return {
      readings: rows.map((row) => ({
        id: row._id.toHexString(),
        createdAt: row.createdAt.toISOString(),
        question: row.question,
        title: row.title,
        methodName: row.methodName,
        methodSlug: row.methodSlug,
        mechanic: row.mechanic,
      })),
    };
  });

  app.get("/api/readings/:id", async (request) => {
    const id = readingId((request.params as { id: string }).id);
    const reading = await readings.findOne({ _id: id });
    if (!reading) throw new HttpError("That reading does not exist.", 404);
    const settings = await loadSettings(db);
    return publicReading(reading, settings.llm.enabled);
  });

  app.post("/api/readings/:id/interpret", async (request) => {
    const id = readingId((request.params as { id: string }).id);
    const force = Boolean((request.body as { force?: boolean } | null)?.force);
    const reading = await readings.findOne({ _id: id });
    if (!reading) throw new HttpError("That reading does not exist.", 404);
    const settings = await loadSettings(db);
    const interpretation = await interpretReading(reading, settings, force);
    await readings.updateOne(
      { _id: id },
      { $set: force ? { interpretation, followUps: [] } : { interpretation } },
    );
    return { interpretation, llmEnabled: settings.llm.enabled };
  });

  app.get("/api/settings", async () => publicSettings(await loadSettings(db)));

  app.put("/api/settings", async (request) => {
    const body = SettingsBody.parse(request.body);
    if (body.entropy.mode === "custom" && !body.entropy.customUrl) {
      throw new HttpError("A custom entropy source needs a URL.");
    }
    const current = await loadSettings(db);
    const next: SettingsDoc = {
      _id: "app",
      llm: {
        enabled: body.llm.enabled,
        provider: body.llm.provider,
        baseUrl: body.llm.baseUrl,
        model: body.llm.model,
        temperature: body.llm.temperature,
        apiKeyEnc: body.clearKey ? undefined : current.llm.apiKeyEnc,
      },
      entropy: body.entropy,
    };
    if (body.llm.apiKey && body.llm.apiKey.trim()) next.llm.apiKeyEnc = seal(body.llm.apiKey.trim());
    await db.collection<SettingsDoc>("settings").replaceOne({ _id: "app" }, next, { upsert: true });
    return publicSettings(next);
  });

  app.post("/api/settings/test", async () => {
    const settings = await loadSettings(db);
    if (!settings.llm.enabled) throw new HttpError("Turn the model on before testing it.");
    try {
      const replyText = await testModel(settings);
      return { ok: true, message: replyText.slice(0, 240) };
    } catch (error) {
      const message = error instanceof Error ? error.message : "The model could not be reached.";
      return { ok: false, message: message.slice(0, 240) };
    }
  });

  return app;
}
