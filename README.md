# Matatu League

Online Ugandan Matatu for four players. _Play Matatu. Climb the League._ — matatuleague.com

Built on [Colyseus](https://colyseus.io/) 0.17: the server is authoritative, deploys on its own, and keeps every hand private.

| Path | Contents |
|---|---|
| `server/` | Game server (`npm run dev`, `npm test`) |
| `server/shared/matatu/` | Rules engine |
| `server/config/classic-ruleset.json` | The configurable ruleset (**draft**) |
| `web-react/` | Web client (`npm run dev`) |
| `haxe/`, `gamemaker/`, `defold/`, `godot/`, `unity/` | Original demo clients, kept for future work. They still speak the old protocol and **do not work** with this server. |

See [docs/STAGE1.md](docs/STAGE1.md) for the audit, the rules awaiting approval and what is left.

## Production

Run the server with `NODE_ENV=production` (this disables the playground and monitor, which expose all cards)
and build the client with `VITE_WS_URL` set to the server's `wss://` address. `GET /health` reports server health.

## Credits and licence

Based on the Colyseus turn-based card game demo, Copyright (c) 2026 Endel Dreyer, MIT — see [LICENSE](LICENSE).
