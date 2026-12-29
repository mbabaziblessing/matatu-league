import type { CSSProperties } from "react";
import { cardName, type Card } from "../../../server/shared/matatu/cards";
import { PlayingCard } from "./PlayingCard";

/** Tap to select a card; tap it again (or press Play card) to play it. */
export function Hand({ cards, playable, selectedId, myTurn, onSelect, onPlay }: {
  cards: readonly Card[];
  playable: ReadonlySet<string>;
  selectedId: string | null;
  myTurn: boolean;
  onSelect: (id: string) => void;
  onPlay: (card: Card) => void;
}) {
  return (
    <div className={`hand${myTurn ? " my-turn" : ""}`}>
      {cards.map((card, i) => {
        const selected = card.id === selectedId;
        const className = `slot${playable.has(card.id) ? " playable" : ""}${selected ? " selected" : ""}`;
        return (
          <button
            key={card.id}
            className={className}
            style={{ "--fan": cards.length > 1 ? (2 * i) / (cards.length - 1) - 1 : 0 } as CSSProperties}
            aria-label={cardName(card)}
            aria-pressed={selected}
            onClick={() => (selected && myTurn ? onPlay(card) : onSelect(card.id))}
          >
            <PlayingCard card={card} />
          </button>
        );
      })}
    </div>
  );
}
