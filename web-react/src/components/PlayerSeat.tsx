import { memo, type CSSProperties } from "react";
import type { PlayerView } from "../colyseus";
import { Countdown } from "./Countdown";

const POSITION = ["me", "left", "top", "right"] as const;
const MAX_BACKS = 10;

function playerStatus(player: PlayerView): string {
  if (player.isBot) return "";
  return !player.connected ? "Reconnecting…" : player.away ? "Away" : "";
}

/** An opponent: name plate and face-down cards. Only the card count is known here. */
export const PlayerSeat = memo(function PlayerSeat({
  player,
  position,
  active,
  turnSeconds,
  turnNumber,
}: {
  player: PlayerView;
  position: number;
  active: boolean;
  turnSeconds: number;
  turnNumber: number;
}) {
  const status = playerStatus(player);
  const backs = Math.min(player.handCount, MAX_BACKS);
  return (
    <div className={`seat ${POSITION[position]}${active ? " active" : ""}`}>
      <div className="plate">
        <span className="avatar">{player.name.slice(0, 1).toUpperCase()}</span>
        <span className="plate-info">
          <strong>{player.name}</strong>
          <span className="badges">
            <span className="badge">{player.handCount} {player.handCount === 1 ? "card" : "cards"}</span>
            {player.wins > 0 && <span className="wins">★ {player.wins}</span>}
            {status && <small>{status}</small>}
          </span>
        </span>
        {active && turnSeconds > 0 && <Countdown seconds={turnSeconds} turn={turnNumber} />}
      </div>
      <div className="backs" aria-hidden="true">
        {Array.from({ length: backs }, (_, i) => (
          <i key={i} style={{ "--fan": backs > 1 ? (2 * i) / (backs - 1) - 1 : 0 } as CSSProperties} />
        ))}
      </div>
    </div>
  );
});
