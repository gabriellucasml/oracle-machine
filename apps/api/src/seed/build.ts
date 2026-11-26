import {
  IFA_BOUNDARY,
  KING_WEN,
  ODU_PRINCIPALS,
  compoundName,
  type MechanicId,
} from "@oracle/engine";
import type { MethodDoc, ObjectDoc, Spread } from "../types.js";
import { GLOSSES } from "./iching.js";
import { lenormandCards } from "./lenormand.js";
import { tarotCards, type CardSeed } from "./tarot.js";

const tarotSpreads: Spread[] = [
  {
    id: "one",
    name: "One card",
    summary: "A single face for the question.",
    positions: [{ name: "The card", prompt: "The matter in one figure." }],
  },
  {
    id: "three",
    name: "Three cards",
    summary: "What has been, what is here, and what is turning.",
    positions: [
      { name: "What has been", prompt: "The ground the question stands on." },
      { name: "What is here", prompt: "The live center." },
      { name: "What is turning", prompt: "The direction of the next move." },
    ],
  },
  {
    id: "celtic-cross",
    name: "Celtic cross",
    summary: "Ten cards. Two cross at the center, and a staff of four stands beside them.",
    positions: [
      { name: "The heart", prompt: "The matter itself." },
      { name: "The crossing", prompt: "What crosses the matter, for or against." },
      { name: "The root", prompt: "What lies underneath, often unseen." },
      { name: "What has passed", prompt: "The recent past still touching this." },
      { name: "The crown", prompt: "What is possible, or what is hoped." },
      { name: "What is coming", prompt: "The near future." },
      { name: "The self", prompt: "How you stand in it." },
      { name: "The house", prompt: "The people and conditions around you." },
      { name: "The hope and the fear", prompt: "What you want, braided with what you dread." },
      { name: "The outcome", prompt: "Where this arrives if the course holds." },
    ],
  },
];

const lenormandSpreads: Spread[] = [
  {
    id: "one",
    name: "One card",
    summary: "A single note.",
    positions: [{ name: "The card", prompt: "The matter in one figure." }],
  },
  {
    id: "line-3",
    name: "Line of three",
    summary: "The center is the focus. The cards beside it modify the focus.",
    positions: [
      { name: "Before", prompt: "What colors the focus from behind." },
      { name: "Focus", prompt: "The matter itself." },
      { name: "After", prompt: "What the focus is moving toward." },
    ],
  },
  {
    id: "line-5",
    name: "Line of five",
    summary: "Five cards, the middle one the focus.",
    positions: [
      { name: "Far before", prompt: "The far influence on the left." },
      { name: "Before", prompt: "What stands just behind the focus." },
      { name: "Focus", prompt: "The matter itself." },
      { name: "After", prompt: "What stands just ahead of the focus." },
      { name: "Far after", prompt: "The far influence on the right." },
    ],
  },
  {
    id: "nine-square",
    name: "Nine square",
    summary: "A square of nine. The center is the heart; the other eight modify it.",
    positions: [
      { name: "What influences", prompt: "A condition pressing on the matter." },
      { name: "What is known", prompt: "The part already visible." },
      { name: "What is hoped", prompt: "The wish attached to the matter." },
      { name: "What is behind", prompt: "The recent ground." },
      { name: "The heart", prompt: "The matter itself." },
      { name: "What is ahead", prompt: "The next development." },
      { name: "What is hidden", prompt: "The part not yet said." },
      { name: "What is felt", prompt: "The emotional weather." },
      { name: "What results", prompt: "Where the square is tending." },
    ],
  },
];

function deckObjects(methodSlug: string, cards: CardSeed[]): ObjectDoc[] {
  return cards.map((card) => ({
    methodSlug,
    key: card.key,
    name: card.name,
    keywords: card.keywords,
    text: card.text,
    reversedText: card.reversedText ?? "",
    weight: card.weight ?? 1,
    rank: card.rank,
    meta: card.meta ?? {},
    assets: card.imageUrl ? { imageUrl: card.imageUrl } : {},
  }));
}

function ichingObjects(): ObjectDoc[] {
  return KING_WEN.map((entry) => {
    const gloss = GLOSSES[entry.kingWen];
    if (!gloss) throw new Error(`Missing gloss for hexagram ${entry.kingWen}.`);
    return {
      methodSlug: "iching",
      key: `hex-${String(entry.kingWen).padStart(2, "0")}`,
      name: entry.english,
      keywords: [entry.pinyin, entry.hanzi],
      text: gloss.judgement,
      reversedText: "",
      weight: 1,
      rank: entry.kingWen,
      meta: {
        bits: entry.bits,
        kingWen: entry.kingWen,
        pinyin: entry.pinyin,
        hanzi: entry.hanzi,
        glyph: entry.glyph,
        lower: entry.lower,
        upper: entry.upper,
        image: gloss.image,
        lines: [...gloss.lines],
      },
      assets: {},
    };
  });
}

function markWords(marks: string): string {
  return [...marks].map((mark) => (mark === "1" ? "single" : "double")).join(", ");
}

function ifaObjects(): ObjectDoc[] {
  const columns: ObjectDoc[] = ODU_PRINCIPALS.map((principal) => ({
    methodSlug: "ifa",
    key: `col-${principal.bits}`,
    name: principal.name,
    keywords: [principal.plain, "principal"],
    text: `${principal.name} is principal ${principal.rank} of the sixteen. Top to bottom the marks are ${markWords(principal.marks)}. In Bascom's notation that is ${principal.marks}. The study bit string, with a single mark as 1 and a double mark as 0, is ${principal.bits}. That numeral is a modern convenience. The tradition does not number the figure.`,
    reversedText: "",
    weight: 1,
    rank: 1000 + principal.rank,
    meta: {
      role: "column",
      bits: principal.bits,
      marks: principal.marks,
      rank: principal.rank,
      plain: principal.plain,
    },
    assets: {},
  }));

  const compounds: ObjectDoc[] = [];
  for (const right of ODU_PRINCIPALS) {
    for (const left of ODU_PRINCIPALS) {
      const name = compoundName(right, left);
      const meji = right.bits === left.bits;
      const body = meji
        ? `${name} is the doubled figure: ${right.name} on the right and the same pattern on the left.`
        : `${name} places ${right.name} on the right, which is named first, and ${left.name} on the left. Reversing the columns would name a different Odù.`;
      compounds.push({
        methodSlug: "ifa",
        key: `odu-${right.bits}-${left.bits}`,
        name,
        keywords: meji ? [right.plain, "meji"] : [right.plain, left.plain],
        text: `${body}\n\n${IFA_BOUNDARY}`,
        reversedText: "",
        weight: 1,
        rank: (right.rank - 1) * 16 + left.rank,
        meta: {
          role: "odu",
          meji,
          right: right.bits,
          left: left.bits,
          rightName: right.name,
          leftName: left.name,
        },
        assets: {},
      });
    }
  }
  return [...columns, ...compounds];
}

function method(
  slug: string,
  name: string,
  tradition: MethodDoc["tradition"],
  summary: string,
  framing: string,
  presentation: MethodDoc["presentation"],
  mechanic: MechanicId,
  allowed: MechanicId[],
  reversals: MethodDoc["reversals"],
  spreads: Spread[],
  corpus: MethodDoc["corpus"],
  params: MethodDoc["params"] = {},
): MethodDoc {
  return {
    slug,
    name,
    tradition,
    summary,
    framing,
    builtin: true,
    presentation,
    mechanic,
    allowedMechanics: allowed,
    reversals,
    spreads,
    params,
    corpus,
  };
}

export function buildCorpus(): { methods: MethodDoc[]; objects: ObjectDoc[] } {
  const methods: MethodDoc[] = [
    method(
      "rws-tarot",
      "Rider–Waite–Smith Tarot",
      "tarot",
      "Seventy-eight cards, shuffled and dealt without replacement.",
      "A 78-card deck in Rider–Waite–Smith order: Strength is VIII and Justice is XI. The shuffle deals without replacement, and a reversal is a separate fair coin after the deal. The sentences in this machine were written for it. They are not Waite's book. The faces are Pamela Colman Smith's 1909 drawings.",
      "tarot",
      "fisher-yates",
      ["fisher-yates"],
      { supported: true, defaultOn: true },
      tarotSpreads,
      "full",
    ),
    method(
      "lenormand",
      "Lenormand",
      "lenormand",
      "Thirty-six cards, read by combination.",
      "Thirty-six cards, dealt without replacement. This desk does not reverse Lenormand. A card modifies its neighbor: the focus is the noun, and the cards beside it behave like adjectives. The sentences were written for this machine. The playing-card insets are one traditional correspondence.",
      "lenormand",
      "fisher-yates",
      ["fisher-yates"],
      { supported: false, defaultOn: false },
      lenormandSpreads,
      "full",
    ),
    method(
      "iching",
      "I Ching",
      "iching",
      "Six lines from the bottom, by yarrow stalks or by three coins.",
      "Six lines, drawn from the bottom upward. The default is the yarrow ratio, in which old yin is the rare line. You can switch to three coins before the cast. A changing line opens a second, relating hexagram. The glosses were written for this machine and are not a translation of the Zhouyi.",
      "hexagram",
      "yarrow-stalk",
      ["yarrow-stalk", "three-coin"],
      { supported: false, defaultOn: false },
      [
        {
          id: "cast",
          name: "Six lines",
          summary: "One figure, built from the bottom upward.",
          positions: [{ name: "The cast", prompt: "The figure, and the relating figure if a line changes." }],
        },
      ],
      "full",
    ),
    method(
      "ifa",
      "Ifá study simulator",
      "ifa",
      "Eight fair marks, two columns, 256 Odù.",
      "This is an Odù study simulator. It casts eight fair binary marks, the right column and then the left, the way an ọ̀pẹ̀lẹ̀ presents two halves. Sixteen column patterns and their ordered pairs give 256 figures. Mark patterns for the sixteen principals follow the figures William Bascom recorded from Ilé-Ifẹ̀ informants. Regional orders differ. Mapping a single mark to 1 and a double mark to 0 is a modern study convention; diviners do not number the marks. The simulator does not include ẹsẹ Ifá, does not prescribe sacrifice, and is not a consecrated ikin or ọ̀pẹ̀lẹ̀.",
      "odu",
      "binary-figure",
      ["binary-figure"],
      { supported: false, defaultOn: false },
      [
        {
          id: "figure",
          name: "One figure",
          summary: "Eight marks. The right column is cast and named first.",
          positions: [{ name: "The figure", prompt: "The ordered pair of columns." }],
        },
      ],
      "structural",
      { bits: 8, group: 4, naming: "ifa" },
    ),
  ];

  const objects = [
    ...deckObjects("rws-tarot", tarotCards()),
    ...deckObjects("lenormand", lenormandCards()),
    ...ichingObjects(),
    ...ifaObjects(),
  ];

  return { methods, objects };
}
