export const MECHANICS = [
  {
    id: "fisher-yates",
    name: "Shuffled deck",
    summary:
      "Every object has an equal chance. The population is shuffled with Fisher–Yates. Each swap index is drawn by rejection sampling, then cards are dealt without replacement.",
  },
  {
    id: "weighted-repeat",
    name: "Weighted throws",
    summary:
      "Each position is an independent throw. Chance is the object's integer weight over the total. The ticket is rejection-sampled, so a total that does not divide the byte range is not bent toward the low numbers.",
  },
  {
    id: "yarrow-stalk",
    name: "Yarrow stalks",
    summary:
      "Six lines from the bottom. Old yin 1/16, old yang 3/16, young yang 5/16, young yin 7/16. Old lines change and open a relating hexagram.",
  },
  {
    id: "three-coin",
    name: "Three coins",
    summary:
      "Six lines from the bottom. Old yin 1/8, old yang 1/8, young yang 3/8, young yin 3/8. Changing lines are less rare than with the stalks.",
  },
  {
    id: "binary-figure",
    name: "Binary figure",
    summary:
      "A run of fair bits, grouped into columns. The Ifá study module uses eight bits, right column first, two columns of four, which is 256 ordered pairs.",
  },
] as const;

export type MechanicId = (typeof MECHANICS)[number]["id"];

export function isMechanicId(value: string): value is MechanicId {
  return MECHANICS.some((mechanic) => mechanic.id === value);
}

export const ENGINE_VERSION = 1;
