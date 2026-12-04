"use client";

import { useState } from "react";
import Link from "next/link";
import AiGame from "@/components/chess/AiGame";
import type { Side } from "@cs/shared";

export default function ChessAiPage() {
  const [side, setSide] = useState<Side | null>(null);

  if (side) {
    return (
      <div className="relative min-h-screen bg-[#111512]">
        <button onClick={() => setSide(null)} className="absolute left-5 top-4 z-40 rounded-full border border-white/15 bg-[#161b18]/90 px-4 py-2 text-sm text-[#eadcc4]">← 选择执方</button>
        <AiGame side={side} />
      </div>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(ellipse_at_50%_20%,#34453b,#111512_68%)] px-5 py-20 text-[#f3eadb]">
      <Link href="/chess" className="absolute left-5 top-5 rounded-full border border-white/15 bg-black/25 px-4 py-2 text-sm">← 返回</Link>
      <p className="text-xs font-semibold tracking-[.35em] text-[#c7a872]">人机对战</p>
      <h1 className="mt-3 font-serif text-4xl">选择执方</h1>
      <p className="mt-3 text-sm text-[#b5b5a9]">选好一方，即刻开局。</p>
      <div className="mt-9 grid w-full max-w-lg gap-3 sm:grid-cols-2">
        <button onClick={() => setSide("chess")} className="rounded-xl border border-[#c5b397]/45 bg-[#e6d9c0]/10 p-6 text-left transition hover:bg-[#e6d9c0]/20"><span className="text-3xl">♚</span><strong className="mt-6 block text-lg">执国象方</strong><small className="mt-1 block text-[#bdb8aa]">棋子与格纹</small></button>
        <button onClick={() => setSide("shogi")} className="rounded-xl border border-[#bd8c50]/50 bg-[#bb8b4e]/10 p-6 text-left transition hover:bg-[#bb8b4e]/20"><span className="text-3xl">玉</span><strong className="mt-6 block text-lg">执将棋方</strong><small className="mt-1 block text-[#bdb8aa]">木驹与打入</small></button>
      </div>
      <button onClick={() => setSide(Math.random() < .5 ? "chess" : "shogi")} className="mt-5 text-sm text-[#c9b38c] underline-offset-4 hover:underline">随机执方 ↗</button>
    </main>
  );
}
