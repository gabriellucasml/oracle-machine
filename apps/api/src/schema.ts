import { z } from "zod";

export const Slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a short lowercase slug.");

export const Key = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{0,60}$/, "Use a lowercase key.");

const Position = z.object({
  name: z.string().trim().min(1).max(80),
  prompt: z.string().trim().max(240).default(""),
});

const Spread = z.object({
  id: Slug,
  name: z.string().trim().min(1).max(80),
  summary: z.string().trim().max(400).default(""),
  positions: z.array(Position).min(1).max(16),
});

/** An empty value, an http(s) URL, a raster data URL, or a site path with an image extension. */
export function isSafeImageReference(value: string): boolean {
  if (value === "") return true;
  if (/^https?:\/\//i.test(value)) return true;
  if (/^data:image\/(?:jpeg|png|gif|webp);/i.test(value)) return true;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("..") || value.includes("\0")) {
    return false;
  }
  return /^\/(?:[A-Za-z0-9._-]+\/)*[A-Za-z0-9._-]+\.(?:jpe?g|png|gif|webp)$/.test(value);
}

const imageUrl = z
  .string()
  .max(2000)
  .refine(isSafeImageReference, "Use an http(s) image, a data image, or an image on this desk.")
  .optional();

export const ObjectInput = z.object({
  key: Key,
  name: z.string().trim().min(1).max(120),
  keywords: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
  text: z.string().max(8000).default(""),
  reversedText: z.string().max(8000).default(""),
  weight: z.number().int().min(0).max(10000).default(1),
  rank: z.number().int().min(0).max(100000).optional(),
  bits: z.string().regex(/^[01]{1,16}$/).optional(),
  imageUrl,
});

export const MethodInput = z.object({
  slug: Slug,
  name: z.string().trim().min(1).max(80),
  summary: z.string().trim().max(400).default(""),
  framing: z.string().trim().max(4000).default(""),
  mechanic: z.enum(["fisher-yates", "weighted-repeat", "yarrow-stalk", "three-coin", "binary-figure"]),
  presentation: z.enum(["tarot", "lenormand", "hexagram", "odu", "text", "image"]).default("text"),
  reversals: z.boolean().default(false),
  bits: z.number().int().min(1).max(16).optional(),
  group: z.number().int().min(1).max(16).optional(),
  spreads: z.array(Spread).min(1).max(8),
  objects: z.array(ObjectInput).max(512).default([]),
});

export const MethodPatch = z.object({
  name: z.string().trim().min(1).max(80),
  summary: z.string().trim().max(400).default(""),
  framing: z.string().trim().max(4000).default(""),
  mechanic: z.enum(["fisher-yates", "weighted-repeat", "yarrow-stalk", "three-coin", "binary-figure"]).optional(),
  presentation: z.enum(["tarot", "lenormand", "hexagram", "odu", "text", "image"]).optional(),
  reversals: z.boolean().optional(),
  bits: z.number().int().min(1).max(16).optional(),
  group: z.number().int().min(1).max(16).optional(),
  spreads: z.array(Spread).min(1).max(8).optional(),
});

export const ObjectPatch = z.object({
  name: z.string().trim().min(1).max(120),
  keywords: z.array(z.string().trim().min(1).max(40)).max(8),
  text: z.string().max(8000),
  reversedText: z.string().max(8000).default(""),
  weight: z.number().int().min(0).max(10000).optional(),
  bits: z.string().regex(/^[01]{1,16}$/).optional(),
  imageUrl,
});

export const DuplicateBody = z.object({
  slug: Slug,
  name: z.string().trim().min(1).max(80),
});

const RitualSamples = z
  .array(
    z.object({
      type: z.string().min(1).max(24),
      t: z.number().finite(),
      x: z.number().finite().optional(),
      y: z.number().finite().optional(),
    }),
  )
  .min(8, "The gesture needs at least eight samples.")
  .max(800);

export const CastBody = z.object({
  methodSlug: Slug,
  spreadId: z.string().min(1).max(40),
  question: z.string().max(500).optional().default(""),
  mechanic: z.enum(["fisher-yates", "weighted-repeat", "yarrow-stalk", "three-coin", "binary-figure"]).optional(),
  reversals: z.boolean().optional(),
  ritual: RitualSamples,
  clientEntropy: z.string().regex(/^[0-9a-fA-F]{32,128}$/).optional(),
});

export const ClarifyBody = z.object({
  count: z.number().int().min(1).max(3).optional().default(1),
  ritual: RitualSamples,
  clientEntropy: z.string().regex(/^[0-9a-fA-F]{32,128}$/).optional(),
});

export const FollowUpBody = z.object({
  question: z.string().trim().min(1).max(800),
});

export const SettingsBody = z.object({
  llm: z.object({
    enabled: z.boolean(),
    provider: z.enum(["ollama", "openai"]),
    baseUrl: z.string().trim().url(),
    model: z.string().trim().min(1).max(120),
    temperature: z.number().min(0).max(1.5),
    apiKey: z.string().max(400).optional(),
  }),
  entropy: z.object({
    mode: z.enum(["atmospheric", "off", "custom"]),
    customUrl: z.string().trim().max(500).default(""),
  }),
  clearKey: z.boolean().optional(),
});

export const RESERVED_SLUGS = new Set(["rws-tarot", "lenormand", "iching", "ifa"]);
