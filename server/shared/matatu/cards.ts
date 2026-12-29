// Card primitives shared by the server and the web client.

export const SUITS = ["spades", "hearts", "diamonds", "clubs"] as const;
export const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"] as const;

export type Suit = (typeof SUITS)[number];
export type Rank = (typeof RANKS)[number] | "JOKER";

export interface Card {
  id: string;
  suit: Suit | "joker";
  rank: Rank;
}

/** Returns an integer in [0, max). The server supplies a cryptographic one. */
export type RandomInt = (max: number) => number;

export const SUIT_SYMBOL: Record<Suit | "joker", string> = {
  spades: "♠\uFE0E",
  hearts: "♥\uFE0E",
  diamonds: "♦\uFE0E",
  clubs: "♣\uFE0E",
  joker: "★",
};

export function cardId(suit: Card["suit"], rank: Rank): string {
  return `${suit}_${rank}`;
}

export function cardName(card: Card): string {
  return card.rank === "JOKER" ? "Joker" : `${card.rank}${SUIT_SYMBOL[card.suit]}`;
}

export function buildDeck(jokers: number): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) deck.push({ id: cardId(suit, rank), suit, rank });
  }
  for (let i = 0; i < jokers; i++) {
    deck.push({ id: `joker_${i}`, suit: "joker", rank: "JOKER" });
  }
  return deck;
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(items: T[], randomInt: RandomInt): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
