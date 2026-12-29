import { useEffect, useState } from "react";
import { session, useRoom, useRoomMessage } from "../colyseus";

/** Connection status, reconnection token and server rejections. */
export function useTableEvents(onLeave: () => void) {
  const { room } = useRoom();
  const [online, setOnline] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!room) return;
    session.save(room.reconnectionToken);
    const dropped = () => setOnline(false);
    const restored = () => {
      setOnline(true);
      session.save(room.reconnectionToken);
    };
    room.onDrop(dropped);
    room.onReconnect(restored);
    room.onLeave(onLeave);
    return () => {
      room.onDrop.remove(dropped);
      room.onReconnect.remove(restored);
      room.onLeave.remove(onLeave);
    };
  }, [room]);

  useRoomMessage<string>("rejected", setNotice);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  return { online, notice };
}
