import "./index.css";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { client, session, RoomProvider, type Connect } from "./colyseus";
import { Lobby } from "./components/Lobby";
import { Table } from "./components/Table";
import { StatusPage } from "./components/StatusPage";

function App() {
  // A saved token means the page was reloaded mid-game: take the same seat back.
  const [connect, setConnect] = useState<Connect | null>(() => {
    const token = session.get();
    return token ? () => client.reconnect(token) : null;
  });
  const [hash, setHash] = useState(location.hash);

  useEffect(() => {
    const onHash = () => setHash(location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const leave = () => {
    session.clear();
    setConnect(null);
  };

  if (connect) {
    return (
      <RoomProvider connect={connect}>
        <Table onLeave={leave} />
      </RoomProvider>
    );
  }
  if (hash === "#status") return <StatusPage />;
  return <Lobby onJoin={(fn) => setConnect(() => fn)} />;
}

createRoot(document.getElementById("root")!).render(<App />);
