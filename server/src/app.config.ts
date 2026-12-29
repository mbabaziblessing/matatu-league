import { defineServer, defineRoom, playground, monitor } from "colyseus";
import { MatatuRoom } from "./rooms/MatatuRoom.ts";

export default defineServer({
  rooms: {
    matatu: defineRoom(MatatuRoom)
  },
  express: (app) => {
    app.get("/health", (_req: unknown, res: any) => res.json({ ok: true }));
    // Developer tools expose full room state (including hands): never in production.
    if (process.env.NODE_ENV !== "production") {
      app.use("/", playground());
      app.use("/monitor", monitor());
    }
  },
})
