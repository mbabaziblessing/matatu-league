import { SUIT_SYMBOL, type Suit } from "../../../server/shared/matatu/cards";
import type { Ruleset, SpecialEffect } from "../../../server/shared/matatu/rules";

const describe = (s: SpecialEffect) =>
  s.effect === "pick" ? `next player picks ${s.count}`
  : s.effect === "skip" ? "next player is skipped"
  : s.effect === "reverse" ? "play changes direction"
  : "play on any suit and call the next one";

/** Written from the server's ruleset, so it always matches what is enforced. */
export function RulesHelp({ rules, cutSuit }: { rules: Ruleset; cutSuit?: Suit }) {
  return (
    <ul className="rules">
      <li>{rules.handSize} cards each. Match the top card by suit or number, or draw one card.</li>
      {Object.entries(rules.specials).map(([rank, special]) => (
        <li key={rank}><b>{rank}</b>: {describe(special!)}.</li>
      ))}
      {rules.picking.stacking && (
        <li>A pick can be passed on with {rules.picking.sameRankOnly ? "the same number" : "another pick card"}.</li>
      )}
      {rules.cutting.enabled && (
        <li>
          <b>Cutting:</b> the {rules.cutting.rank} of the starting suit
          {cutSuit && ` (${rules.cutting.rank}${SUIT_SYMBOL[cutSuit]})`} ends the match. Lowest hand points win.
          {rules.cutting.maxHandPoints !== null &&
            ` You can only cut with ${rules.cutting.maxHandPoints} points or less left.`}
        </li>
      )}
      <li>Emptying your hand wins.</li>
      <li>
        Points: {Object.entries(rules.cardPoints)
          .filter(([rank]) => rank !== "JOKER" || rules.jokers > 0)
          .map(([rank, points]) => `${rank}=${points}`)
          .join(", ")}.
      </li>
      <li>
        {rules.time.turnSeconds}s per turn
        {rules.time.matchMinutes > 0 && `, ${rules.time.matchMinutes} minutes per match`}.
        After {rules.time.maxMissedTurns} missed turns the computer plays for you until you return.
      </li>
      {rules.status === "draft" && <li><em>Draft rules, awaiting approval.</em></li>}
    </ul>
  );
}
