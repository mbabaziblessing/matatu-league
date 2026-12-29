// Authoritative Matatu game. No networking here, so it can be unit tested.

import {
  SUITS, buildDeck, cardName, shuffle,
  type Card, type RandomInt, type Suit,
} from "./cards.ts";
import { handPoints, isCutCard, isLegalPlay, type Ruleset, type TableContext } from "./rules.ts";

export type EndReason = "empty-hand" | "cut" | "stock-empty" | "time-limit";

export interface Standing {
  seat: number;
  position: number;
  points: number;
  cards: Card[];
}

export interface GameResult {
  reason: EndReason;
  standings: Standing[];
}

export interface GameAction {
  seat: number;
  type: "play" | "draw" | "pass";
  card?: Card;
  suit?: Suit;
  count?: number;
}

export type MoveResult = { ok: true } | { ok: false; error: string };

const reject = (error: string): MoveResult => ({ ok: false, error });
const OK: MoveResult = { ok: true };

export class MatatuGame {
  readonly hands: Card[][];
  stock: Card[];
  discard: Card[];
  readonly cutSuit: Suit;
  activeSuit: Suit;
  direction: 1 | -1;
  current: number;
  pendingPick = 0;
  /** Set when the player just drew a card they may still play (or pass). */
  drawnCardId: string | null = null;
  result: GameResult | null = null;
  readonly actions: GameAction[] = [];

  readonly rules: Ruleset;
  private randomInt: RandomInt;

  constructor(rules: Ruleset, randomInt: RandomInt, deck?: Card[]) {
    this.rules = rules;
    this.randomInt = randomInt;
    const cards = deck ? [...deck] : shuffle(buildDeck(rules.jokers), randomInt);

    this.hands = Array.from({ length: rules.players }, () => []);
    for (let i = 0; i < rules.handSize; i++) {
      for (const hand of this.hands) hand.push(cards.shift()!);
    }

    // The starting card must be plain: it sets the cutting suit and has no effect.
    const startIndex = cards.findIndex(
      (c) => c.suit !== "joker" && !rules.specials[c.rank] && c.rank !== rules.cutting.rank,
    );
    const [start] = cards.splice(Math.max(startIndex, 0), 1);
    this.discard = [start];
    this.stock = cards;
    this.cutSuit = start.suit === "joker" ? "spades" : start.suit;
    this.activeSuit = this.cutSuit;
    this.direction = rules.direction;
    this.current = randomInt(rules.players);
  }

  get top(): Card {
    return this.discard[this.discard.length - 1];
  }

  get table(): TableContext {
    return {
      top: this.top,
      activeSuit: this.activeSuit,
      pendingPick: this.pendingPick,
      cutSuit: this.cutSuit,
    };
  }

  legalCards(seat: number): Card[] {
    if (this.result || seat !== this.current) return [];
    const hand = this.hands[seat];
    return hand.filter(
      (c) =>
        (!this.drawnCardId || c.id === this.drawnCardId) &&
        isLegalPlay(c, hand, this.table, this.rules),
    );
  }

  play(seat: number, cardId: string, suit?: Suit): MoveResult {
    const turnError = this.turnError(seat);
    if (turnError) return reject(turnError);

    const hand = this.hands[seat];
    const card = hand.find((c) => c.id === cardId);
    if (!card) return reject("You do not hold that card");
    if (!this.legalCards(seat).includes(card)) return reject("That card cannot be played now");

    const special = this.rules.specials[card.rank];
    if (special?.effect === "changeSuit" && !SUITS.includes(suit as Suit)) {
      return reject("Choose a suit");
    }

    hand.splice(hand.indexOf(card), 1);
    this.discard.push(card);
    this.drawnCardId = null;
    if (card.suit !== "joker") this.activeSuit = card.suit;
    if (special?.effect === "changeSuit") {
      this.activeSuit = suit!;
      this.pendingPick = 0;
    }
    this.actions.push({
      seat, type: "play", card,
      suit: special?.effect === "changeSuit" ? suit : undefined,
    });

    if (hand.length === 0) {
      this.finish("empty-hand", seat);
    } else if (isCutCard(card, this.cutSuit, this.rules)) {
      this.finish("cut", seat);
    } else {
      let steps = 1;
      if (special?.effect === "pick") this.pendingPick += special.count;
      if (special?.effect === "reverse") this.direction = this.direction === 1 ? -1 : 1;
      if (special?.effect === "skip") steps = 2;
      this.advance(steps);
    }
    return OK;
  }

  /** Draw one card, or take the whole pending pick. */
  draw(seat: number): MoveResult {
    const turnError = this.turnError(seat);
    if (turnError) return reject(turnError);
    if (this.drawnCardId) return reject("You already drew: play that card or pass");

    const picking = this.pendingPick > 0;
    const wanted = picking ? this.pendingPick : 1;
    let drawn: Card | undefined;
    let count = 0;
    for (; count < wanted; count++) {
      if (this.stock.length === 0) this.recycle();
      const card = this.stock.pop();
      if (!card) break;
      drawn = card;
      this.hands[seat].push(card);
    }
    this.pendingPick = 0;
    this.actions.push({ seat, type: "draw", count });

    if (count < wanted && this.rules.drawing.whenStockEmpty === "count") {
      this.finish("stock-empty", seat);
      return OK;
    }
    if (
      !picking && drawn && this.rules.drawing.drawnCardPlayable &&
      isLegalPlay(drawn, this.hands[seat], this.table, this.rules)
    ) {
      this.drawnCardId = drawn.id;
    } else {
      this.advance(1);
    }
    return OK;
  }

  pass(seat: number): MoveResult {
    const turnError = this.turnError(seat);
    if (turnError) return reject(turnError);
    if (!this.drawnCardId) return reject("Draw a card before passing");
    this.drawnCardId = null;
    this.actions.push({ seat, type: "pass" });
    this.advance(1);
    return OK;
  }

  finishByTime(): void {
    if (!this.result) this.finish("time-limit", this.current);
  }

  describe(action: GameAction, name: string): string {
    if (action.type === "pass") return `${name} passed`;
    if (action.type === "draw") {
      return `${name} drew ${action.count} card${action.count === 1 ? "" : "s"}`;
    }
    const called = action.suit ? ` and called ${action.suit}` : "";
    return `${name} played ${cardName(action.card!)}${called}`;
  }

  private turnError(seat: number): string | null {
    if (this.result) return "The match is over";
    if (seat !== this.current) return "It is not your turn";
    return null;
  }

  private advance(steps: number) {
    const n = this.rules.players;
    this.current = (((this.current + this.direction * steps) % n) + n) % n;
  }

  /** Reshuffle the discard pile (except the top card) into the stock. */
  private recycle() {
    if (this.rules.drawing.whenStockEmpty !== "reshuffle" || this.discard.length <= 1) return;
    this.stock = shuffle(this.discard.splice(0, this.discard.length - 1), this.randomInt);
  }

  /**
   * Ranking: an emptied hand wins outright; otherwise lowest points, then fewest
   * cards, then turn order starting from the player who ended the match.
   */
  private finish(reason: EndReason, endedBy: number) {
    const n = this.rules.players;
    const distance = (seat: number) => ((((seat - endedBy) * this.direction) % n) + n) % n;
    const standings = this.hands.map((hand, seat) => ({
      seat,
      position: 0,
      points: handPoints(hand, this.rules),
      cards: [...hand],
    }));
    standings.sort((a, b) => {
      if (reason === "empty-hand" && (a.seat === endedBy || b.seat === endedBy)) {
        return a.seat === endedBy ? -1 : 1;
      }
      return a.points - b.points || a.cards.length - b.cards.length || distance(a.seat) - distance(b.seat);
    });
    standings.forEach((s, i) => (s.position = i + 1));
    this.result = { reason, standings };
    this.pendingPick = 0;
    this.drawnCardId = null;
  }
}
