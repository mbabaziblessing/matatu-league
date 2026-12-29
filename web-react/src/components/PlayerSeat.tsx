import { useEffect, useState } from "react";
import type { PlayerView } from "../colyseus";

function Countdown({ seconds, turn }: { seconds: number; turn: number }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [seconds, turn]);
  return <span className="countdown">{left}s</span>;
}

export function PlayerSeat({
  player,
  position,
  active,
  you,
  turnSeconds,
  turnNumber,
}: {
  player: PlayerView;
  position: number;
  active: boolean;
  you: boolean;
  turnSeconds: number;
  turnNumber: number;
}) {
  const status = player.isBot
    ? "Computer"
    : !player.connected ? "Reconnecting…" : player.away ? "Away" : "";

  return (
    <div className={`seat pos${position}${active ? " active" : ""}`}>
      <span className="avatar">{player.name.slice(0, 1).toUpperCase()}</span>
      <span className="seat-info">
        <strong>{player.name}{you ? " (you)" : ""}</strong>
        <small>{player.handCount} cards{status && ` · ${status}`}</small>
      </span>
      {active && turnSeconds > 0 && <Countdown seconds={turnSeconds} turn={turnNumber} />}
    </div>
  );
}
