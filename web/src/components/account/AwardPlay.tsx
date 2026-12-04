"use client";

import { useEffect, useRef } from "react";

export default function AwardPlay({ game }: { game: string }) {
  const startRef = useRef(Date.now());
  const heartRef = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    // 进入时：记录游玩 + 可能加分
    fetch("/api/account/arcade-play", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ game, action: "enter" }),
    }).catch(() => {});

    // 每30秒心跳（累计游玩时长）
    heartRef.current = setInterval(() => {
      fetch("/api/account/arcade-play", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ game, action: "heartbeat" }),
      }).catch(() => {});
    }, 30000);

    return () => {
      if (heartRef.current) clearInterval(heartRef.current);
      // 离开时：记录游玩时长
      const duration = Math.round((Date.now() - startRef.current) / 1000);
      if (duration > 5) {
        fetch("/api/account/arcade-play", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ game, action: "leave", duration }),
        }).catch(() => {});
      }
    };
  }, [game]);

  return null;
}
