export { EngineError, concatBytes, fit32, hexToBytes, parseEntropyPayload, sha256, toHex, xorBytes } from "./bytes.js";
export { hardwareEntropy, hashRitual, mixSeed, seedFingerprint } from "./entropy.js";
export type { MixInput, RitualSample } from "./entropy.js";
export {
  COIN_LINES,
  KING_WEN,
  TRIGRAM_BITS,
  YARROW_LINES,
  castHexagram,
  hexagramByBits,
  lineFromTicket,
  lineTable,
  modelLabel,
} from "./iching.js";
export type { CastLine, HexagramCast, KingWenEntry, LineFace, LineModel, TrigramName } from "./iching.js";
export { IFA_BOUNDARY, ODU_PRINCIPALS, castOdu, compoundName, principalByBits } from "./ifa.js";
export type { OduCast, OduPrincipal } from "./ifa.js";
export { ENGINE_VERSION, MECHANICS, isMechanicId } from "./mechanics.js";
export type { MechanicId } from "./mechanics.js";
export { drawDeck, drawRemaining, drawWeighted, fisherYates, indexForTicket, weightedIndex } from "./sample.js";
export type { DeckDraw, Orientation } from "./sample.js";
export { CounterStream, rejectionLimit, sampleSpace } from "./stream.js";

import { sha256 } from "./bytes.js";
import { CounterStream } from "./stream.js";

export function streamFromSeed(seed: Uint8Array<ArrayBufferLike>): CounterStream {
  return new CounterStream(seed);
}

export function streamFromLabel(label: string): CounterStream {
  return new CounterStream(sha256(label));
}
