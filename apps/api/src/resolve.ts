import {
  EngineError,
  castHexagram,
  castOdu,
  drawDeck,
  drawRemaining,
  drawWeighted,
  hexagramByBits,
  type CounterStream,
  type MechanicId,
} from "@oracle/engine";
import type { Draw, Figure, MethodDoc, ObjectDoc, Snap, Spread } from "./types.js";
import { snapOf } from "./types.js";

export type ResolvedCast = {
  draws: Draw[];
  figure: Figure | null;
  title: string;
};

function blankSnap(key: string, name: string, text: string): Snap {
  return {
    key,
    name,
    keywords: [],
    text,
    reversedText: "",
    rank: 0,
    meta: {},
    assets: {},
  };
}

function findHex(objects: readonly ObjectDoc[], bits: string): Snap {
  const geometry = hexagramByBits(bits);
  const key = `hex-${String(geometry.kingWen).padStart(2, "0")}`;
  const found = objects.find((object) => object.meta.bits === bits || object.key === key || object.key === bits);
  if (found) return snapOf(found);
  return {
    ...blankSnap(key, geometry.english, "No gloss is filed for this figure."),
    rank: geometry.kingWen,
    keywords: [geometry.pinyin, geometry.hanzi],
    meta: {
      bits,
      kingWen: geometry.kingWen,
      pinyin: geometry.pinyin,
      hanzi: geometry.hanzi,
      glyph: geometry.glyph,
      lower: geometry.lower,
      upper: geometry.upper,
      image: "",
      lines: [],
    },
  };
}

function positionAt(spread: Spread, index: number) {
  return spread.positions[index] ?? { name: `Part ${index + 1}`, prompt: "" };
}

export function resolveCast(
  method: MethodDoc,
  objects: readonly ObjectDoc[],
  stream: CounterStream,
  choice: { spread: Spread; mechanic: MechanicId; reversals: boolean },
): ResolvedCast {
  if (!method.allowedMechanics.includes(choice.mechanic)) {
    throw new EngineError("That casting method is not used by this desk.");
  }
  const count = choice.spread.positions.length;
  if (count < 1) throw new EngineError("The spread has no positions.");

  if (choice.mechanic === "fisher-yates") {
    const deck = objects.slice().sort((left, right) => left.rank - right.rank || left.key.localeCompare(right.key));
    const dealt = drawDeck(stream, deck, count, choice.reversals);
    const draws = dealt.map((card, index) => ({
      position: positionAt(choice.spread, index),
      orientation: card.orientation,
      object: snapOf(card.item),
    }));
    return {
      draws,
      figure: null,
      title: draws
        .map((draw) => (draw.orientation === "reversed" ? `${draw.object.name}, reversed` : draw.object.name))
        .join(" · "),
    };
  }

  if (choice.mechanic === "weighted-repeat") {
    const pool = objects.map((object) => ({ ...object, weight: object.weight }));
    const dealt = drawWeighted(stream, pool, count);
    const draws = dealt.map((object, index) => ({
      position: positionAt(choice.spread, index),
      orientation: "upright" as const,
      object: snapOf(object),
    }));
    return { draws, figure: null, title: draws.map((draw) => draw.object.name).join(" · ") };
  }

  if (choice.mechanic === "yarrow-stalk" || choice.mechanic === "three-coin") {
    const model = choice.mechanic === "yarrow-stalk" ? "yarrow" : "coins";
    const cast = castHexagram(stream, model);
    const primary = findHex(objects, cast.bits);
    const relating = cast.relatingBits ? findHex(objects, cast.relatingBits) : null;
    const glyph = String(primary.meta.glyph ?? "");
    const relatingGlyph = relating ? String(relating.meta.glyph ?? "") : "";
    return {
      draws: [{ position: positionAt(choice.spread, 0), orientation: "upright", object: primary }],
      figure: {
        kind: "hexagram",
        model,
        lines: cast.lines.map((line) => ({
          position: line.position,
          value: line.value,
          name: line.name,
          changing: line.changing,
          bit: line.bit,
        })),
        primary,
        relating,
      },
      title: relating ? `${glyph} ${primary.name} → ${relatingGlyph} ${relating.name}` : `${glyph} ${primary.name}`,
    };
  }

  if (method.params.naming === "ifa") {
    const cast = castOdu(stream);
    const rightObject = objects.find((object) => object.key === `col-${cast.right.bits}`);
    const leftObject = objects.find((object) => object.key === `col-${cast.left.bits}`);
    const compoundObject = objects.find((object) => object.key === `odu-${cast.right.bits}-${cast.left.bits}`);
    const right = rightObject
      ? snapOf(rightObject)
      : { ...blankSnap(`col-${cast.right.bits}`, cast.right.name, ""), meta: { bits: cast.right.bits, marks: cast.right.marks } };
    const left = leftObject
      ? snapOf(leftObject)
      : { ...blankSnap(`col-${cast.left.bits}`, cast.left.name, ""), meta: { bits: cast.left.bits, marks: cast.left.marks } };
    const compound = compoundObject
      ? snapOf(compoundObject)
      : blankSnap(`odu-${cast.right.bits}-${cast.left.bits}`, cast.name, "");
    return {
      draws: [{ position: positionAt(choice.spread, 0), orientation: "upright", object: compound }],
      figure: { kind: "odu", meji: cast.meji, marks: cast.marks, right, left, compound },
      title: compound.name,
    };
  }

  const bits = method.params.bits ?? 8;
  const group = method.params.group ?? 1;
  if (!Number.isInteger(bits) || !Number.isInteger(group) || bits < 1 || group < 1 || bits > 16 || bits % group !== 0) {
    throw new EngineError("This binary figure needs a bit count that the group size divides.");
  }
  const marks = Array.from({ length: bits }, () => stream.below(2));
  const groups = [];
  for (let index = 0; index < bits; index += group) {
    const pattern = marks.slice(index, index + group).join("");
    const found = objects.find((object) => object.key === pattern || object.meta.bits === pattern);
    groups.push({ bits: pattern, object: found ? snapOf(found) : null });
  }
  const draws = groups.map((item, index) => ({
    position: positionAt(choice.spread, index),
    orientation: "upright" as const,
    object: item.object ?? blankSnap(item.bits, item.bits, "No text is filed for this pattern."),
  }));
  return {
    draws,
    figure: { kind: "bits", groups },
    title: draws.map((draw) => draw.object.name).join(" · "),
  };
}

function sortedDeck(objects: readonly ObjectDoc[]): ObjectDoc[] {
  return objects.slice().sort((left, right) => left.rank - right.rank || left.key.localeCompare(right.key));
}

/** Deal clarifiers from what remains of a Fisher–Yates deck. */
export function resolveClarify(
  objects: readonly ObjectDoc[],
  stream: CounterStream,
  already: readonly Draw[],
  count: number,
  reversals: boolean,
): Draw[] {
  const dealt = drawRemaining(
    stream,
    sortedDeck(objects),
    count,
    already.map((draw) => draw.object.key),
    reversals,
  );
  const offset = already.filter((draw) => draw.position.name.startsWith("Clarifier")).length;
  return dealt.map((card, index) => ({
    position: {
      name: count === 1 && offset === 0 ? "Clarifier" : `Clarifier ${offset + index + 1}`,
      prompt: "A clarifying card for the table.",
    },
    orientation: card.orientation,
    object: snapOf(card.item),
  }));
}

export function deckTitle(draws: readonly Draw[]): string {
  return draws
    .map((draw) => (draw.orientation === "reversed" ? `${draw.object.name}, reversed` : draw.object.name))
    .join(" · ");
}
