// Keep this honest: move an item only once it really works and has been checked.
const STATUS: [string, string[]][] = [
  ["Completed (covered by server tests)", [
    "Server-checked Classic Matatu rules for four players",
    "Private hands and turn enforcement",
    "Reconnection to the same seat",
    "Private rooms with room codes; computer players fill empty seats",
  ]],
  ["Partly implemented", [
    "Rules: main Classic rules confirmed, card points and draw rules awaiting approval; no admin screen yet",
    "Quick match: joins the next open table; no skill-based matching",
    "Match history: live move list only; finished matches are logged, not stored",
  ]],
  ["Awaiting integration", [
    "Base44 player platform (accounts, database, result delivery)",
    "Game server hosting and matatuleague.com domain",
    "MTN Mobile Money and Airtel Money (paid play is disabled)",
  ]],
  ["Awaiting testing", [
    "Real Android and iPhone devices on mobile networks",
    "Load testing with many simultaneous tables",
  ]],
  ["Not yet implemented", [
    "Public website pages, profiles and player dashboard",
    "Competitive Matatu, ranked matchmaking, leagues and leaderboards",
    "Tournaments and the 100-player championship",
    "Administration centre, audit log, disputes and wallet",
  ]],
];

export function StatusPage() {
  return (
    <main className="screen">
      <div className="panel status-page">
        <h1 className="brand">Development status</h1>
        {STATUS.map(([title, items]) => (
          <section key={title}>
            <h2>{title}</h2>
            <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        ))}
        <a className="btn" href="#">Back to the game</a>
      </div>
    </main>
  );
}
