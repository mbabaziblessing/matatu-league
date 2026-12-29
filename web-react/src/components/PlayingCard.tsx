import { SUIT_SYMBOL, cardName, type Card } from "../../../server/shared/matatu/cards";

/** A card drawn with CSS: no image downloads, sharp on every screen. */
export function PlayingCard({
  card,
  playable,
  onClick,
}: {
  card: Card;
  playable?: boolean;
  onClick?: () => void;
}) {
  const symbol = SUIT_SYMBOL[card.suit];
  const rank = card.rank === "JOKER" ? "JK" : card.rank;
  const className = `card ${card.suit}${playable ? " playable" : ""}`;
  const face = (
    <>
      <span className="corner">{rank}<br />{symbol}</span>
      <span className="pip">{symbol}</span>
    </>
  );

  return onClick ? (
    <button className={className} onClick={onClick} aria-label={cardName(card)} aria-disabled={!playable}>
      {face}
    </button>
  ) : (
    <div className={className}>{face}</div>
  );
}
