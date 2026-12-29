import type { TableState } from "../colyseus";
import type { Ruleset } from "../../../server/shared/matatu/rules";
import { PlayingCard } from "./PlayingCard";

const EFFECT_LABEL = { pick: "Pick", skip: "Skip", reverse: "Reverse", changeSuit: "New suit" };
const VISIBLE = 3;

/** A steady tilt per card, so the pile looks hand-thrown without moving between renders. */
const tilt = (id: string) =>
  ([...id].reduce((sum, ch) => sum + ch.charCodeAt(0) * 7, 0) % 21) - 10;

export function Piles({ state, rules, canDraw, onDraw }: {
  state: TableState;
  rules: Ruleset;
  canDraw: boolean;
  onDraw: () => void;
}) {
  const top = state.discard[state.discard.length - 1];
  const special = top && rules.specials[top.rank];

  return (
    <div className="piles">
      <button className="deck" disabled={!canDraw} onClick={onDraw} aria-label={`Draw from deck, ${state.drawPileCount} cards left`}>
        <span>Draw deck<br />({state.drawPileCount})</span>
      </button>
      <div className="discard">
        {state.discard.slice(-VISIBLE).map((card) => (
          <div key={card.id} className="landed" style={{ rotate: `${tilt(card.id)}deg` }}>
            <PlayingCard card={card} />
          </div>
        ))}
        {special && (
          <span key={`effect-${top.id}`} className="effect">
            {EFFECT_LABEL[special.effect]}{state.pendingPick > 0 && ` ${state.pendingPick}`}
          </span>
        )}
      </div>
    </div>
  );
}
