import { useState } from "react";
import { client, type Connect } from "../colyseus";
import { PlayingCard } from "./PlayingCard";

const NAME_KEY = "matatu.name";

export function Lobby({ onJoin }: { onJoin: (connect: Connect) => void }) {
  const [name, setName] = useState(() => localStorage.getItem(NAME_KEY) ?? "");
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get("room") ?? "");

  const enter = (connect: (name: string) => ReturnType<Connect>) => {
    const playerName = name.trim() || "Player";
    localStorage.setItem(NAME_KEY, playerName);
    onJoin(() => connect(playerName));
  };

  return (
    <main className="screen">
      <div className="panel lobby">
        <div className="hero-cards" aria-hidden="true">
          <PlayingCard card={{ id: "h1", suit: "spades", rank: "A" }} />
          <PlayingCard card={{ id: "h2", suit: "hearts", rank: "7" }} />
          <PlayingCard card={{ id: "h3", suit: "clubs", rank: "2" }} />
        </div>
        <h1 className="brand">Matatu <span>League</span></h1>
        <p className="slogan">Play Matatu. Climb the league.</p>

        <input
          className="field"
          placeholder="Your player name"
          aria-label="Player name"
          value={name}
          maxLength={16}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          className="btn primary"
          onClick={() => enter((n) => client.joinOrCreate("matatu", { name: n }))}
        >
          Play Matatu
        </button>
        <button
          className="btn"
          onClick={() => enter((n) => client.create("matatu", { name: n, private: true }))}
        >
          Create private room
        </button>
        <form
          className="join"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.trim()) enter((n) => client.joinById(code.trim(), { name: n }));
          }}
        >
          <input
            className="field"
            placeholder="Room code"
            aria-label="Room code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className="btn" type="submit" disabled={!code.trim()}>Join</button>
        </form>
        <p className="note">
          Free to play. No money, entry fees or prizes. <a href="#status">Development status</a>
        </p>
      </div>
    </main>
  );
}
