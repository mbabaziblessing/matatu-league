import { memo } from "react";
import { cardName, type Card, type Rank, type Suit } from "../../../server/shared/matatu/cards";

// Traditional court-card artwork, keyed "hearts_K". Public domain: see assets/court/README.md.
const COURT = import.meta.glob<string>("../assets/court/*.webp", { eager: true, import: "default" });

const SUIT_PATH: Record<Suit | "joker", string> = {
  hearts: "M0 10C-3 5-10 1-10-5C-10-9-7.5-10-5-10C-2.5-10-.7-8.5 0-6C.7-8.5 2.5-10 5-10C7.5-10 10-9 10-5C10 1 3 5 0 10Z",
  diamonds: "M0-11C2-7 5-3 8 0C5 3 2 7 0 11C-2 7-5 3-8 0C-5-3-2-7 0-11Z",
  spades: "M0-10C2-6 10-1 10 4C10 8 4 9.5 1.2 5.5C1.4 8 2.5 9.6 4 10L-4 10C-2.5 9.6-1.4 8-1.2 5.5C-4 9.5-10 8-10 4C-10-1-2-6 0-10Z",
  clubs: "M0-10A4.8 4.8 0 0 1 3.7-2.1A4.8 4.8 0 1 1 1 4.6C1.3 7.6 2.4 9.6 4 10L-4 10C-2.4 9.6-1.3 7.6-1 4.6A4.8 4.8 0 1 1-3.7-2.1A4.8 4.8 0 0 1 0-10Z",
  joker: "M0-10L3-3L10-3L4.5 1.5L6.5 9L0 4.5L-6.5 9L-4.5 1.5L-10-3L-3-3Z",
};

const [L, C, R] = [35, 50, 65];
const [T, M, B] = [27, 72.5, 118];
const [T2, B2] = [57, 88];
const PIPS: Partial<Record<Rank, [number, number][]>> = {
  "2": [[C, T], [C, B]],
  "3": [[C, T], [C, M], [C, B]],
  "4": [[L, T], [R, T], [L, B], [R, B]],
  "5": [[L, T], [R, T], [C, M], [L, B], [R, B]],
  "6": [[L, T], [R, T], [L, M], [R, M], [L, B], [R, B]],
  "7": [[L, T], [R, T], [C, 50], [L, M], [R, M], [L, B], [R, B]],
  "8": [[L, T], [R, T], [C, 50], [L, M], [R, M], [C, 95], [L, B], [R, B]],
  "9": [[L, T], [R, T], [L, T2], [R, T2], [C, M], [L, B2], [R, B2], [L, B], [R, B]],
  "10": [[L, T], [R, T], [C, 42], [L, T2], [R, T2], [L, B2], [R, B2], [C, 103], [L, B], [R, B]],
};

export function SuitIcon({ suit }: { suit: Suit }) {
  return (
    <svg className={`suit-icon ${suit}`} viewBox="-11 -12 22 24" role="img" aria-label={suit}>
      <path d={SUIT_PATH[suit]} />
    </svg>
  );
}

function Corner({ card }: { card: Card }) {
  return (
    <>
      <text
        x="13" y="25" textAnchor="middle" fontSize="25"
        textLength={card.rank === "10" ? 21 : undefined} lengthAdjust="spacingAndGlyphs"
      >
        {card.rank === "JOKER" ? "★" : card.rank}
      </text>
      <path d={SUIT_PATH[card.suit]} transform="translate(13 37) scale(.75)" />
    </>
  );
}

/** A traditional card face: black spades and clubs, red hearts and diamonds. */
export const PlayingCard = memo(function PlayingCard({ card }: { card: Card }) {
  const court = COURT[`../assets/court/${card.suit}_${card.rank}.webp`];
  const pips = PIPS[card.rank];
  return (
    <svg className={`card ${card.suit}`} viewBox="0 0 100 145" role="img" aria-label={cardName(card)}>
      <Corner card={card} />
      <g transform="rotate(180 50 72.5)"><Corner card={card} /></g>
      {court ? (
        <image href={court} x="23" y="29" width="54" height="87" preserveAspectRatio="none" />
      ) : pips ? (
        pips.map(([x, y]) => (
          <path key={`${x}-${y}`} d={SUIT_PATH[card.suit]} transform={`translate(${x} ${y})${y > M ? " rotate(180)" : ""}`} />
        ))
      ) : (
        <path d={SUIT_PATH[card.suit]} transform="translate(50 72.5) scale(2.6)" />
      )}
    </svg>
  );
});
