import { randomInt, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { Room, type Client, type Delayed } from "@colyseus/core";
import { StateView } from "@colyseus/schema";

import { CardSchema, MatatuRoomState, PlayerSchema } from "./schema/MatatuRoomState.ts";
import { MatatuGame } from "../../shared/matatu/engine.ts";
import { playBotTurn } from "../../shared/matatu/bot.ts";
import { validateRuleset, type Ruleset } from "../../shared/matatu/rules.ts";
import type { Card, Suit } from "../../shared/matatu/cards.ts";

const rules: Ruleset = validateRuleset(
  JSON.parse(readFileSync(new URL("../../config/classic-ruleset.json", import.meta.url), "utf8")),
);

const BOT_DELAY_MS = 900;
const RECONNECT_SECONDS = 60;
const VISIBLE_DISCARDS = 6;
const HISTORY_LENGTH = 20;

type RoomState = InstanceType<typeof MatatuRoomState>;
type Player = InstanceType<typeof PlayerSchema>;

export class MatatuRoom extends Room<{ state: RoomState }> {
  maxMessagesPerSecond = 10;

  private game: MatatuGame | null = null;
  private matchId = "";
  private turnTimer?: Delayed;
  private matchTimer?: Delayed;
  private secondTimer?: Delayed;
  private missedTurns = new Map<number, number>();
  private loggedActions = 0;
  // Kept here so cards drawn while a player is disconnected are still visible to them.
  private views = new Map<string, StateView>();

  onCreate(options: { private?: boolean }) {
    this.maxClients = rules.players;
    if (options?.private) this.setPrivate(true);

    this.setState(new MatatuRoomState());
    this.state.phase = "waiting";
    this.state.turnNumber = 0;
    this.state.gameNumber = 0;
    this.state.rulesJson = JSON.stringify(rules);

    this.onMessage("fill_with_bots", (client) => {
      if (this.isHost(client) && this.state.phase === "waiting") this.startMatch();
    });
    this.onMessage("rematch", (client) => {
      if (this.isHost(client) && this.state.phase === "finished") this.startMatch();
    });
    this.onMessage("play", (client, message: { cardId?: unknown; suit?: unknown }) => {
      const { cardId, suit } = message ?? {};
      if (typeof cardId !== "string") return;
      this.act(client, (game, seat) => game.play(seat, cardId, suit as Suit | undefined));
    });
    this.onMessage("draw", (client) => this.act(client, (game, seat) => game.draw(seat)));
    this.onMessage("pass", (client) => this.act(client, (game, seat) => game.pass(seat)));
    this.onMessage("resume", (client) => {
      const player = this.playerFor(client);
      if (!player?.away) return;
      player.away = false;
      this.missedTurns.delete(player.seat);
      if (this.game?.current === player.seat) this.scheduleTurn();
    });
  }

  onJoin(client: Client, options: { name?: unknown }) {
    const seat = [0, 1, 2, 3].find((s) => !this.seat(s));
    if (seat === undefined || this.state.phase !== "waiting") {
      throw new Error("This table is not accepting players");
    }

    const player = new PlayerSchema();
    player.sessionId = client.sessionId;
    player.seat = seat;
    player.name = cleanName(options?.name);
    player.isBot = false;
    player.connected = true;
    player.away = false;
    player.handCount = 0;
    player.wins = 0;
    this.state.players.set(String(seat), player);

    client.view = new StateView();
    client.view.add(player);
    this.views.set(client.sessionId, client.view);

    if (this.humans().length === 1) this.state.hostSeat = seat;
    if (this.state.phase === "waiting" && this.humans().length === rules.players) this.startMatch();
  }

  onDrop(client: Client) {
    const player = this.playerFor(client);
    if (!player) return;
    player.connected = false;
    this.allowReconnection(client, RECONNECT_SECONDS);
  }

  onReconnect(client: Client) {
    const player = this.playerFor(client);
    if (player) player.connected = true;
  }

  onLeave(client: Client) {
    const player = this.playerFor(client);
    if (!player) return;
    const seat = player.seat;
    this.views.delete(client.sessionId);

    if (this.state.phase === "playing") {
      // A computer player finishes the hand.
      player.sessionId = "";
      player.name = `${player.name} (computer)`;
      player.isBot = true;
      player.connected = false;
      player.away = false;
      if (this.game?.current === seat) this.scheduleTurn();
    } else {
      this.state.players.delete(String(seat));
    }

    const next = this.humans()[0];
    if (this.state.hostSeat === seat && next) this.state.hostSeat = next.seat;
  }

  // ── Match lifecycle ─────────────────────────────────────────

  private startMatch() {
    for (let seat = 0; seat < rules.players; seat++) {
      const existing = this.seat(seat);
      if (existing && !existing.isBot) continue;
      const bot = new PlayerSchema();
      const name = `Computer ${seat + 1}`;
      bot.sessionId = "";
      bot.seat = seat;
      bot.name = name;
      bot.wins = existing?.name === name ? existing.wins : 0;
      bot.isBot = true;
      bot.connected = false;
      bot.away = false;
      this.state.players.set(String(seat), bot);
    }
    this.lock();

    this.matchId = randomUUID();
    this.game = new MatatuGame(rules, (max) => randomInt(max));
    this.missedTurns.clear();
    this.loggedActions = 0;
    this.humans().forEach((p) => (p.away = false));
    this.state.phase = "playing";
    this.state.gameNumber++;
    this.state.resultJson = "";
    this.state.history.clear();
    this.state.discard.clear();
    this.state.cutSuit = this.game.cutSuit;
    this.state.elapsedSeconds = 0;

    this.matchTimer?.clear();
    this.secondTimer?.clear();
    this.secondTimer = this.clock.setInterval(() => this.state.elapsedSeconds++, 1000);
    if (rules.time.matchMinutes > 0) {
      this.matchTimer = this.clock.setTimeout(() => {
        this.game?.finishByTime();
        this.afterMove();
      }, rules.time.matchMinutes * 60_000);
    }

    this.sync();
    this.scheduleTurn();
  }

  private act(
    client: Client,
    move: (game: MatatuGame, seat: number) => ReturnType<MatatuGame["play"]>,
  ) {
    const player = this.playerFor(client);
    if (!player || !this.game || this.state.phase !== "playing") return;

    const outcome = move(this.game, player.seat);
    if (!outcome.ok) {
      client.send("rejected", outcome.error);
      return;
    }
    this.missedTurns.delete(player.seat);
    player.away = false;
    this.afterMove();
  }

  private scheduleTurn() {
    this.turnTimer?.clear();
    if (!this.game || this.game.result) return;

    const player = this.seat(this.game.current)!;
    const automatic = player.isBot || player.away;
    this.state.turnNumber++;
    this.state.turnSeconds = automatic ? 0 : rules.time.turnSeconds;

    this.turnTimer = this.clock.setTimeout(
      () => this.autoMove(),
      automatic ? BOT_DELAY_MS : rules.time.turnSeconds * 1000,
    );
  }

  /** Computer turn, or an inactive player's turn timing out. */
  private autoMove() {
    const game = this.game!;
    const player = this.seat(game.current)!;

    if (player.isBot || player.away) {
      playBotTurn(game);
    } else {
      const missed = (this.missedTurns.get(player.seat) ?? 0) + 1;
      this.missedTurns.set(player.seat, missed);
      player.away = missed >= rules.time.maxMissedTurns;
      // A timeout never plays a card for the player: they pass, or draw (taking any pick).
      if (game.drawnCardId) game.pass(player.seat);
      else {
        game.draw(player.seat);
        if (game.drawnCardId) game.pass(player.seat);
      }
    }
    this.afterMove();
  }

  private afterMove() {
    this.sync();
    if (!this.game?.result) {
      this.scheduleTurn();
      return;
    }
    this.turnTimer?.clear();
    this.matchTimer?.clear();
    this.secondTimer?.clear();
    this.state.phase = "finished";
    this.state.resultJson = JSON.stringify(this.game.result);
    this.seat(this.game.result.standings[0].seat)!.wins++;

    // Verified match record. Delivery to the player platform is not built yet.
    console.log(JSON.stringify({
      event: "match_result",
      matchId: this.matchId,
      roomId: this.roomId,
      rulesetId: rules.id,
      reason: this.game.result.reason,
      standings: this.game.result.standings.map((s) => ({
        position: s.position,
        points: s.points,
        name: this.seat(s.seat)?.name,
        isBot: this.seat(s.seat)?.isBot,
      })),
      actions: this.game.actions.length,
    }));
  }

  // ── State synchronisation ───────────────────────────────────

  private sync() {
    const game = this.game!;
    this.state.currentSeat = game.current;
    this.state.direction = game.direction;
    this.state.activeSuit = game.activeSuit;
    this.state.pendingPick = game.pendingPick;
    this.state.mayPass = game.drawnCardId !== null;
    this.state.drawPileCount = game.stock.length;

    this.state.players.forEach((player: Player) => this.syncHand(player, game.hands[player.seat]));

    const visible = game.discard.slice(-VISIBLE_DISCARDS);
    if (visible.map((c) => c.id).join() !== Array.from(this.state.discard, (c) => c!.id).join()) {
      this.state.discard.clear();
      visible.forEach((card) => this.state.discard.push(toSchema(card)));
    }

    for (; this.loggedActions < game.actions.length; this.loggedActions++) {
      const action = game.actions[this.loggedActions];
      this.state.history.push(game.describe(action, this.seat(action.seat)!.name));
      if (this.state.history.length > HISTORY_LENGTH) this.state.history.shift();
    }
  }

  private syncHand(player: Player, hand: Card[]) {
    const view = this.views.get(player.sessionId);
    for (let i = player.hand.length - 1; i >= 0; i--) {
      if (!hand.some((c) => c.id === player.hand[i]!.id)) player.hand.splice(i, 1);
    }
    for (const card of hand) {
      if (player.hand.some((c) => c!.id === card.id)) continue;
      const schemaCard = toSchema(card);
      player.hand.push(schemaCard);
      view?.add(schemaCard);
    }
    player.handCount = hand.length;
  }

  // ── Helpers ─────────────────────────────────────────────────

  private seat(seat: number): Player | undefined {
    return this.state.players.get(String(seat));
  }

  private playerFor(client: Client): Player | undefined {
    return Array.from(this.state.players.values() as Iterable<Player>).find(
      (p) => p.sessionId === client.sessionId,
    );
  }

  private humans(): Player[] {
    return Array.from(this.state.players.values() as Iterable<Player>).filter((p) => !p.isBot);
  }

  private isHost(client: Client): boolean {
    return this.playerFor(client)?.seat === this.state.hostSeat;
  }
}

function toSchema(card: Card) {
  const schema = new CardSchema();
  schema.id = card.id;
  schema.suit = card.suit;
  schema.rank = card.rank;
  return schema;
}

function cleanName(name: unknown): string {
  const cleaned = typeof name === "string" ? name.replace(/[^\p{L}\p{N} _.-]/gu, "").trim() : "";
  return cleaned.slice(0, 16) || "Player";
}
