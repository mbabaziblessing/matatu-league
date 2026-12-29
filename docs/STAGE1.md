# Stage 1: audit, rules and remaining work

## Audit of the original repository

- Colyseus 0.17 demo with one room (`uno`), one schema and one shared rules file. All UNO-specific; replaced.
- Reused: server bootstrap, `StateView` private hands, bot-fills-empty-seat idea, React + `@colyseus/react` client.
- Replaced: the React Three Fiber table (tied to UNO colours and card images) with a lighter HTML/CSS table for low-end phones.
- Original problems not carried over: any client could restart a match; anyone who joined took over a bot's hand.
- Other clients (Haxe, GameMaker, Defold, Godot, Unity) are untouched and still target the old protocol.
- `.github/workflows/deploy.yml` runs `npm ci` at the repository root, which has no `package.json`, so that
  GitHub Pages deployment cannot succeed as written. Not changed.

## Rules awaiting approval

`server/config/classic-ruleset.json` is a **draft** based on public descriptions
([whopasswho.com](https://whopasswho.com/blog/matatu-card-game-rules), [matatu.pro](https://matatu.pro/how-to-play)).
Sources disagree, so please confirm:

| Question | Draft setting | Field |
|---|---|---|
| Does Jack reverse, or skip like 8? | Reverses | `specials.J` |
| Are 3s or Jokers penalty cards? | No (no jokers) | `specials`, `jokers` |
| Can an Ace cancel a pick? | No | `picking.aceCancels` |
| Is cutting limited to a light hand (for example 30 points)? | No limit | `cutting.maxHandPoints` |
| May a drawn card be played at once? | No | `drawing.drawnCardPlayable` |
| Empty draw pile: reshuffle or count hands? | Reshuffle | `drawing.whenStockEmpty` |
| Card points | 2=25, A=15, K=13, Q=12, J=11, others face value | `cardPoints` |

Restart the server after editing the file.

## Still to do in later stages

- A decision on where the Base44 player platform (accounts, database, administration) is built.
- Delivering verified results to it, with server-to-server authentication. Results are only logged today.
- Hosting the game server and pointing matatuleague.com at the client.
- Room authentication tied to player accounts (today a name is enough).
