import { Client, type Room } from "@colyseus/sdk";
import { createRoomContext } from "@colyseus/react";
import type { Card, Suit } from "../../server/shared/matatu/cards";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:2567";
export const client = new Client(WS_URL);

/** Client-side view of server/src/rooms/schema/MatatuRoomState.ts */
export interface PlayerView {
  sessionId: string;
  seat: number;
  name: string;
  isBot: boolean;
  connected: boolean;
  away: boolean;
  hand?: readonly Card[];
  handCount: number;
  wins: number;
}

export interface TableState {
  phase: "waiting" | "playing" | "finished";
  players: Record<string, PlayerView>;
  hostSeat: number;
  discard: readonly Card[];
  drawPileCount: number;
  currentSeat: number;
  direction: 1 | -1;
  activeSuit: Suit;
  cutSuit: Suit;
  pendingPick: number;
  mayPass: boolean;
  turnNumber: number;
  gameNumber: number;
  turnSeconds: number;
  elapsedSeconds: number;
  history: readonly string[];
  rulesJson: string;
  resultJson: string;
}

export const { RoomProvider, useRoom, useRoomState, useRoomMessage } =
  createRoomContext<any, TableState>();

export type Connect = () => Promise<Room<any, TableState>>;

const TOKEN_KEY = "matatu.reconnectionToken";
export const session = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  save: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};
