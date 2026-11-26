import { randomBytes } from "node:crypto";
import { EngineError, fit32, sha256, toHex, xorBytes } from "./bytes.js";

export type RitualSample = {
  type: string;
  t: number;
  x?: number;
  y?: number;
};

/**
 * Canonical gesture record. Fixed decimals keep the hash about the motion,
 * not about floating-point noise in the serializer.
 */
export function hashRitual(samples: readonly RitualSample[]): Uint8Array<ArrayBufferLike> {
  if (samples.length === 0) throw new EngineError("The ritual hash needs a gesture.");
  const lines = samples.map((sample) => {
    if (!Number.isFinite(sample.t)) throw new EngineError("A gesture sample has no usable time.");
    const type = String(sample.type).replace(/[|\n]/g, "").slice(0, 24);
    const x = typeof sample.x === "number" && Number.isFinite(sample.x) ? sample.x.toFixed(2) : "";
    const y = typeof sample.y === "number" && Number.isFinite(sample.y) ? sample.y.toFixed(2) : "";
    return `${type}|${sample.t.toFixed(4)}|${x}|${y}`;
  });
  return sha256(lines.join("\n"));
}

/** Operating-system CSPRNG, folded with a high-resolution clock read. */
export function hardwareEntropy(): Uint8Array<ArrayBufferLike> {
  const out = new Uint8Array(randomBytes(32));
  let hr = process.hrtime.bigint();
  for (let i = 0; i < 8; i++) {
    out[i] = (out[i]! ^ Number(hr & 0xffn)) & 0xff;
    hr >>= 8n;
  }
  return out;
}

export type MixInput = {
  remote: Uint8Array<ArrayBufferLike> | null;
  hardware: Uint8Array<ArrayBufferLike>;
  ritualHash: Uint8Array<ArrayBufferLike>;
  browser?: Uint8Array<ArrayBufferLike> | null;
};

/**
 * XOR atmospheric bytes with local hardware entropy and the gesture hash.
 * A browser CSPRNG sample, when the client sent one, joins the hardware side.
 * Missing atmospheric bytes are zeros, so they drop out of the XOR
 * and the other sources still decide the seed.
 */
export function mixSeed(input: MixInput): Uint8Array<ArrayBufferLike> {
  if (input.hardware.length !== 32 || input.ritualHash.length !== 32) {
    throw new EngineError("Hardware entropy and the ritual hash must both be 32 bytes.");
  }
  const hardware =
    input.browser && input.browser.length > 0
      ? xorBytes(input.hardware, fit32(input.browser))
      : input.hardware;
  return xorBytes(xorBytes(fit32(input.remote), hardware), input.ritualHash);
}

export function seedFingerprint(seed: Uint8Array<ArrayBufferLike>): string {
  return toHex(sha256(seed)).slice(0, 16);
}
