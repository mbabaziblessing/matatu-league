import { useState } from "react";
import type { PlayerView } from "../colyseus";

export function WaitingRoom({ roomId, players, isHost, onStart, onLeave }: {
  roomId: string;
  players: PlayerView[];
  isHost: boolean;
  onStart: () => void;
  onLeave: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const invite = `${location.origin}${location.pathname}?room=${roomId}`;

  return (
    <main className="screen">
      <div className="panel lobby">
        <h2>Waiting for players ({players.length}/4)</h2>
        <p className="note">Room code</p>
        <p className="room-code">{roomId}</p>
        <button
          className="btn"
          onClick={() => navigator.clipboard.writeText(invite).then(() => setCopied(true))}
        >
          {copied ? "Invite link copied" : "Copy invite link"}
        </button>
        <ul className="roster">
          {[0, 1, 2, 3].map((seat) => {
            const player = players.find((p) => p.seat === seat);
            return <li key={seat}>{player ? player.name : <em>Open seat</em>}</li>;
          })}
        </ul>
        {isHost ? (
          <button className="btn primary" onClick={onStart}>Start now with computer players</button>
        ) : (
          <p className="note">The match starts when four players join, or when the host starts it.</p>
        )}
        <button className="btn" onClick={onLeave}>Leave</button>
      </div>
    </main>
  );
}
