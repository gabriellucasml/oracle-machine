import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  COIN_LINES,
  KING_WEN,
  ODU_PRINCIPALS,
  YARROW_LINES,
  castHexagram,
  castOdu,
  compoundName,
  drawDeck,
  fisherYates,
  fit32,
  hashRitual,
  hexagramByBits,
  indexForTicket,
  lineFromTicket,
  mixSeed,
  parseEntropyPayload,
  principalByBits,
  rejectionLimit,
  sampleSpace,
  streamFromLabel,
} from "./index.js";

describe("rejection sampling", () => {
  it("uses 234 as the cutoff for a 78-card deck", () => {
    assert.equal(rejectionLimit(78), 234);
    assert.deepEqual(sampleSpace(78), { width: 1, space: 256, limit: 234 });
  });

  it("uses 252 as the cutoff for a 36-card deck", () => {
    assert.equal(rejectionLimit(36), 252);
  });

  it("does not reject when the range divides evenly", () => {
    assert.equal(rejectionLimit(16), 256);
    assert.equal(rejectionLimit(8), 256);
    assert.equal(rejectionLimit(2), 256);
  });

  it("keeps a 78-way draw flat, unlike byte modulo", () => {
    const stream = streamFromLabel("tarot-uniformity");
    const counts = new Array<number>(78).fill(0);
    const draws = 78 * 200;
    for (let i = 0; i < draws; i++) counts[stream.below(78)]! += 1;
    const low = average(counts.slice(0, 22));
    const high = average(counts.slice(22));
    assert.ok(Math.abs(low - high) < 12, `low ${low.toFixed(2)} high ${high.toFixed(2)}`);
    assert.ok(stream.rejected > 0);
    assert.ok(counts.every((count) => count > 40));
  });
});

describe("Fisher–Yates", () => {
  it("returns a permutation", () => {
    const stream = streamFromLabel("deck");
    const dealt = fisherYates(stream, [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.deepEqual(dealt.slice().sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("is deterministic for a seed and changes when the seed changes", () => {
    const population = Array.from({ length: 78 }, (_, index) => index);
    const first = fisherYates(streamFromLabel("same-seed"), population);
    const second = fisherYates(streamFromLabel("same-seed"), population);
    const other = fisherYates(streamFromLabel("other-seed"), population);
    assert.deepEqual(first, second);
    assert.notDeepEqual(first, other);
  });

  it("visits the permutations of three items fairly evenly", () => {
    const stream = streamFromLabel("three-card-perms");
    const tally = new Map<string, number>();
    for (let i = 0; i < 6000; i++) {
      const key = fisherYates(stream, [0, 1, 2]).join("");
      tally.set(key, (tally.get(key) ?? 0) + 1);
    }
    assert.equal(tally.size, 6);
    for (const count of tally.values()) assert.ok(count > 850 && count < 1150, String(count));
  });

  it("deals without replacement and flips a separate coin for reversals", () => {
    const stream = streamFromLabel("reversals");
    const draw = drawDeck(stream, ["a", "b", "c", "d"], 3, true);
    const names = draw.map((card) => card.item);
    assert.equal(new Set(names).size, 3);
    assert.ok(draw.every((card) => card.orientation === "upright" || card.orientation === "reversed"));
  });
});

describe("entropy mix", () => {
  it("XORs three equal 32-byte sources", () => {
    const remote = new Uint8Array(32).fill(0b00000100);
    const hardware = new Uint8Array(32).fill(0b00000001);
    const ritualHash = new Uint8Array(32).fill(0b00000010);
    const mixed = mixSeed({ remote, hardware, ritualHash });
    assert.equal(mixed[0], 0b00000111);
    assert.equal(mixed.length, 32);
  });

  it("drops a missing atmospheric buffer out of the XOR", () => {
    const hardware = new Uint8Array(32).fill(0b00000001);
    const ritualHash = new Uint8Array(32).fill(0b00000010);
    const mixed = mixSeed({ remote: null, hardware, ritualHash });
    assert.equal(mixed[0], 0b00000011);
  });

  it("folds a short atmospheric buffer through SHA-256 instead of tiling it", () => {
    const short = new Uint8Array([1, 2, 3, 4]);
    const fitted = fit32(short);
    assert.equal(fitted.length, 32);
    assert.notEqual(fitted[4], 1);
  });

  it("changes the ritual hash when the gesture changes", () => {
    const first = hashRitual([{ type: "move", t: 10.25, x: 1, y: 2 }]);
    const second = hashRitual([{ type: "move", t: 10.251, x: 1, y: 2 }]);
    assert.equal(first.length, 32);
    assert.notDeepEqual(first, second);
  });

  it("parses atmospheric payloads and refuses error pages", () => {
    assert.deepEqual(Array.from(parseEntropyPayload("1\n2\n255\n")!), [1, 2, 255]);
    assert.deepEqual(Array.from(parseEntropyPayload('{"data":[4,5]}')!), [4, 5]);
    assert.deepEqual(Array.from(parseEntropyPayload("0a ff")!), [0x0a, 0xff]);
    assert.equal(parseEntropyPayload("Error: quota"), null);
    assert.equal(parseEntropyPayload("<html>no</html>"), null);
  });
});

describe("I Ching lines", () => {
  it("maps every yarrow ticket onto 1, 3, 5, and 7 sixteenths", () => {
    const counts = new Map<number, number>();
    for (let ticket = 0; ticket < 16; ticket++) {
      const line = lineFromTicket("yarrow", ticket);
      counts.set(line.value, (counts.get(line.value) ?? 0) + 1);
    }
    assert.equal(counts.get(6), 1);
    assert.equal(counts.get(9), 3);
    assert.equal(counts.get(7), 5);
    assert.equal(counts.get(8), 7);
    assert.equal(sum(YARROW_LINES.map((line) => line.weight)), 16);
  });

  it("maps every coin ticket onto 1, 1, 3, and 3 eighths", () => {
    const counts = new Map<number, number>();
    for (let ticket = 0; ticket < 8; ticket++) {
      const line = lineFromTicket("coins", ticket);
      counts.set(line.value, (counts.get(line.value) ?? 0) + 1);
    }
    assert.equal(counts.get(6), 1);
    assert.equal(counts.get(9), 1);
    assert.equal(counts.get(7), 3);
    assert.equal(counts.get(8), 3);
    assert.equal(sum(COIN_LINES.map((line) => line.weight)), 8);
  });

  it("builds the relating hexagram by flipping only old lines", () => {
    const cast = castHexagram(streamFromLabel("relating-lines"), "yarrow");
    assert.equal(cast.lines.length, 6);
    assert.equal(cast.bits.length, 6);
    const pattern = cast.relatingBits;
    if (pattern === null) {
      assert.equal(
        cast.lines.some((line) => line.changing),
        false,
      );
      return;
    }
    const flipped = pattern.split("").map((bit, index) => bit !== cast.bits[index]);
    assert.deepEqual(
      flipped,
      cast.lines.map((line) => line.changing),
    );
  });

  it("knows all 64 King Wen figures, bottom line first", () => {
    assert.equal(KING_WEN.length, 64);
    assert.equal(new Set(KING_WEN.map((entry) => entry.bits)).size, 64);
    assert.equal(hexagramByBits("111111").kingWen, 1);
    assert.equal(hexagramByBits("111111").glyph, "䷀");
    assert.equal(hexagramByBits("000000").kingWen, 2);
    assert.equal(hexagramByBits("100010").english, "Difficulty at the Beginning");
    assert.equal(hexagramByBits("101010").kingWen, 63);
    assert.equal(hexagramByBits("010101").kingWen, 64);
    assert.equal(KING_WEN[63]!.glyph, String.fromCodePoint(0x4dc0 + 63));
  });
});

describe("Ifá study figures", () => {
  it("has sixteen principals and no repeated mark pattern", () => {
    assert.equal(ODU_PRINCIPALS.length, 16);
    assert.equal(new Set(ODU_PRINCIPALS.map((principal) => principal.marks)).size, 16);
    assert.equal(new Set(ODU_PRINCIPALS.map((principal) => principal.bits)).size, 16);
    assert.equal(principalByBits("1111").plain, "Ogbe");
    assert.equal(principalByBits("0000").plain, "Oyeku");
    assert.equal(compoundName(principalByBits("1111"), principalByBits("1111")), "Èjì Ogbè");
    assert.equal(compoundName(principalByBits("1111"), principalByBits("1110")), "Ògbè Ògúndá");
  });

  it("casts eight bits as right column then left column", () => {
    const cast = castOdu(streamFromLabel("ifa-cast"));
    assert.equal(cast.marks.length, 8);
    assert.ok(cast.marks.every((bit) => bit === 0 || bit === 1));
    assert.equal(cast.right.bits, cast.marks.slice(0, 4).join(""));
    assert.equal(cast.left.bits, cast.marks.slice(4).join(""));
    assert.equal(cast.meji, cast.right.bits === cast.left.bits);
  });
});

describe("ticket walk", () => {
  it("rejects a ticket past the last weight", () => {
    assert.throws(() => indexForTicket([1, 3, 5, 7], 16));
  });
});

function average(values: number[]): number {
  return sum(values) / values.length;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
