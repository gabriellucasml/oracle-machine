import { EngineError } from "./bytes.js";
import { CounterStream } from "./stream.js";

/**
 * Principal Odù marks after Bascom's record of Ilé-Ifẹ̀ figures.
 * In `marks`, 1 is a single stroke and 2 is a double stroke, top to bottom.
 * `bits` is a study convention only: single = 1, double = 0, top first.
 * Diviners do not treat these figures as numerals.
 */
export type OduPrincipal = {
  rank: number;
  name: string;
  plain: string;
  marks: string;
  bits: string;
};

const PRINCIPAL_SEEDS: readonly Omit<OduPrincipal, "bits">[] = [
  { rank: 1, name: "Ògbè", plain: "Ogbe", marks: "1111" },
  { rank: 2, name: "Ọ̀yẹ̀kú", plain: "Oyeku", marks: "2222" },
  { rank: 3, name: "Ìwòrì", plain: "Iwori", marks: "2112" },
  { rank: 4, name: "Òdí", plain: "Odi", marks: "1221" },
  { rank: 5, name: "Ọ̀bàrà", plain: "Obara", marks: "1222" },
  { rank: 6, name: "Ọ̀kànràn", plain: "Okanran", marks: "2221" },
  { rank: 7, name: "Ìrosùn", plain: "Irosun", marks: "1122" },
  { rank: 8, name: "Òwónrín", plain: "Owonrin", marks: "2211" },
  { rank: 9, name: "Ògúndá", plain: "Ogunda", marks: "1112" },
  { rank: 10, name: "Ọ̀sá", plain: "Osa", marks: "2111" },
  { rank: 11, name: "Ìrẹtẹ̀", plain: "Irete", marks: "1121" },
  { rank: 12, name: "Òtúrá", plain: "Otura", marks: "1211" },
  { rank: 13, name: "Òtúrúpọ̀n", plain: "Oturupon", marks: "2212" },
  { rank: 14, name: "Ìká", plain: "Ika", marks: "2122" },
  { rank: 15, name: "Ọ̀ṣẹ́", plain: "Ose", marks: "1212" },
  { rank: 16, name: "Òfún", plain: "Ofun", marks: "2121" },
];

export const ODU_PRINCIPALS: readonly OduPrincipal[] = PRINCIPAL_SEEDS.map((seed) => ({
  ...seed,
  bits: [...seed.marks].map((mark) => (mark === "1" ? "1" : "0")).join(""),
}));

const BY_BITS = new Map(ODU_PRINCIPALS.map((principal) => [principal.bits, principal]));

export function principalByBits(bits: string): OduPrincipal {
  const principal = BY_BITS.get(bits);
  if (!principal) throw new EngineError(`No principal Odù has the pattern ${bits}.`);
  return principal;
}

export function compoundName(right: OduPrincipal, left: OduPrincipal): string {
  if (right.bits !== left.bits) return `${right.name} ${left.name}`;
  if (right.plain === "Ogbe") return "Èjì Ogbè";
  return `${right.name} Méjì`;
}

export type OduCast = {
  /** Eight study bits. The first four are the right column, top to bottom. */
  marks: number[];
  right: OduPrincipal;
  left: OduPrincipal;
  name: string;
  meji: boolean;
};

/**
 * Eight fair bits, modeled on one cast of the chain: four shells on the right,
 * then four on the left. This is the combinatorics of the figure, not ikin
 * and not a consecrated ọ̀pẹ̀lẹ̀.
 */
export function castOdu(stream: CounterStream): OduCast {
  const marks = Array.from({ length: 8 }, () => stream.below(2));
  const right = principalByBits(marks.slice(0, 4).join(""));
  const left = principalByBits(marks.slice(4).join(""));
  return {
    marks,
    right,
    left,
    name: compoundName(right, left),
    meji: right.bits === left.bits,
  };
}

export const IFA_BOUNDARY =
  "This is a study cast of Odù combinatorics, not a consecrated Ifá consultation. It does not carry ẹsẹ Ifá and it does not prescribe sacrifice.";
