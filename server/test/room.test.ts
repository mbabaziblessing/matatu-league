import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { boot, type ColyseusTestServer } from "@colyseus/testing";
import appConfig from "../src/app.config.ts";

let server: ColyseusTestServer;
before(async () => (server = await boot(appConfig)));
after(async () => server.shutdown());

const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
const players = (client: any) => Object.values(client.state.toJSON().players) as any[];

test("four players: private hands, server-checked turns, reconnection", async () => {
  const first = await server.sdk.create("matatu", { name: "Amina", private: true });
  const clients = [first];
  for (const name of ["Brian", "Cathy", "David"]) {
    assert.notEqual(first.state.phase, "playing");
    clients.push(await server.sdk.joinById(first.roomId, { name }));
  }
  await wait();

  for (const client of clients) {
    assert.equal(client.state.phase, "playing");
    for (const p of players(client)) {
      assert.equal(p.handCount, 7);
      assert.equal(p.hand?.length ?? 0, p.sessionId === client.sessionId ? 7 : 0, "hands stay private");
    }
  }

  const current = () => players(first).find((p) => p.seat === first.state.currentSeat);
  const turnClient = () => clients.find((c) => c.sessionId === current().sessionId)!;
  const other = clients.find((c) => c !== turnClient())!;

  const rejected: string[] = [];
  other.onMessage("rejected", (reason: string) => rejected.push(reason));
  const before = first.state.turnNumber;
  other.send("draw");
  await wait();
  assert.deepEqual(rejected, ["It is not your turn"]);
  assert.equal(first.state.turnNumber, before);

  const mover = turnClient();
  const moverSeat = first.state.currentSeat;
  mover.send("draw");
  await wait();
  assert.equal(players(first).find((p) => p.seat === moverSeat).handCount, 8);
  assert.notEqual(first.state.currentSeat, moverSeat);

  // Drop one connection without leaving, then take the same seat back.
  const dropped = clients[2];
  const token = dropped.reconnectionToken;
  dropped.reconnection.enabled = false;
  dropped.connection.transport.close();
  await wait(500);
  assert.equal(players(first).find((p) => p.sessionId === dropped.sessionId).connected, false);
  // Time out turns until the absent player has been made to draw.
  const room = server.getRoomById(first.roomId) as any;
  const absent = players(first).find((p) => p.sessionId === dropped.sessionId);
  while (room.state.currentSeat !== absent.seat) room.autoMove();
  room.autoMove();
  const back = await server.sdk.reconnect(token);
  await wait(500);
  const me = players(back).find((p) => p.sessionId === back.sessionId);
  assert.equal(me.connected, true);
  assert.ok(me.handCount > 7);
  assert.equal(me.hand.length, me.handCount, "cards drawn while away are visible");
  assert.ok(players(back).filter((p) => p.sessionId !== back.sessionId).every((p) => !p.hand?.length));

  await assert.rejects(server.sdk.joinById(first.roomId, { name: "Eve" }));
});

test("only the host can fill empty seats with computer players", async () => {
  const host = await server.sdk.create("matatu", { name: "Host", private: true });
  const guest = await server.sdk.joinById(host.roomId, { name: "Guest" });
  guest.send("fill_with_bots");
  await wait();
  assert.equal(host.state.phase, "waiting");
  host.send("fill_with_bots");
  await wait();
  assert.equal(host.state.phase, "playing");
  assert.equal(players(host).filter((p) => p.isBot).length, 2);
});
