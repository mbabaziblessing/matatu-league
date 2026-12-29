import type { PlayerView } from "../colyseus";
import { Countdown } from "./Countdown";
import { Icon } from "./Icon";

export function BottomBar({ me, myTurn, pendingPick, mayPass, turnSeconds, turnNumber, canPlay, onPlay, onSend, onSettings }: {
  me: PlayerView;
  myTurn: boolean;
  pendingPick: number;
  mayPass: boolean;
  turnSeconds: number;
  turnNumber: number;
  canPlay: boolean;
  onPlay: () => void;
  onSend: (type: "draw" | "pass" | "resume") => void;
  onSettings: () => void;
}) {
  return (
    <footer className="bottombar">
      <div className={`me-panel${myTurn ? " active" : ""}`}>
        <span className="avatar">{me.name.slice(0, 1).toUpperCase()}</span>
        <span className="plate-info">
          <strong>{me.name} (you)</strong>
          <small>
            {me.away ? "Away" : myTurn ? "Your turn" : "Waiting"} · {me.handCount} cards
            {me.wins > 0 && ` · ★ ${me.wins}`}
          </small>
        </span>
        {myTurn && turnSeconds > 0 && <Countdown seconds={turnSeconds} turn={turnNumber} />}
      </div>
      <div className="action-panel">
        {me.away ? (
          <button className="gold-btn" onClick={() => onSend("resume")}>I'm back</button>
        ) : (
          <>
            {mayPass && myTurn ? (
              <button className="gold-btn" onClick={() => onSend("pass")}>Pass</button>
            ) : (
              <button className="gold-btn" disabled={!myTurn} onClick={() => onSend("draw")}>
                <Icon name="cards" /> {myTurn && pendingPick > 0 ? `Pick ${pendingPick} cards` : "Draw card"}
              </button>
            )}
            <button className="gold-btn" disabled={!canPlay} onClick={onPlay}><Icon name="play" /> Play card</button>
          </>
        )}
        <button className="settings-btn" onClick={onSettings}><Icon name="settings" />Settings</button>
      </div>
    </footer>
  );
}
