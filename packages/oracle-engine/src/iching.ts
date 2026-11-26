import { EngineError } from "./bytes.js";
import { indexForTicket, weightedIndex } from "./sample.js";
import { CounterStream } from "./stream.js";

export type LineValue = 6 | 7 | 8 | 9;
export type LineName = "old yin" | "old yang" | "young yang" | "young yin";

export type LineFace = {
  value: LineValue;
  name: LineName;
  weight: number;
  changing: boolean;
  bit: 0 | 1;
};

/**
 * Yarrow stalks, in the standard simplified ratio.
 * Old yin is the rare line. That rarity is why changing yin carries weight
 * in traditional reading, and why this is not the same cast as three coins.
 */
export const YARROW_LINES: readonly LineFace[] = [
  { value: 6, name: "old yin", weight: 1, changing: true, bit: 0 },
  { value: 9, name: "old yang", weight: 3, changing: true, bit: 1 },
  { value: 7, name: "young yang", weight: 5, changing: false, bit: 1 },
  { value: 8, name: "young yin", weight: 7, changing: false, bit: 0 },
];

/** Three coins. Heads = 3, tails = 2. Old lines are each 1/8, young lines each 3/8. */
export const COIN_LINES: readonly LineFace[] = [
  { value: 6, name: "old yin", weight: 1, changing: true, bit: 0 },
  { value: 9, name: "old yang", weight: 1, changing: true, bit: 1 },
  { value: 7, name: "young yang", weight: 3, changing: false, bit: 1 },
  { value: 8, name: "young yin", weight: 3, changing: false, bit: 0 },
];

export type LineModel = "yarrow" | "coins";

export function lineTable(model: LineModel): readonly LineFace[] {
  return model === "yarrow" ? YARROW_LINES : COIN_LINES;
}

export function lineFromTicket(model: LineModel, ticket: number): LineFace {
  const table = lineTable(model);
  const index = indexForTicket(
    table.map((line) => line.weight),
    ticket,
  );
  return table[index]!;
}

export type CastLine = LineFace & { position: number };

export type HexagramCast = {
  model: LineModel;
  lines: CastLine[];
  /** Bottom line first. Yang is 1, yin is 0. */
  bits: string;
  relatingBits: string | null;
};

export function castHexagram(stream: CounterStream, model: LineModel): HexagramCast {
  const table = lineTable(model);
  const weights = table.map((line) => line.weight);
  const lines: CastLine[] = [];
  for (let position = 0; position < 6; position++) {
    const face = table[weightedIndex(stream, weights)]!;
    lines.push({ position, ...face });
  }
  const bits = lines.map((line) => String(line.bit)).join("");
  const changing = lines.some((line) => line.changing);
  const relatingBits = changing
    ? lines.map((line) => (line.changing ? String(1 - line.bit) : String(line.bit))).join("")
    : null;
  return { model, lines, bits, relatingBits };
}

export type TrigramName =
  | "heaven"
  | "earth"
  | "thunder"
  | "water"
  | "mountain"
  | "wind"
  | "fire"
  | "lake";

/**
 * Trigram bits are written bottom to top.
 * Thunder is a yang line under two yin lines, so "100", not "001".
 */
export const TRIGRAM_BITS: Record<TrigramName, string> = {
  heaven: "111",
  earth: "000",
  thunder: "100",
  water: "010",
  mountain: "001",
  wind: "011",
  fire: "101",
  lake: "110",
};

type KingWenSeed = {
  kingWen: number;
  english: string;
  pinyin: string;
  hanzi: string;
  lower: TrigramName;
  upper: TrigramName;
};

const KING_WEN_SEEDS: readonly KingWenSeed[] = [
  { kingWen: 1, english: "The Creative", pinyin: "Qián", hanzi: "乾", lower: "heaven", upper: "heaven" },
  { kingWen: 2, english: "The Receptive", pinyin: "Kūn", hanzi: "坤", lower: "earth", upper: "earth" },
  { kingWen: 3, english: "Difficulty at the Beginning", pinyin: "Zhūn", hanzi: "屯", lower: "thunder", upper: "water" },
  { kingWen: 4, english: "Youthful Folly", pinyin: "Méng", hanzi: "蒙", lower: "water", upper: "mountain" },
  { kingWen: 5, english: "Waiting", pinyin: "Xū", hanzi: "需", lower: "heaven", upper: "water" },
  { kingWen: 6, english: "Conflict", pinyin: "Sòng", hanzi: "訟", lower: "water", upper: "heaven" },
  { kingWen: 7, english: "The Army", pinyin: "Shī", hanzi: "師", lower: "water", upper: "earth" },
  { kingWen: 8, english: "Holding Together", pinyin: "Bǐ", hanzi: "比", lower: "earth", upper: "water" },
  { kingWen: 9, english: "Small Taming", pinyin: "Xiǎo Chù", hanzi: "小畜", lower: "heaven", upper: "wind" },
  { kingWen: 10, english: "Treading", pinyin: "Lǚ", hanzi: "履", lower: "lake", upper: "heaven" },
  { kingWen: 11, english: "Peace", pinyin: "Tài", hanzi: "泰", lower: "heaven", upper: "earth" },
  { kingWen: 12, english: "Standstill", pinyin: "Pǐ", hanzi: "否", lower: "earth", upper: "heaven" },
  { kingWen: 13, english: "Fellowship", pinyin: "Tóng Rén", hanzi: "同人", lower: "fire", upper: "heaven" },
  { kingWen: 14, english: "Great Possession", pinyin: "Dà Yǒu", hanzi: "大有", lower: "heaven", upper: "fire" },
  { kingWen: 15, english: "Modesty", pinyin: "Qiān", hanzi: "謙", lower: "mountain", upper: "earth" },
  { kingWen: 16, english: "Enthusiasm", pinyin: "Yù", hanzi: "豫", lower: "earth", upper: "thunder" },
  { kingWen: 17, english: "Following", pinyin: "Suí", hanzi: "隨", lower: "thunder", upper: "lake" },
  { kingWen: 18, english: "Work on Decay", pinyin: "Gǔ", hanzi: "蠱", lower: "wind", upper: "mountain" },
  { kingWen: 19, english: "Approach", pinyin: "Lín", hanzi: "臨", lower: "lake", upper: "earth" },
  { kingWen: 20, english: "Contemplation", pinyin: "Guān", hanzi: "觀", lower: "earth", upper: "wind" },
  { kingWen: 21, english: "Biting Through", pinyin: "Shì Kè", hanzi: "噬嗑", lower: "thunder", upper: "fire" },
  { kingWen: 22, english: "Grace", pinyin: "Bì", hanzi: "賁", lower: "fire", upper: "mountain" },
  { kingWen: 23, english: "Splitting Apart", pinyin: "Bō", hanzi: "剝", lower: "earth", upper: "mountain" },
  { kingWen: 24, english: "Return", pinyin: "Fù", hanzi: "復", lower: "thunder", upper: "earth" },
  { kingWen: 25, english: "Innocence", pinyin: "Wú Wàng", hanzi: "無妄", lower: "thunder", upper: "heaven" },
  { kingWen: 26, english: "Great Taming", pinyin: "Dà Chù", hanzi: "大畜", lower: "heaven", upper: "mountain" },
  { kingWen: 27, english: "Nourishment", pinyin: "Yí", hanzi: "頤", lower: "thunder", upper: "mountain" },
  { kingWen: 28, english: "Great Exceeding", pinyin: "Dà Guò", hanzi: "大過", lower: "wind", upper: "lake" },
  { kingWen: 29, english: "The Abyss", pinyin: "Kǎn", hanzi: "坎", lower: "water", upper: "water" },
  { kingWen: 30, english: "Clarity", pinyin: "Lí", hanzi: "離", lower: "fire", upper: "fire" },
  { kingWen: 31, english: "Influence", pinyin: "Xián", hanzi: "咸", lower: "mountain", upper: "lake" },
  { kingWen: 32, english: "Duration", pinyin: "Héng", hanzi: "恆", lower: "wind", upper: "thunder" },
  { kingWen: 33, english: "Retreat", pinyin: "Dùn", hanzi: "遯", lower: "mountain", upper: "heaven" },
  { kingWen: 34, english: "Great Power", pinyin: "Dà Zhuàng", hanzi: "大壯", lower: "heaven", upper: "thunder" },
  { kingWen: 35, english: "Progress", pinyin: "Jìn", hanzi: "晉", lower: "earth", upper: "fire" },
  { kingWen: 36, english: "Darkening of the Light", pinyin: "Míng Yí", hanzi: "明夷", lower: "fire", upper: "earth" },
  { kingWen: 37, english: "The Household", pinyin: "Jiā Rén", hanzi: "家人", lower: "fire", upper: "wind" },
  { kingWen: 38, english: "Opposition", pinyin: "Kuí", hanzi: "睽", lower: "lake", upper: "fire" },
  { kingWen: 39, english: "Obstruction", pinyin: "Jiǎn", hanzi: "蹇", lower: "mountain", upper: "water" },
  { kingWen: 40, english: "Deliverance", pinyin: "Xiè", hanzi: "解", lower: "water", upper: "thunder" },
  { kingWen: 41, english: "Decrease", pinyin: "Sǔn", hanzi: "損", lower: "lake", upper: "mountain" },
  { kingWen: 42, english: "Increase", pinyin: "Yì", hanzi: "益", lower: "thunder", upper: "wind" },
  { kingWen: 43, english: "Breakthrough", pinyin: "Guài", hanzi: "夬", lower: "heaven", upper: "lake" },
  { kingWen: 44, english: "Coming to Meet", pinyin: "Gòu", hanzi: "姤", lower: "wind", upper: "heaven" },
  { kingWen: 45, english: "Gathering", pinyin: "Cuì", hanzi: "萃", lower: "earth", upper: "lake" },
  { kingWen: 46, english: "Pushing Upward", pinyin: "Shēng", hanzi: "升", lower: "wind", upper: "earth" },
  { kingWen: 47, english: "Oppression", pinyin: "Kùn", hanzi: "困", lower: "water", upper: "lake" },
  { kingWen: 48, english: "The Well", pinyin: "Jǐng", hanzi: "井", lower: "wind", upper: "water" },
  { kingWen: 49, english: "Revolution", pinyin: "Gé", hanzi: "革", lower: "fire", upper: "lake" },
  { kingWen: 50, english: "The Cauldron", pinyin: "Dǐng", hanzi: "鼎", lower: "wind", upper: "fire" },
  { kingWen: 51, english: "Shock", pinyin: "Zhèn", hanzi: "震", lower: "thunder", upper: "thunder" },
  { kingWen: 52, english: "Keeping Still", pinyin: "Gèn", hanzi: "艮", lower: "mountain", upper: "mountain" },
  { kingWen: 53, english: "Development", pinyin: "Jiàn", hanzi: "漸", lower: "mountain", upper: "wind" },
  { kingWen: 54, english: "The Marrying Maiden", pinyin: "Guī Mèi", hanzi: "歸妹", lower: "lake", upper: "thunder" },
  { kingWen: 55, english: "Abundance", pinyin: "Fēng", hanzi: "豐", lower: "fire", upper: "thunder" },
  { kingWen: 56, english: "The Wanderer", pinyin: "Lǚ", hanzi: "旅", lower: "mountain", upper: "fire" },
  { kingWen: 57, english: "The Gentle", pinyin: "Xùn", hanzi: "巽", lower: "wind", upper: "wind" },
  { kingWen: 58, english: "Joy", pinyin: "Duì", hanzi: "兌", lower: "lake", upper: "lake" },
  { kingWen: 59, english: "Dispersion", pinyin: "Huàn", hanzi: "渙", lower: "water", upper: "wind" },
  { kingWen: 60, english: "Limitation", pinyin: "Jié", hanzi: "節", lower: "lake", upper: "water" },
  { kingWen: 61, english: "Inner Truth", pinyin: "Zhōng Fú", hanzi: "中孚", lower: "lake", upper: "wind" },
  { kingWen: 62, english: "Small Exceeding", pinyin: "Xiǎo Guò", hanzi: "小過", lower: "mountain", upper: "thunder" },
  { kingWen: 63, english: "After Completion", pinyin: "Jì Jì", hanzi: "既濟", lower: "fire", upper: "water" },
  { kingWen: 64, english: "Before Completion", pinyin: "Wèi Jì", hanzi: "未濟", lower: "water", upper: "fire" },
];

export type KingWenEntry = KingWenSeed & { bits: string; glyph: string };

function buildKingWen(): KingWenEntry[] {
  return KING_WEN_SEEDS.map((seed) => {
    const bits = TRIGRAM_BITS[seed.lower] + TRIGRAM_BITS[seed.upper];
    if (bits.length !== 6) throw new EngineError(`Hexagram ${seed.kingWen} has a broken trigram.`);
    return {
      ...seed,
      bits,
      glyph: String.fromCodePoint(0x4dc0 + seed.kingWen - 1),
    };
  });
}

export const KING_WEN: readonly KingWenEntry[] = buildKingWen();

const BY_BITS = new Map(KING_WEN.map((entry) => [entry.bits, entry]));

export function hexagramByBits(bits: string): KingWenEntry {
  const entry = BY_BITS.get(bits);
  if (!entry) throw new EngineError(`No King Wen hexagram has the pattern ${bits}.`);
  return entry;
}

export function modelLabel(model: LineModel): string {
  return model === "yarrow" ? "yarrow stalks" : "three coins";
}
