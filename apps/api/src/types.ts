import type { MechanicId } from "@oracle/engine";

export type Tradition = "tarot" | "lenormand" | "iching" | "ifa" | "custom";
export type Presentation = "tarot" | "lenormand" | "hexagram" | "odu" | "text" | "image";
export type CorpusKind = "full" | "structural";

export type Position = {
  name: string;
  prompt: string;
};

export type Spread = {
  id: string;
  name: string;
  summary: string;
  positions: Position[];
};

export type MethodParams = {
  bits?: number;
  group?: number;
  naming?: "ifa" | "objects";
};

export type MethodDoc = {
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
  params: MethodParams;
  corpus: CorpusKind;
  sourceSlug?: string;
};

export type ObjectDoc = {
  methodSlug: string;
  key: string;
  name: string;
  keywords: string[];
  text: string;
  reversedText: string;
  weight: number;
  rank: number;
  meta: Record<string, unknown>;
  assets: { imageUrl?: string };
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
  lines: {
    position: number;
    value: number;
    name: string;
    changing: boolean;
    bit: number;
  }[];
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

export type BitsFigure = {
  kind: "bits";
  groups: { bits: string; object: Snap | null }[];
};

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
  at: Date;
  model?: string;
};

export type ReadingDoc = {
  createdAt: Date;
  question: string;
  title: string;
  methodSlug: string;
  methodName: string;
  tradition: Tradition;
  presentation: Presentation;
  framing: string;
  corpusKind: CorpusKind;
  spread: Spread;
  mechanic: string;
  reversals: boolean;
  draws: Draw[];
  figure: Figure | null;
  receipt: Receipt;
  corpusText: string;
  interpretation: Interpretation | null;
  followUps?: FollowUp[];
};

export type SettingsDoc = {
  _id: "app";
  llm: {
    enabled: boolean;
    provider: "ollama" | "openai";
    baseUrl: string;
    model: string;
    temperature: number;
    apiKeyEnc?: string;
  };
  entropy: {
    mode: "atmospheric" | "off" | "custom";
    customUrl: string;
  };
};

export function snapOf(object: ObjectDoc): Snap {
  return {
    key: object.key,
    name: object.name,
    keywords: object.keywords,
    text: object.text,
    reversedText: object.reversedText,
    rank: object.rank,
    meta: object.meta,
    assets: object.assets ?? {},
  };
}
