import { useEffect, useState, type CSSProperties } from "react";

/** Seconds left in the turn, as a ring. Only this component re-renders while it ticks. */
export function Countdown({ seconds, turn }: { seconds: number; turn: number }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    const tick = () => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [seconds, turn]);

  return (
    <span className="countdown" style={{ "--left": left / seconds } as CSSProperties}>
      <span>{left}s</span>
    </span>
  );
}
