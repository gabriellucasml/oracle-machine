import type { ReadingDoc } from "./types.js";

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asLines(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((line): line is string => typeof line === "string") : [];
}

function modelNote(model: "yarrow" | "coins"): string {
  if (model === "yarrow") {
    return "Cast with yarrow stalks. Old yin is 1 in 16, old yang 3 in 16, young yang 5 in 16, and young yin 7 in 16. Only the old lines change, and old yin is the rare one.";
  }
  return "Cast with three coins. Old yin and old yang are 1 in 8 each. Young yang and young yin are 3 in 8 each. Changing lines are less rare than with the stalks.";
}

function place(position: number): string {
  if (position === 0) return "the bottom";
  if (position === 5) return "the top";
  return `place ${position + 1} from the bottom`;
}

export function composeCorpus(reading: Pick<ReadingDoc, "methodName" | "tradition" | "question" | "spread" | "draws" | "figure">): string {
  const blocks: string[] = [reading.methodName, reading.spread.name];
  blocks.push(reading.question.trim() ? `Question. ${reading.question.trim()}` : "No question was asked.");

  if (reading.figure?.kind === "hexagram") {
    const figure = reading.figure;
    const primary = figure.primary;
    const glyph = asString(primary.meta.glyph);
    const pinyin = asString(primary.meta.pinyin);
    const hanzi = asString(primary.meta.hanzi);
    const lower = asString(primary.meta.lower);
    const upper = asString(primary.meta.upper);
    blocks.push(`${glyph} ${primary.rank}. ${primary.name}`.trim());
    if (hanzi || pinyin) blocks.push([hanzi, pinyin].filter(Boolean).join(" · "));
    if (lower && upper) blocks.push(`${upper} over ${lower}. The lines are read from the bottom.`);
    blocks.push(modelNote(figure.model));
    blocks.push(primary.text || "No gloss is filed for this figure.");
    const image = asString(primary.meta.image);
    if (image) blocks.push(`Image. ${image}`);
    const lineGlosses = asLines(primary.meta.lines);
    blocks.push(
      figure.lines
        .map((line) => {
          const gloss = lineGlosses[line.position] ?? "";
          return `Line ${line.position + 1}, ${place(line.position)}, ${line.name} (${line.value}). ${gloss}`.trim();
        })
        .join("\n"),
    );
    if (figure.relating) {
      const relating = figure.relating;
      blocks.push(
        `Relating figure, made by reversing the old lines. ${asString(relating.meta.glyph)} ${relating.rank}. ${relating.name}. ${relating.text}`.trim(),
      );
    } else {
      blocks.push("No line is changing. The figure stands as cast.");
    }
    return blocks.filter(Boolean).join("\n\n");
  }

  if (reading.figure?.kind === "odu") {
    const figure = reading.figure;
    blocks.push(figure.compound.name);
    blocks.push(`Right column, cast and named first: ${figure.right.name}.`);
    blocks.push(`Left column: ${figure.left.name}.`);
    blocks.push(figure.compound.text);
    if (figure.right.text) blocks.push(`On the right. ${figure.right.text}`);
    if (!figure.meji && figure.left.text) blocks.push(`On the left. ${figure.left.text}`);
    return blocks.filter(Boolean).join("\n\n");
  }

  if (reading.figure?.kind === "bits") {
    for (const group of reading.figure.groups) {
      const object = group.object;
      blocks.push(object ? `${object.name}. ${object.text}`.trim() : group.bits);
    }
    return blocks.filter(Boolean).join("\n\n");
  }

  for (const draw of reading.draws) {
    const reversed = draw.orientation === "reversed";
    const body = reversed && draw.object.reversedText ? draw.object.reversedText : draw.object.text;
    const keywords = draw.object.keywords.length ? ` ${draw.object.keywords.join(", ")}.` : "";
    const facing = reversed ? ", reversed" : "";
    blocks.push(`${draw.position.name} — ${draw.object.name}${facing}.${keywords}\n${body}`.trim());
  }

  if (reading.tradition === "lenormand" && reading.draws.length > 1) {
    blocks.push(
      "Lenormand is read in combination. On this desk the focus is the noun, and a neighboring card behaves like an adjective. The sentences above are the single-card glosses.",
    );
  }

  return blocks.filter(Boolean).join("\n\n");
}
