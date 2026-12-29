import { test } from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";

import { buildDeck, shuffle, type Card, type Rank, type Suit } from "../shared/matatu/cards.ts";
import { validateRuleset, type Ruleset } from "../shared/matatu/rules.ts";
import { MatatuGame } from "../shared/matatu/engine.ts";
import { playBotTurn } from "../shared/matatu/bot.ts";

const base = validateRuleset(
  JSON.parse(readFileSync(new URL("../config/classic-ruleset.json", import.meta.url), "utf8")),
);
const rng = (max: number) => randomInt(max);
const card = (rank: Rank, suit: Suit): Card => ({ id: `${suit}_${rank}`, rank, suit });

/** A game with a chosen start card and hands; seat 0 to play. */
function setup(hands: Card[][], start = card("5", "hearts"), rules: Ruleset = base) {
  const game = new MatatuGame(rules, () => 0);
  hands.forEach((hand, seat) => game.hands[seat].splice(0, game.hands[seat].length, ...hand));
  game.discard = [start];
  game.activeSuit = start.suit as Suit;
  Object.assign(game, { cutSuit: start.suit });
  const used = new Set([start, ...hands.flat()].map((c) => c.id));
  game.stock = buildDeck(0).filter((c) => !used.has(c.id));
  return game;
}
const filler = [card("3", "clubs"), card("4", "clubs")];

test("shuffle keeps every card exactly once", () => {
  const ids = shuffle(buildDeck(0), rng).map((c) => c.id);
  assert.equal(ids.length, 52);
  assert.equal(new Set(ids).size, 52);
});

test("deals seven cards to four players and starts on a plain card", () => {
  for (let i = 0; i < 200; i++) {
    const game = new MatatuGame(base, rng);
    assert.deepEqual(game.hands.map((h) => h.length), [7, 7, 7, 7]);
    assert.equal(game.stock.length, 52 - 28 - 1);
    assert.equal(base.specials[game.top.rank], undefined);
    assert.notEqual(game.top.rank, "7");
  }
});

test("accepts suit or rank matches and rejects everything else", () => {
  const game = setup([[card("9", "hearts"), card("5", "clubs"), card("9", "clubs")], filler, filler, filler]);
  assert.equal(game.play(0, "clubs_9").ok, false);
  assert.equal(game.play(1, "clubs_3").ok, false, "out of turn");
  assert.equal(game.play(0, "spades_K").ok, false, "card not held");
  assert.equal(game.play(0, "clubs_5").ok, true);
  assert.equal(game.current, 1);
  assert.equal(game.play(0, "clubs_9").ok, false, "duplicate action after turn passed");
});

test("8 skips and Jack reverses", () => {
  const skip = setup([[card("8", "hearts"), ...filler], filler, filler, filler]);
  skip.play(0, "hearts_8");
  assert.equal(skip.current, 2);

  const reverse = setup([[card("J", "hearts"), ...filler], filler, filler, filler]);
  reverse.play(0, "hearts_J");
  assert.equal(reverse.direction, -1);
  assert.equal(reverse.current, 3);
});

test("2 makes the next player pick, and 2s stack", () => {
  const game = setup([
    [card("2", "hearts"), ...filler],
    [card("2", "spades"), card("9", "hearts")],
    [card("9", "spades")],
    filler,
  ]);
  game.play(0, "hearts_2");
  assert.equal(game.play(1, "hearts_9").ok, false);
  assert.equal(game.play(1, "spades_2").ok, true);
  assert.equal(game.pendingPick, 4);
  assert.equal(game.draw(2).ok, true);
  assert.equal(game.hands[2].length, 5);
  assert.equal(game.pendingPick, 0);
  assert.equal(game.current, 3);
});

test("Ace plays on anything and calls the suit", () => {
  const game = setup([[card("A", "clubs"), ...filler], [card("9", "hearts"), card("9", "spades")], filler, filler]);
  assert.equal(game.play(0, "clubs_A").ok, false, "suit required");
  assert.equal(game.play(0, "clubs_A", "spades").ok, true);
  assert.equal(game.play(1, "hearts_9").ok, false);
  assert.equal(game.play(1, "spades_9").ok, true);
});

test("cutting ends the match and the lowest hand wins", () => {
  const game = setup([
    [card("7", "hearts"), card("K", "clubs")], // 13
    [card("3", "spades")],                      // 3
    [card("2", "clubs")],                       // 25
    [card("A", "spades")],                      // 15
  ]);
  assert.equal(game.play(0, "hearts_7").ok, true);
  assert.equal(game.result?.reason, "cut");
  assert.deepEqual(game.result?.standings.map((s) => s.seat), [1, 0, 3, 2]);
  assert.equal(game.draw(1).ok, false, "no moves after the match ends");
});

test("a configured cut limit blocks a heavy hand", () => {
  const rules = { ...base, cutting: { ...base.cutting, maxHandPoints: 10 } };
  const game = setup([[card("7", "hearts"), card("K", "clubs")], filler, filler, filler], undefined, rules);
  assert.equal(game.play(0, "hearts_7").ok, false);
});

test("the cut has no point limit, for players or the computer", () => {
  const heavy = [card("K", "clubs"), card("2", "clubs"), card("A", "clubs")]; // 53 points
  for (const move of [(g: MatatuGame) => g.play(0, "hearts_7"), playBotTurn]) {
    const game = setup([[card("7", "hearts"), card("K", "clubs"), card("2", "clubs")], heavy, filler, filler]);
    move(game);
    assert.equal(game.result?.reason, "cut");
  }
});

test("an Ace cannot cancel a pick", () => {
  const game = setup([[card("2", "hearts"), ...filler], [card("A", "hearts"), card("9", "spades")], filler, filler]);
  game.play(0, "hearts_2");
  assert.equal(game.play(1, "hearts_A", "clubs").ok, false);
  assert.equal(game.pendingPick, 2);
});

test("emptying your hand wins", () => {
  const game = setup([[card("9", "hearts")], filler, filler, filler]);
  game.play(0, "hearts_9");
  assert.equal(game.result?.reason, "empty-hand");
  assert.equal(game.result?.standings[0].seat, 0);
});

test("draw-then-play is configurable", () => {
  const rules = { ...base, drawing: { ...base.drawing, drawnCardPlayable: true } };
  const game = setup([[card("K", "clubs")], filler, filler, filler], undefined, rules);
  game.stock = [card("9", "hearts")];
  game.draw(0);
  assert.equal(game.current, 0);
  assert.equal(game.draw(0).ok, false);
  assert.equal(game.pass(0).ok, true);
  assert.equal(game.current, 1);
});

test("an invalid ruleset is refused", () => {
  assert.throws(() => validateRuleset({ ...base, handSize: 20 }));
});

test("full four-player matches finish without losing cards", () => {
  for (let i = 0; i < 500; i++) {
    const game = new MatatuGame(base, rng);
    for (let turn = 0; turn < 2000 && !game.result; turn++) playBotTurn(game);
    assert.ok(game.result, "match should finish");
    const all = [...game.stock, ...game.discard, ...game.hands.flat()].map((c) => c.id);
    assert.equal(new Set(all).size, 52);
    assert.equal(all.length, 52);
  }
});
