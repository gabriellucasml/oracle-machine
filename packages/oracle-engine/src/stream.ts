import { concatBytes, EngineError, sha256 } from "./bytes.js";

const DOMAIN = new TextEncoder().encode("oracle-machine/v1/stream\0");

/**
 * SHA-256 counter stream keyed by the mixed seed.
 * Stretching the seed does not add entropy. It only gives the samplers
 * a long uniform byte string derived from the 256-bit mix.
 */
export class CounterStream {
  private counter = 0;
  private block: Uint8Array<ArrayBufferLike> = new Uint8Array(0);
  private offset = 32;
  rejected = 0;

  constructor(private readonly seed: Uint8Array<ArrayBufferLike>) {
    if (seed.length !== 32) throw new EngineError("Stream seed must be 32 bytes.");
  }

  private refill(): void {
    const counter = new Uint8Array(4);
    new DataView(counter.buffer).setUint32(0, this.counter >>> 0, false);
    this.counter += 1;
    if (this.counter > 0xffffffff) throw new EngineError("Stream counter exhausted.");
    this.block = sha256(concatBytes([DOMAIN, this.seed, counter]));
    this.offset = 0;
  }

  nextByte(): number {
    if (this.offset >= this.block.length) this.refill();
    const byte = this.block[this.offset]!;
    this.offset += 1;
    return byte;
  }

  /**
   * Uniform integer in [0, n).
   * Reads the smallest whole number of bytes whose range can cover n,
   * then discards values at or above the largest multiple of n.
   * For one byte and a 78-card deck, that multiple is 234.
   */
  below(n: number): number {
    const space = sampleSpace(n);
    for (;;) {
      let value = 0;
      for (let i = 0; i < space.width; i++) value = value * 256 + this.nextByte();
      if (space.limit === space.space || value < space.limit) {
        return value % n;
      }
      this.rejected += 1;
    }
  }
}

export function sampleSpace(n: number): { width: number; space: number; limit: number } {
  if (!Number.isInteger(n) || n <= 0) throw new EngineError("Sample size must be a positive integer.");
  if (n === 1) return { width: 1, space: 256, limit: 256 };
  let width = 1;
  let space = 256;
  while (space < n) {
    width += 1;
    if (width > 4) throw new EngineError("That range is larger than this engine will sample.");
    space *= 256;
  }
  return { width, space, limit: space - (space % n) };
}

export function rejectionLimit(n: number, space = 256): number {
  if (!Number.isInteger(n) || n <= 0 || n > space) {
    throw new EngineError("Rejection limit needs 0 < n <= space.");
  }
  return space - (space % n);
}
