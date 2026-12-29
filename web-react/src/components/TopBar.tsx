import { useState } from "react";
import type { TableState } from "../colyseus";
import type { Ruleset } from "../../../server/shared/matatu/rules";
import { isMuted, setMuted } from "../sound";
import { Icon } from "./Icon";
import { SuitIcon } from "./PlayingCard";

export type Panel = "rules" | "history" | "settings" | "exit";

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function TopBar({ state, rules, turnName, online, onOpen }: {
  state: TableState;
  rules: Ruleset;
  turnName: string;
  online: boolean;
  onOpen: (panel: Panel) => void;
}) {
  const [muted, setMutedState] = useState(isMuted);
  const clockwise = state.direction === 1;

  return (
    <header className="topbar">
      <button className="pill exit" onClick={() => onOpen("exit")}><Icon name="exit" /> Exit match</button>

      <div className="scoreboard">
        <div className="score-plate">
          <small>{rules.name} • Game {state.gameNumber}</small>
          <div className="score-row">
            <span className="score-side"><small>Turn</small>{turnName}</span>
            <b title={`Match limit ${clock(rules.time.matchMinutes * 60)}`}>{clock(state.elapsedSeconds)}</b>
            <span className="score-side"><small>Direction</small>{clockwise ? "↻ Clockwise" : "↺ Reversed"}</span>
          </div>
        </div>
        {rules.cutting.enabled && (
          <span className="gold-pill">{rules.cutting.rank} <SuitIcon suit={state.cutSuit} /> cuts the game</span>
        )}
      </div>

      <div className="tools">
        <button className="pill" onClick={() => onOpen("history")} aria-label="Match history">
          <Icon name="cards" />
          <span className={`dot${online ? "" : " offline"}`} title={online ? "Connected" : "Reconnecting"} />
        </button>
        <button
          className="pill round"
          aria-label={muted ? "Turn sound on" : "Turn sound off"}
          onClick={() => { setMuted(!muted); setMutedState(!muted); }}
        >
          <Icon name={muted ? "muted" : "sound"} />
        </button>
        <button className="pill round" onClick={() => onOpen("rules")} aria-label="Rules"><Icon name="help" /></button>
      </div>
    </header>
  );
}
