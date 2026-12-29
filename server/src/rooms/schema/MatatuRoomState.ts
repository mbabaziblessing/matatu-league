import { schema } from "@colyseus/schema";

export const CardSchema = schema({
  id: "string",
  suit: "string",
  rank: "string",
});

export const PlayerSchema = schema({
  sessionId: "string",
  seat: "number",
  name: "string",
  isBot: "boolean",
  connected: "boolean",
  away: "boolean",                           // missed too many turns
  hand: { array: CardSchema, view: true },   // private: only its owner receives it
  handCount: "number",                       // public
  wins: "number",                            // games won at this table
});

export const MatatuRoomState = schema({
  phase: "string",            // "waiting" | "playing" | "finished"
  players: { map: PlayerSchema },
  hostSeat: "number",
  discard: { array: CardSchema }, // last few cards only
  drawPileCount: "number",
  currentSeat: "number",
  direction: "number",
  activeSuit: "string",
  cutSuit: "string",
  pendingPick: "number",
  mayPass: "boolean",         // current player drew a card they may still play
  turnNumber: "number",
  gameNumber: "number",       // counts rematches at this table
  turnSeconds: "number",
  elapsedSeconds: "number",
  history: { array: "string" },
  rulesJson: "string",
  resultJson: "string",       // GameResult, set once the server ends the match
});
