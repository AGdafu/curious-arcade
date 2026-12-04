"use client";

import { useState, useEffect } from "react";
import { SkinProvider } from "./skins/SkinContext";
import { LocalGame } from "./game/LocalGame";

// 棋盘整棵子树依赖 localStorage(loadLocalGame / loadSkins)在首帧读取存档,
// 服务端没有这些值 → 会触发 hydration 不一致。沿用 PokerTable 的挂载门:
// 挂载前服务端与客户端首帧都渲染同一占位,挂载后再换上带存档的真实棋桌。
export default function ChessGame() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex flex-1 items-center justify-center bg-zinc-950 px-6 py-16 text-zinc-500">
        棋盘加载中…
      </div>
    );
  }

  return (
    <SkinProvider>
      <LocalGame />
    </SkinProvider>
  );
}
