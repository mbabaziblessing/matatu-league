// The configurable Matatu ruleset and the legal-move check.
// Nothing here is hardcoded to one household's rules: see server/config/classic-ruleset.json.

import { RANKS, type Card, type Rank, type Suit } from "./cards.ts";

export type SpecialEffect =
  | { effect: "pick"; count: number }
  | { effect: "skip" }
  | { effect: "reverse" }
  | { effect: "changeSuit" };

export interface Ruleset {
  id: string;
  name: string;
  version: number;
  /** "draft" rulesets must be reviewed before any competitive use. */
  status: "draft" | "approved";
  players: 4;
  jokers: number;
  handSize: number;
  direction: 1 | -1;
  matching: { bySuit: boolean; byRank: boolean };
  specials: Partial<Record<Rank, SpecialEffect>>;
  picking: { stacking: boolean; sameRankOnly: boolean; aceCancels: boolean };
  drawing: { drawnCardPlayable: boolean; whenStockEmpty: "reshuffle" | "count" };
  cutting: { enabled: boolean; rank: Rank; maxHandPoints: number | null };
  finishing: { canFinishOnSpecial: boolean };
  cardPoints: Record<Rank, number>;
  time: { turnSeconds: number; matchMinutes: number; maxMissedTurns: number };
}

export function validateRuleset(input: unknown): Ruleset {
  const r = input as Ruleset;
  const fail = (why: string): never => {
    throw new Error(`Invalid Matatu ruleset: ${why}`);
  };
  const int = (v: unknown, min: number) => Number.isInteger(v) && (v as number) >= min;

  if (!r?.id || !r.name) fail("id and name are required");
  if (r.status !== "draft" && r.status !== "approved") fail("status must be draft or approved");
  if (r.players !== 4) fail("only four-player tables are supported");
  if (!int(r.jokers, 0) || r.jokers > 4) fail("jokers must be 0-4");
  if (!int(r.handSize, 1) || r.handSize * r.players > 40) fail("handSize does not fit the deck");
  if (r.direction !== 1 && r.direction !== -1) fail("direction must be 1 or -1");
  if (!r.matching?.bySuit && !r.matching?.byRank) fail("enable at least one matching rule");
  if (!r.specials || !r.picking || !r.drawing || !r.cutting || !r.finishing) fail("missing section");
  for (const special of Object.values(r.specials)) {
    if (!["pick", "skip", "reverse", "changeSuit"].includes(special.effect)) fail("unknown effect");
    if (special.effect === "pick" && !int(special.count, 1)) fail("pick count must be positive");
  }
  for (const rank of [...RANKS, "JOKER"] as Rank[]) {
    if (!int(r.cardPoints?.[rank], 0)) fail(`cardPoints.${rank} is required`);
  }
  if (!int(r.time?.turnSeconds, 5)) fail("time.turnSeconds must be at least 5");
  if (!int(r.time.matchMinutes, 0)) fail("time.matchMinutes must be 0 (off) or more");
  if (!int(r.time.maxMissedTurns, 1)) fail("time.maxMissedTurns must be at least 1");
  return r;
}

export function handPoints(hand: readonly Card[], rules: Ruleset): number {
  return hand.reduce((sum, card) => sum + rules.cardPoints[card.rank], 0);
}

export interface TableContext {
  top: Card;
  /** The suit that must be followed (differs from top.suit after a suit call). */
  activeSuit: Suit;
  pendingPick: number;
  cutSuit: Suit;
}

export function isCutCard(card: Card, cutSuit: Suit, rules: Ruleset): boolean {
  return rules.cutting.enabled && card.rank === rules.cutting.rank && card.suit === cutSuit;
}

/** The single source of truth for legal moves. The server decides; the client only highlights. */
export function isLegalPlay(
  card: Card,
  hand: readonly Card[],
  table: TableContext,
  rules: Ruleset,
): boolean {
  const special = rules.specials[card.rank];
  const sameSuit = rules.matching.bySuit && card.suit === table.activeSuit;
  const sameRank = rules.matching.byRank && card.rank === table.top.rank;
  const anyCard = card.rank === "JOKER" || special?.effect === "changeSuit";

  if (hand.length === 1 && special && !rules.finishing.canFinishOnSpecial) return false;

  if (table.pendingPick > 0) {
    if (special?.effect === "changeSuit") return rules.picking.aceCancels;
    if (special?.effect !== "pick" || !rules.picking.stacking) return false;
    if (rules.picking.sameRankOnly) return card.rank === table.top.rank;
    return anyCard || sameSuit || sameRank;
  }

  // Following a joker: it has no suit of its own, so the active suit still applies.
  if (!anyCard && !sameSuit && !sameRank) return false;

  if (isCutCard(card, table.cutSuit, rules) && rules.cutting.maxHandPoints !== null) {
    const rest = hand.filter((c) => c.id !== card.id);
    if (handPoints(rest, rules) > rules.cutting.maxHandPoints) return false;
  }
  return true;
}
