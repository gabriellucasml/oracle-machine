import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

const KINDS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
} as const;

export type ImageKind = keyof typeof KINDS;

const ASSET_NAME = /^[a-f0-9]{32}\.(?:jpg|png|webp|gif)$/;
const OWNED_URL = /^\/api\/assets\/([a-f0-9]{32}\.(?:jpg|png|webp|gif))$/;

export function dataDir(): string {
  const fromEnv = process.env.ORACLE_DATA?.trim();
  if (fromEnv) return fromEnv;
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../data");
}

export function assetsDir(): string {
  return path.join(dataDir(), "assets");
}

export function declaredImageMime(header: string | undefined): string {
  const raw = (header ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  if (raw === "image/jpg" || raw === "image/pjpeg") return "image/jpeg";
  return raw;
}

export function sniffImage(bytes: Buffer): { mime: ImageKind; ext: (typeof KINDS)[ImageKind] } | null {
  if (bytes.length < 12 || bytes.length > MAX_IMAGE_BYTES) return null;
  if (isJpeg(bytes)) return { mime: "image/jpeg", ext: "jpg" };
  if (isPng(bytes)) return { mime: "image/png", ext: "png" };
  if (isGif(bytes)) return { mime: "image/gif", ext: "gif" };
  if (isWebp(bytes)) return { mime: "image/webp", ext: "webp" };
  return null;
}

export function storeImage(bytes: Buffer): { imageUrl: string } {
  const sniffed = sniffImage(bytes);
  if (!sniffed) throw new Error("Not an allowed image.");
  const dir = assetsDir();
  fs.mkdirSync(dir, { recursive: true });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const filename = `${randomBytes(16).toString("hex")}.${sniffed.ext}`;
    const file = path.join(dir, filename);
    try {
      fs.writeFileSync(file, bytes, { mode: 0o644, flag: "wx" });
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
      if (code === "EEXIST") continue;
      throw error;
    }
    const stored = safeAssetFile(filename);
    if (!stored) {
      fs.rmSync(file, { force: true });
      throw new Error("The image path was refused.");
    }
    return { imageUrl: `/api/assets/${filename}` };
  }
  throw new Error("The image was not stored.");
}

export function ownedAssetName(imageUrl: string | undefined): string | null {
  if (!imageUrl) return null;
  return imageUrl.match(OWNED_URL)?.[1] ?? null;
}

export function removeOwnedAsset(imageUrl: string | undefined): void {
  const name = ownedAssetName(imageUrl);
  if (!name) return;
  const file = safeAssetFile(name);
  if (!file) return;
  fs.rmSync(file, { force: true });
}

/** A stored upload, or null when the name could leave the assets directory. */
export function safeAssetFile(name: string): string | null {
  if (!ASSET_NAME.test(name)) return null;
  const root = path.resolve(assetsDir());
  const resolved = path.resolve(root, name);
  const relative = path.relative(root, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative)) return null;
  return resolved;
}

export function imageMime(ext: string): ImageKind | null {
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "gif") return "image/gif";
  return null;
}

function isJpeg(bytes: Buffer): boolean {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return false;
  return bytes.includes(Buffer.from([0xff, 0xd9]));
}

function isPng(bytes: Buffer): boolean {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!bytes.subarray(0, 8).equals(signature)) return false;
  const iend = Buffer.from([0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
  return bytes.subarray(Math.max(0, bytes.length - 24)).includes(iend);
}

function isGif(bytes: Buffer): boolean {
  const head = bytes.subarray(0, 6).toString("ascii");
  if (head !== "GIF87a" && head !== "GIF89a") return false;
  return bytes[bytes.length - 1] === 0x3b || (bytes[bytes.length - 2] === 0x3b && bytes[bytes.length - 1] === 0x0a);
}

function isWebp(bytes: Buffer): boolean {
  if (bytes.subarray(0, 4).toString("ascii") !== "RIFF") return false;
  if (bytes.subarray(8, 12).toString("ascii") !== "WEBP") return false;
  const size = bytes.readUInt32LE(4);
  return size >= 12 && size + 8 <= bytes.length;
}
