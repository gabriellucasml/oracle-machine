import { createHash } from "node:crypto";

export class EngineError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EngineError";
  }
}

export type Bytes = Uint8Array<ArrayBufferLike>;

export function sha256(data: Uint8Array | string): Bytes {
  const hash = createHash("sha256");
  hash.update(typeof data === "string" ? Buffer.from(data, "utf8") : Buffer.from(data));
  const digest = hash.digest();
  const out = new Uint8Array(digest.byteLength);
  out.set(digest);
  return out;
}

export function concatBytes(parts: Bytes[]): Bytes {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function xorBytes(left: Bytes, right: Bytes): Bytes {
  if (left.length !== right.length) {
    throw new EngineError("XOR inputs must be the same length.");
  }
  const out = new Uint8Array(left.length);
  for (let i = 0; i < left.length; i++) out[i] = left[i]! ^ right[i]!;
  return out;
}

/**
 * Bring a buffer to 32 bytes without tiling it.
 * An exact 32-byte buffer is copied raw so it can be XORed as itself.
 * Any other length is passed through SHA-256, so a short or long source
 * still contributes as a whole instead of being repeated.
 */
export function fit32(bytes: Bytes | null | undefined): Bytes {
  if (!bytes || bytes.length === 0) return new Uint8Array(32);
  if (bytes.length === 32) return bytes.slice();
  return sha256(bytes);
}

export function toHex(bytes: Bytes): string {
  return Buffer.from(bytes).toString("hex");
}

export function hexToBytes(hex: string): Bytes {
  if (!/^[0-9a-fA-F]+$/.test(hex) || hex.length % 2 !== 0) {
    throw new EngineError("Hex bytes are malformed.");
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function parseEntropyPayload(body: string): Bytes | null {
  const trimmed = body.trim();
  if (!trimmed || trimmed.startsWith("Error:") || trimmed.startsWith("<")) return null;

  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const json = JSON.parse(trimmed) as { data?: unknown } | unknown[];
      const data = Array.isArray(json) ? json : json.data;
      if (!Array.isArray(data) || data.length === 0) return null;
      const bytes = data.map((value) => Number(value));
      if (bytes.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) return null;
      return Uint8Array.from(bytes);
    } catch {
      return null;
    }
  }

  const tokens = trimmed.split(/\s+/);
  const decimal = /^(?:0|[1-9]\d?|1\d{2}|2[0-4]\d|25[0-5])$/;
  if (tokens.length > 0 && tokens.every((token) => decimal.test(token))) {
    return Uint8Array.from(tokens.map((token) => Number(token)));
  }

  const hex = trimmed.replace(/[^0-9a-fA-F]/g, "");
  if (hex.length >= 2 && hex.length % 2 === 0) {
    return hexToBytes(hex);
  }
  return null;
}
