import { EngineError } from "./bytes.js";
import { CounterStream } from "./stream.js";

export function indexForTicket(weights: readonly number[], ticket: number): number {
  if (!Number.isInteger(ticket) || ticket < 0) throw new EngineError("Ticket is out of range.");
  let acc = 0;
  for (let i = 0; i < weights.length; i++) {
    const weight = weights[i]!;
    if (!Number.isInteger(weight) || weight < 0) {
      throw new EngineError("Weights must be non-negative integers.");
    }
    acc += weight;
    if (ticket < acc) return i;
  }
  throw new EngineError("Ticket is out of range.");
}

export function weightedIndex(stream: CounterStream, weights: readonly number[]): number {
  let total = 0;
  for (const weight of weights) {
    if (!Number.isInteger(weight) || weight < 0) {
      throw new EngineError("Weights must be non-negative integers.");
    }
    total += weight;
  }
  if (total <= 0) throw new EngineError("Total weight must be positive.");
  return indexForTicket(weights, stream.below(total));
}

/** Fisher–Yates. Each swap index is drawn with rejection sampling. */
export function fisherYates<T>(stream: CounterStream, items: readonly T[]): T[] {
  const deck = items.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = stream.below(i + 1);
    const current = deck[i]!;
    deck[i] = deck[j]!;
    deck[j] = current;
  }
  return deck;
}

export type Orientation = "upright" | "reversed";

export type DeckDraw<T> = {
  item: T;
  orientation: Orientation;
};

/**
 * Shuffle the whole population, deal `count` cards from the top,
 * then flip a fair coin for reversal when reversals are in play.
 */
export function drawDeck<T>(
  stream: CounterStream,
  items: readonly T[],
  count: number,
  reversals: boolean,
): DeckDraw<T>[] {
  if (!Number.isInteger(count) || count <= 0) throw new EngineError("Deal at least one card.");
  if (count > items.length) throw new EngineError("The spread deals more cards than the deck holds.");
  const shuffled = fisherYates(stream, items);
  return shuffled.slice(0, count).map((item) => ({
    item,
    orientation: reversals && stream.below(2) === 1 ? "reversed" : "upright",
  }));
}

/** Shuffle what remains after excluding keys already on the table, then deal. */
export function drawRemaining<T extends { key: string }>(
  stream: CounterStream,
  items: readonly T[],
  count: number,
  excludeKeys: readonly string[],
  reversals: boolean,
): DeckDraw<T>[] {
  const blocked = new Set(excludeKeys);
  const remaining = items.filter((item) => !blocked.has(item.key));
  if (remaining.length === 0) throw new EngineError("The deck has no cards left to deal.");
  if (count > remaining.length) {
    throw new EngineError("There are not enough cards left for that many clarifiers.");
  }
  return drawDeck(stream, remaining, count, reversals);
}

export function drawWeighted<T extends { weight: number }>(
  stream: CounterStream,
  items: readonly T[],
  count: number,
): T[] {
  if (!Number.isInteger(count) || count <= 0) throw new EngineError("Throw at least once.");
  const pool = items.filter((item) => item.weight > 0);
  if (pool.length === 0) throw new EngineError("Every weight is zero.");
  const weights = pool.map((item) => item.weight);
  const drawn: T[] = [];
  for (let i = 0; i < count; i++) drawn.push(pool[weightedIndex(stream, weights)]!);
  return drawn;
}
