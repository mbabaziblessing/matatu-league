import { cardName } from "../../../server/shared/matatu/cards";
import type { EndReason, GameResult } from "../../../server/shared/matatu/engine";
import type { PlayerView } from "../colyseus";
import { Modal } from "./Modal";

const REASON: Record<EndReason, string> = {
  "empty-hand": "Hand emptied",
  cut: "The match was cut",
  "stock-empty": "The draw pile ran out",
  "time-limit": "Time is up",
};

export function Results({ result, players, isHost, onRematch, onLeave }: {
  result: GameResult;
  players: PlayerView[];
  isHost: boolean;
  onRematch: () => void;
  onLeave: () => void;
}) {
  const name = (seat: number) => players.find((p) => p.seat === seat)?.name ?? "Left the table";
  return (
    <Modal title={`${name(result.standings[0].seat)} wins!`}>
      <p className="note">{REASON[result.reason]}</p>
      <ol className="standings">
        {result.standings.map((s) => (
          <li key={s.seat}>
            <strong>{name(s.seat)}</strong> — {s.points} pts
            <small>{s.cards.map(cardName).join(" ") || "no cards"}</small>
          </li>
        ))}
      </ol>
      {isHost && <button className="btn primary" onClick={onRematch}>Play again</button>}
      <button className="btn" onClick={onLeave}>Leave table</button>
    </Modal>
  );
}
