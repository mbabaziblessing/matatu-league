import { useEffect, useMemo, useState } from "react";
import "../table.css";
import { SUITS, type Card, type Suit } from "../../../server/shared/matatu/cards";
import { isCutCard, isLegalPlay, type Ruleset } from "../../../server/shared/matatu/rules";
import type { GameResult } from "../../../server/shared/matatu/engine";
import { useRoom, useRoomState } from "../colyseus";
import { beep } from "../sound";
import { BottomBar } from "./BottomBar";
import { Hand } from "./Hand";
import { Modal } from "./Modal";
import { Piles } from "./Piles";
import { PlayerSeat } from "./PlayerSeat";
import { SuitIcon } from "./PlayingCard";
import { Results } from "./Results";
import { TablePanels } from "./TablePanels";
import { TopBar, type Panel } from "./TopBar";
import { WaitingRoom } from "./WaitingRoom";
import { useTableEvents } from "./useTableEvents";

export function Table({ onLeave }: { onLeave: () => void }) {
  const { room, error } = useRoom();
  const state = useRoomState();
  const { online, notice } = useTableEvents(onLeave);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [suitFor, setSuitFor] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);

  const rules = useMemo<Ruleset | null>(
    () => (state?.rulesJson ? JSON.parse(state.rulesJson) : null),
    [state?.rulesJson],
  );
  // useRoomState turns the MapSchema into a plain object, so Object.values is correct here.
  const players = Object.values(state?.players ?? {});
  const me = players.find((p) => p.sessionId === room?.sessionId);
  const myTurn = state?.phase === "playing" && me?.seat === state.currentSeat && !me.away;
  const top = state?.discard?.[state.discard.length - 1];

  useEffect(() => {
    if (myTurn) beep(880, 0.15);
    // Clear the selection when a turn ends, so one tap never plays a card picked earlier.
    return () => { if (myTurn) { setSelectedId(null); setSuitFor(null); } };
  }, [myTurn]);
  useEffect(() => { if (top) beep(330); }, [top?.id]);
  useEffect(() => { setSelectedId(null); }, [state?.gameNumber]);

  if (error) {
    return (
      <main className="screen">
        <div className="panel lobby">
          <p>{error.message || "Could not connect to the game server"}</p>
          <button className="btn" onClick={onLeave}>Back</button>
        </div>
      </main>
    );
  }
  if (!room || !state?.phase || !me || !rules) {
    return <main className="screen"><p>Connecting…</p></main>;
  }

  const isHost = state.hostSeat === me.seat;
  if (state.phase === "waiting") {
    return (
      <WaitingRoom
        roomId={room.roomId}
        players={players}
        isHost={isHost}
        onStart={() => room.send("fill_with_bots")}
        onLeave={onLeave}
      />
    );
  }

  const hand = me.hand ?? [];
  const current = players.find((p) => p.seat === state.currentSeat);
  // Highlighting only: the server re-checks every move.
  const legal = !myTurn || !top ? [] : hand.filter((card) =>
    (!state.mayPass || card.id === hand[hand.length - 1].id) &&
    isLegalPlay(card, hand, {
      top,
      activeSuit: state.activeSuit,
      pendingPick: state.pendingPick,
      cutSuit: state.cutSuit,
    }, rules));
  const selected = hand.find((card) => card.id === selectedId);

  const play = (card: Card) => {
    if (rules.specials[card.rank]?.effect === "changeSuit" && legal.includes(card)) setSuitFor(card.id);
    else room.send("play", { cardId: card.id });
  };
  const callSuit = (suit: Suit) => {
    room.send("play", { cardId: suitFor, suit });
    setSuitFor(null);
  };

  const prompt = () => {
    if (!online) return "Reconnecting…";
    if (me.away) return "The computer is playing for you";
    if (!myTurn) return `${current?.name}'s turn`;
    if (state.pendingPick > 0) return `Pick ${state.pendingPick}${legal.length ? ` or play a ${top!.rank}` : ""}`;
    if (state.mayPass) return "Play it or pass";
    if (legal.some((card) => isCutCard(card, state.cutSuit, rules))) return "Play or cut";
    return legal.length ? "Play a card" : "Draw a card";
  };

  const result: GameResult | null = state.resultJson ? JSON.parse(state.resultJson) : null;

  return (
    <main className="game">
      <TopBar
        state={state}
        rules={rules}
        turnName={myTurn ? "You" : current?.name ?? ""}
        online={online}
        onOpen={setPanel}
      />

      <section className="arena">
        <div className="felt" />
        {players.filter((p) => p !== me).map((p) => {
          const active = state.phase === "playing" && p.seat === state.currentSeat;
          return (
            <PlayerSeat
              key={p.seat}
              player={p}
              position={(p.seat - me.seat + 4) % 4}
              active={active}
              turnSeconds={active ? state.turnSeconds : 0}
              turnNumber={active ? state.turnNumber : 0}
            />
          );
        })}
        <p className="active-suit">Active suit: {state.activeSuit} <SuitIcon suit={state.activeSuit} /></p>
        <Piles
          state={state}
          rules={rules}
          canDraw={myTurn && !state.mayPass}
          onDraw={() => room.send("draw")}
        />
        <p className={`last-action${notice ? " rejected" : ""}`} role="status">
          {notice || state.history[state.history.length - 1]}
        </p>
      </section>

      {state.phase === "playing" && <p className={`ribbon${myTurn ? " my-turn" : ""}`}><span>{prompt()}</span></p>}

      <Hand
        cards={hand}
        playable={new Set(legal.map((card) => card.id))}
        selectedId={selectedId}
        myTurn={myTurn}
        onSelect={setSelectedId}
        onPlay={play}
      />

      <BottomBar
        me={me}
        myTurn={myTurn}
        pendingPick={state.pendingPick}
        mayPass={state.mayPass}
        turnSeconds={state.turnSeconds}
        turnNumber={state.turnNumber}
        canPlay={myTurn && !!selected}
        onPlay={() => selected && play(selected)}
        onSend={(type) => room.send(type)}
        onSettings={() => setPanel("settings")}
      />

      {suitFor && (
        <Modal title="Choose a suit" onClose={() => setSuitFor(null)}>
          <div className="suit-picker">
            {SUITS.map((suit) => (
              <button key={suit} onClick={() => callSuit(suit)}><SuitIcon suit={suit} />{suit}</button>
            ))}
          </div>
        </Modal>
      )}
      {result ? (
        <Results
          result={result}
          players={players}
          isHost={isHost}
          onRematch={() => room.send("rematch")}
          onLeave={onLeave}
        />
      ) : (
        <TablePanels
          panel={panel}
          state={state}
          rules={rules}
          online={online}
          roomId={room.roomId}
          onOpen={setPanel}
          onLeave={onLeave}
        />
      )}
    </main>
  );
}
