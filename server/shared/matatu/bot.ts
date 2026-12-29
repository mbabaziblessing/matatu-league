// Simple computer player, also used to move for inactive players.

import { SUITS, type Suit } from "./cards.ts";
import type { MatatuGame } from "./engine.ts";
import { handPoints, isCutCard } from "./rules.ts";

export function playBotTurn(game: MatatuGame): void {
  const seat = game.current;
  const hand = game.hands[seat];
  // Only cut with a light hand.
  const legal = game
    .legalCards(seat)
    .filter((c) => !isCutCard(c, game.cutSuit, game.rules) || handPoints(hand, game.rules) <= 25);

  if (legal.length === 0) {
    if (game.drawnCardId) game.pass(seat);
    else game.draw(seat);
    return;
  }

  // Shed the heaviest card, keeping suit-changers for later.
  const weight = (c: (typeof legal)[number]) =>
    game.rules.specials[c.rank]?.effect === "changeSuit" ? -1 : game.rules.cardPoints[c.rank];
  const card = legal.reduce((best, c) => (weight(c) > weight(best) ? c : best));
  const held = (suit: Suit) => hand.filter((c) => c.suit === suit && c.id !== card.id).length;
  const suit = SUITS.reduce((best, s) => (held(s) > held(best) ? s : best));
  game.play(seat, card.id, suit);
}
