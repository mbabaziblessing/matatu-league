# Matatu League — web client

Mobile-first React client for the [Matatu League game server](../server/).

```bash
npm install
npm run dev      # expects the server on ws://localhost:2567 (override with VITE_WS_URL)
```

The browser only highlights legal cards; the server validates every move.
