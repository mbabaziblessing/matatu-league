import type { TableState } from "../colyseus";
import type { Ruleset } from "../../../server/shared/matatu/rules";
import { Modal } from "./Modal";
import { RulesHelp } from "./RulesHelp";
import type { Panel } from "./TopBar";

/** The dialogs opened from the table's menus. */
export function TablePanels({ panel, state, rules, online, roomId, onOpen, onLeave }: {
  panel: Panel | null;
  state: TableState;
  rules: Ruleset;
  online: boolean;
  roomId: string;
  onOpen: (panel: Panel | null) => void;
  onLeave: () => void;
}) {
  const close = () => onOpen(null);

  if (panel === "rules") {
    return (
      <Modal title={`${rules.name} rules`} onClose={close}>
        <RulesHelp rules={rules} cutSuit={state.cutSuit} />
      </Modal>
    );
  }
  if (panel === "history") {
    return (
      <Modal title="Match history" onClose={close}>
        <ol className="history">
          {[...state.history].reverse().map((line, i) => <li key={state.history.length - i}>{line}</li>)}
        </ol>
      </Modal>
    );
  }
  if (panel === "settings") {
    return (
      <Modal title="Settings" onClose={close}>
        <p className="note">{online ? "Connected" : "Reconnecting…"} · Room {roomId}</p>
        <button className="btn" onClick={() => onOpen("history")}>Match history</button>
        <button className="btn" onClick={() => onOpen("rules")}>Rules</button>
        <button className="btn" onClick={() => onOpen("exit")}>Exit match</button>
      </Modal>
    );
  }
  if (panel === "exit") {
    return (
      <Modal title="Exit this match?" onClose={close}>
        <p>You can't rejoin this match. The computer will finish your hand.</p>
        <button className="btn primary" onClick={onLeave}>Exit match</button>
      </Modal>
    );
  }
  return null;
}
