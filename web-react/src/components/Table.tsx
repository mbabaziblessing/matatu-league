import { useEffect, useMemo, useState } from "react";
import { SUITS, SUIT_SYMBOL, type Card, type Suit } from "../../../server/shared/matatu/cards";
import { isLegalPlay, type Ruleset } from "../../../server/shared/matatu/rules";
import type { GameResult } from "../../../server/shared/matatu/engine";
import { useRoom, useRoomState } from "../colyseus";
import { beep, isMuted, setMuted } from "../sound";
import { PlayingCard } from "./PlayingCard";
import { PlayerSeat } from "./PlayerSeat";
import { WaitingRoom } from "./WaitingRoom";
import { Results } from "./Results";
import { RulesHelp } from "./RulesHelp";
import { Modal } from "./Modal";
import { useTableEvents } from "./useTableEvents";

const EFFECT_LABEL = { pick: "PICK", skip: "SKIP", reverse: "REVERSE", changeSuit: "NEW SUIT" };
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function Table({ onLeave }: { onLeave: () => void }) {
  const { room, error } = useRoom();
  const state = useRoomState();
  const { online, notice } = useTableEvents(onLeave);
  const [suitFor, setSuitFor] = useState<string | null>(null);
  const [panel, setPanel] = useState<"rules" | "history" | null>(null);
  const [muted, setMutedState] = useState(isMuted);

  const rules = useMemo<Ruleset | null>(
    () => (state?.rulesJson ? JSON.parse(state.rulesJson) : null),
    [state?.rulesJson],
  );
  const players = Object.values(state?.players ?? {});
  const me = players.find((p) => p.sessionId === room?.sessionId);
  const myTurn = state?.phase === "playing" && me?.seat === state.currentSeat && !me.away;
  const top = state?.discard?.[state.discard.length - 1];

  useEffect(() => { if (myTurn) beep(880, 0.15); else setSuitFor(null); }, [myTurn]);
  useEffect(() => { if (top) beep(330); }, [top?.id]);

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
  // Highlighting only: the server re-checks every move.
  const canPlay = (card: Card) =>
    myTurn && !!top &&
    (!state.mayPass || card.id === hand[hand.length - 1].id) &&
    isLegalPlay(card, hand, {
      top,
      activeSuit: state.activeSuit,
      pendingPick: state.pendingPick,
      cutSuit: state.cutSuit,
    }, rules);

  const play = (card: Card) => {
    if (rules.specials[card.rank]?.effect === "changeSuit" && canPlay(card)) setSuitFor(card.id);
    else room.send("play", { cardId: card.id });
  };
  const callSuit = (suit: Suit) => {
    room.send("play", { cardId: suitFor, suit });
    setSuitFor(null);
  };

  const special = top ? rules.specials[top.rank] : undefined;
  const result: GameResult | null = state.resultJson ? JSON.parse(state.resultJson) : null;

  return (
    <main className="game">
      <header className="topbar">
        <button className="chip" onClick={onLeave}>Leave</button>
        <span className={`chip status${online ? "" : " offline"}`}>
          {online ? "Connected" : "Reconnecting…"}
        </span>
        <span className="chip">{clock(state.elapsedSeconds)} / {clock(rules.time.matchMinutes * 60)}</span>
        <button
          className="chip"
          aria-pressed={muted}
          onClick={() => { setMuted(!muted); setMutedState(!muted); }}
        >
          {muted ? "Sound off" : "Sound on"}
        </button>
        <button className="chip" onClick={() => setPanel("history")}>History</button>
        <button className="chip" onClick={() => setPanel("rules")}>Rules</button>
      </header>

      <section className="felt">
        {players.map((p) => (
          <PlayerSeat
            key={p.seat}
            player={p}
            position={(p.seat - me.seat + 4) % 4}
            active={state.phase === "playing" && p.seat === state.currentSeat}
            you={p.seat === me.seat}
            turnSeconds={state.turnSeconds}
            turnNumber={state.turnNumber}
          />
        ))}

        <div className="centre">
          <div className="piles">
            <button
              className="card back"
              disabled={!myTurn || state.mayPass}
              onClick={() => room.send("draw")}
              aria-label="Draw from pile"
            >
              <span>{state.drawPileCount}</span>
            </button>
            <div className="discard">
              {state.discard.map((card, i) => (
                <div
                  key={card.id}
                  className="landed"
                  style={{ rotate: `${(card.id.length * 17 + card.rank.charCodeAt(0) * 7) % 24 - 12}deg`, zIndex: i }}
                >
                  <PlayingCard card={card} />
                </div>
              ))}
            </div>
          </div>
          <p className="table-info">
            Suit <b className={`suit ${state.activeSuit}`}>{SUIT_SYMBOL[state.activeSuit]}</b>
            {" · "}Cut {rules.cutting.rank}<b className={`suit ${state.cutSuit}`}>{SUIT_SYMBOL[state.cutSuit]}</b>
            {" · "}{state.direction === 1 ? "↻" : "↺"}
          </p>
          {special && (
            <p key={top!.id} className="effect">
              {EFFECT_LABEL[special.effect]}
              {state.pendingPick > 0 && ` ${state.pendingPick}`}
            </p>
          )}
        </div>
      </section>

      <p className="last-action" role="status">{notice || state.history[state.history.length - 1]}</p>

      <div className="actions">
        {me.away ? (
          <button className="btn primary" onClick={() => room.send("resume")}>I'm back</button>
        ) : (
          <>
            <button className="btn primary" disabled={!myTurn || state.mayPass} onClick={() => room.send("draw")}>
              {state.pendingPick > 0 && myTurn ? `Pick ${state.pendingPick}` : "Draw"}
            </button>
            {state.mayPass && myTurn && <button className="btn" onClick={() => room.send("pass")}>Pass</button>}
          </>
        )}
        <span>{myTurn ? "Your turn" : ""}</span>
      </div>

      <div className="hand">
        {hand.map((card) => (
          <PlayingCard key={card.id} card={card} playable={canPlay(card)} onClick={() => play(card)} />
        ))}
      </div>

      {suitFor && (
        <Modal title="Call a suit" onClose={() => setSuitFor(null)}>
          <div className="suit-picker">
            {SUITS.map((suit) => (
              <button key={suit} className={`btn suit ${suit}`} onClick={() => callSuit(suit)} aria-label={suit}>
                {SUIT_SYMBOL[suit]}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {panel === "rules" && (
        <Modal title={`${rules.name} rules`} onClose={() => setPanel(null)}>
          <RulesHelp rules={rules} cutSuit={state.cutSuit} />
        </Modal>
      )}
      {panel === "history" && (
        <Modal title="Match history" onClose={() => setPanel(null)}>
          <ol className="history">
            {[...state.history].reverse().map((line, i) => <li key={state.history.length - i}>{line}</li>)}
          </ol>
        </Modal>
      )}
      {result && (
        <Results
          result={result}
          players={players}
          isHost={isHost}
          onRematch={() => room.send("rematch")}
          onLeave={onLeave}
        />
      )}
    </main>
  );
}
