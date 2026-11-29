export type MechanicId =
  | "fisher-yates"
  | "weighted-repeat"
  | "yarrow-stalk"
  | "three-coin"
  | "binary-figure";

export type Tradition = "tarot" | "lenormand" | "iching" | "ifa" | "custom";
export type Presentation = "tarot" | "lenormand" | "hexagram" | "odu" | "text" | "image";

export type Position = { name: string; prompt: string };
export type Spread = { id: string; name: string; summary: string; positions: Position[] };

export type Method = {
  slug: string;
  name: string;
  tradition: Tradition;
  summary: string;
  framing: string;
  builtin: boolean;
  presentation: Presentation;
  mechanic: MechanicId;
  allowedMechanics: MechanicId[];
  reversals: { supported: boolean; defaultOn: boolean };
  spreads: Spread[];
  params: { bits?: number; group?: number; naming?: "ifa" | "objects" };
  corpus: "full" | "structural";
  objectCount?: number;
  sourceSlug?: string;
};

export type Snap = {
  key: string;
  name: string;
  keywords: string[];
  text: string;
  reversedText: string;
  rank: number;
  meta: Record<string, unknown>;
  assets: { imageUrl?: string };
};

export type Draw = {
  position: Position;
  orientation: "upright" | "reversed";
  object: Snap;
};

export type HexFigure = {
  kind: "hexagram";
  model: "yarrow" | "coins";
  lines: { position: number; value: number; name: string; changing: boolean; bit: number }[];
  primary: Snap;
  relating: Snap | null;
};

export type OduFigure = {
  kind: "odu";
  meji: boolean;
  marks: number[];
  right: Snap;
  left: Snap;
  compound: Snap;
};

export type BitsFigure = { kind: "bits"; groups: { bits: string; object: Snap | null }[] };
export type Figure = HexFigure | OduFigure | BitsFigure;

export type Receipt = {
  remote: "atmospheric" | "custom" | "unavailable" | "off";
  hardware: "os" | "os+browser";
  ritualSamples: number;
  ritualHash: string;
  fingerprint: string;
  rejected: number;
};

export type Interpretation = {
  source: "llm" | "corpus";
  text: string;
  model?: string;
  note?: string;
};

export type FollowUp = {
  role: "user" | "assistant";
  content: string;
  at: string;
  model?: string;
};

export type Reading = {
  id: string;
  createdAt: string;
  question: string;
  title: string;
  method: {
    slug: string;
    name: string;
    tradition: Tradition;
    presentation: Presentation;
    framing: string;
    corpus: "full" | "structural";
  };
  spread: Spread;
  mechanic: string;
  reversals: boolean;
  draws: Draw[];
  figure: Figure | null;
  receipt: Receipt;
  corpusText: string;
  interpretation: Interpretation | null;
  followUps: FollowUp[];
  llmEnabled: boolean;
};

export type ReadingSummary = {
  id: string;
  createdAt: string;
  question: string;
  title: string;
  methodName: string;
  methodSlug: string;
  mechanic: string;
};

export type Settings = {
  llm: {
    enabled: boolean;
    provider: "ollama" | "openai";
    baseUrl: string;
    model: string;
    temperature: number;
    hasKey: boolean;
    keyHint: string | null;
  };
  entropy: { mode: "atmospheric" | "off" | "custom"; customUrl: string };
};

export type EngineInfo = {
  version: number;
  rejection: { tarot: { n: number; space: number; limit: number }; lenormand: { n: number; space: number; limit: number } };
  yarrow: { name: string; value: number; weight: number; total: number }[];
  coins: { name: string; value: number; weight: number; total: number }[];
  ifa: { bits: number; principals: number; figures: number };
  mechanics: { id: MechanicId; name: string; summary: string }[];
};

export type RitualSample = { type: string; t: number; x?: number; y?: number };
