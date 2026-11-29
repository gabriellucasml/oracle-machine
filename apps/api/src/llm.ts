import { IFA_BOUNDARY } from "@oracle/engine";
import type { FollowUp, ReadingDoc, SettingsDoc } from "./types.js";
import { openSeal } from "./secrets.js";

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export function cartomantMessages(reading: ReadingDoc): ChatMessage[] {
  const rules = [
    "You are the cartomant of the Oracle Machine, a private desk for symbolic casts.",
    "Write a connected reading of the cast in front of you. Use the question if one was asked.",
    "Stay with the objects that were actually drawn. Do not invent extra cards, lines, or figures.",
    "You are not a doctor, a lawyer, or a priest. Do not give medical, legal, or sacrificial instructions.",
    "Speak in clear prose, four to seven paragraphs. No headings and no bullet lists. Do not mention being a language model.",
  ];
  if (reading.tradition === "ifa") {
    rules.push(
      `${IFA_BOUNDARY} Do not invent ẹsẹ Ifá, offerings, or the voice of a babaláwo or ìyánífá. If the person asks for those, say this desk does not carry them.`,
    );
  }
  if (reading.tradition === "iching") {
    rules.push("Honor the changing lines as the moving part of the cast. Do not swap the named probability model for a different one.");
  }
  if (reading.tradition === "tarot") rules.push("If a card is reversed, read it reversed.");
  if (reading.tradition === "lenormand") {
    rules.push("Read the cards in combination. The focus is modified by its neighbors.");
  }
  const user = [
    reading.question.trim() ? `Question: ${reading.question.trim()}` : "No question was asked.",
    `Method: ${reading.methodName}`,
    `Spread: ${reading.spread.name}`,
    "Book gloss. Use it as ground. Do not contradict it on names, positions, orientations, or which lines are changing.",
    reading.corpusText,
  ].join("\n\n");
  return [
    { role: "system", content: rules.join("\n\n") },
    { role: "user", content: user },
  ];
}

function clip(error: unknown): string {
  const message = error instanceof Error ? error.message : "The model could not be reached.";
  return message.replace(/\s+/g, " ").slice(0, 180);
}

async function complete(settings: SettingsDoc, messages: ChatMessage[]): Promise<string> {
  const temperature = settings.llm.temperature;
  if (settings.llm.provider === "ollama") {
    const base = settings.llm.baseUrl.replace(/\/$/, "");
    const response = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: settings.llm.model,
        messages,
        stream: false,
        options: { temperature },
      }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!response.ok) throw new Error(`The model returned ${response.status}.`);
    const json = (await response.json()) as { message?: { content?: string } };
    const text = json.message?.content?.trim();
    if (!text) throw new Error("The model returned an empty message.");
    return text;
  }

  const base = settings.llm.baseUrl.replace(/\/$/, "");
  const url = base.endsWith("/v1") ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (settings.llm.apiKeyEnc) headers.authorization = `Bearer ${openSeal(settings.llm.apiKeyEnc)}`;
  const response = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({ model: settings.llm.model, temperature, messages }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`The model returned ${response.status}.`);
  const json = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const text = json.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error("The model returned an empty message.");
  return text;
}

export async function interpretReading(reading: ReadingDoc, settings: SettingsDoc, force: boolean) {
  if (reading.interpretation && !force) {
    if (reading.interpretation.source === "llm" || !settings.llm.enabled) return reading.interpretation;
  }
  if (!settings.llm.enabled) return { source: "corpus" as const, text: reading.corpusText };
  try {
    const text = await complete(settings, cartomantMessages(reading));
    return {
      source: "llm" as const,
      text,
      model: `${settings.llm.provider}:${settings.llm.model}`,
    };
  } catch (error) {
    return {
      source: "corpus" as const,
      text: reading.corpusText,
      note: `The model could not be reached (${clip(error)}). This is the book text.`,
    };
  }
}

function followUpMessages(reading: ReadingDoc, question: string): ChatMessage[] {
  const base = cartomantMessages(reading);
  const messages: ChatMessage[] = [
    {
      role: "system",
      content: [
        base[0]!.content,
        "The person may ask follow-up questions about this cast.",
        "Answer in clear prose, one to four short paragraphs. Stay with the cards, lines, or figures already on the table, including any clarifiers.",
        "Do not invent new draws. Do not restart the whole reading unless they ask you to.",
      ].join("\n\n"),
    },
    base[1]!,
  ];
  if (reading.interpretation?.text) {
    messages.push({ role: "assistant", content: reading.interpretation.text });
  }
  for (const turn of reading.followUps ?? []) {
    messages.push({ role: turn.role, content: turn.content });
  }
  messages.push({ role: "user", content: question });
  return messages;
}

export async function answerFollowUp(
  reading: ReadingDoc,
  settings: SettingsDoc,
  question: string,
): Promise<{ followUps: FollowUp[]; note?: string }> {
  if (!settings.llm.enabled) {
    throw new Error("The cartomant is off. Turn on the model in Settings.");
  }
  const prior = reading.followUps ?? [];
  const askedAt = new Date();
  const userTurn: FollowUp = { role: "user", content: question, at: askedAt };
  try {
    const text = await complete(settings, followUpMessages(reading, question));
    const reply: FollowUp = {
      role: "assistant",
      content: text,
      at: new Date(),
      model: `${settings.llm.provider}:${settings.llm.model}`,
    };
    return { followUps: [...prior, userTurn, reply] };
  } catch (error) {
    throw new Error(clip(error));
  }
}

export async function testModel(settings: SettingsDoc): Promise<string> {
  return complete(settings, [
    { role: "system", content: "Reply with the single word ready." },
    { role: "user", content: "ready?" },
  ]);
}
