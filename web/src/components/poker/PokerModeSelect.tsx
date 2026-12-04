"use client";

import { useState } from "react";
import Link from "next/link";
import PokerTable from "./PokerTable";
import PokerTutorial from "./PokerTutorial";

import { levels, type Difficulty } from "@/lib/poker/difficulty";

export default function PokerModeSelect() {
  const [mode, setMode] = useState<"select" | "difficulty" | "ai" | "tutorial">("select");

  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  if (mode === "ai") return <PokerTable difficulty={difficulty} />;
  if (mode === "difficulty") return (
    <main className="pk-type grid min-h-dvh place-items-center bg-[#10251b] px-5 py-8 text-zinc-100">
      <section className="w-full max-w-lg">
        <button onClick={() => setMode("select")} className="mb-6 text-sm text-emerald-100/80">← 返回模式选择</button>
        <h1 className="mb-5 text-3xl font-bold text-[#eddbab]">选择人机难度</h1>
        <div className="grid gap-3">
          {(Object.keys(levels) as Difficulty[]).map(id => (
            <button key={id} onClick={() => { setDifficulty(id); setMode("ai"); }}
              className="rounded-xl border border-emerald-100/25 bg-[#1b3428] p-4 text-left hover:border-[#cfb674] focus-visible:outline-[#cfb674]">
              <span className="flex items-baseline justify-between gap-2"><strong className="text-xl">{levels[id].label}</strong><span className="text-[#eddbab]">每人 {levels[id].stack} 筹码</span></span>
              <span className="mt-1 block text-sm text-emerald-50/70">{levels[id].hint}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
  if (mode === "tutorial") return <PokerTutorial onBack={() => setMode("select")} onStartGame={() => setMode("difficulty")} />;

  return (
    <div className="pk-type relative flex flex-col items-center justify-center min-h-screen gap-6 px-6 py-6 overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 50% 20%, #1a3a1a 0%, #0d1f0d 40%, #0a0a0a 100%)" }}>
      {/* 背景灯效 */}
      <div className="pointer-events-none absolute top-0 left-1/4 w-64 h-64 rounded-full bg-amber-500/5 blur-[100px]" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 w-80 h-80 rounded-full bg-emerald-500/3 blur-[120px]" />
      <div className="pointer-events-none absolute top-1/3 right-1/3 w-2 h-2 bg-amber-400 rounded-full animate-pulse" style={{boxShadow:"0 0 12px rgba(251,191,36,0.6)"}} />
      <div className="pointer-events-none absolute top-1/4 left-1/3 w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse" style={{animationDelay:"0.5s", boxShadow:"0 0 10px rgba(251,191,36,0.5)"}} />
      <div className="pointer-events-none absolute bottom-1/3 right-1/4 w-2 h-2 bg-amber-300 rounded-full animate-pulse" style={{animationDelay:"1s", boxShadow:"0 0 14px rgba(251,191,36,0.4)"}} />

      {/* 顶栏 */}
      <div className="absolute top-0 inset-x-0 flex items-center justify-between px-6 py-4" style={{background:"linear-gradient(180deg, rgba(0,0,0,0.6) 0%, transparent 100%)"}}>
        <Link href="/" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-sm text-white/80 hover:text-white hover:bg-white/15 transition-all">
          ← 返回大厅
        </Link>
      </div>

      {/* 标题 */}
      <div className="text-center">
        <div className="relative inline-block">
          <div className="text-7xl mb-4" style={{filter:"drop-shadow(0 0 20px rgba(251,191,36,0.3))"}}>♠️</div>
          <div className="absolute -top-2 -right-2 text-amber-400 text-2xl animate-pulse">♣</div>
          <div className="absolute -bottom-2 -left-2 text-amber-400 text-2xl animate-pulse" style={{animationDelay:"0.5s"}}>♥</div>
          <div className="absolute -top-4 right-6 text-amber-300 text-lg animate-pulse" style={{animationDelay:"0.3s"}}>♦</div>
        </div>
        <h1 className="text-5xl font-black tracking-tight" style={{color:"#f5d78c", textShadow:"0 0 40px rgba(251,191,36,0.3), 0 2px 4px rgba(0,0,0,0.5)"}}>德州扑克</h1>
        <div className="h-px w-48 mx-auto mt-4" style={{background:"linear-gradient(90deg, transparent, rgba(251,191,36,0.3), transparent)"}} />
        <p className="text-sm mt-4 tracking-widest uppercase" style={{color:"rgba(255,255,255,0.35)"}}>Select Your Table</p>
      </div>

      {/* 模式卡片 */}
      <div className="relative z-10 grid gap-3 w-full max-w-md">
        {/* 联机对战 */}
        <Link href="/poker-online"
          className="group relative min-h-[110px] overflow-hidden rounded-2xl border p-5 text-left transition-all"
          style={{background:"linear-gradient(135deg, rgba(0,0,0,0.6), rgba(80,0,80,0.25))", borderColor:"rgba(167,139,250,0.35)"}}>
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 border"
              style={{background:"rgba(167,139,250,0.1)", borderColor:"rgba(167,139,250,0.35)"}}>🌐</div>
            <div>
              <div className="text-xl font-bold" style={{color:"#c4b5fd"}}>联机对战</div>
              <div className="text-sm mt-1" style={{color:"rgba(196,181,253,0.6)"}}>创建/加入房间 · 与真人对决</div>
            </div>
            <div className="ml-auto self-center text-violet-400/40 group-hover:text-violet-400 group-hover:translate-x-1 transition-all text-xl">→</div>
          </div>
        </Link>

        {/* 人机对战 */}
        <button onClick={() => setMode("difficulty")}
          className="group relative min-h-[110px] overflow-hidden rounded-2xl border p-5 text-left transition-all active:scale-[0.98] pk-card-glow-emerald"
          style={{background:"linear-gradient(135deg, rgba(0,0,0,0.6), rgba(6,78,59,0.3))", borderColor:"rgba(16,185,129,0.3)"}}>
          <div className="absolute top-2 right-3 text-[10px] tracking-widest uppercase" style={{color:"rgba(16,185,129,0.4)"}}>VS AI</div>
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 border" style={{background:"rgba(16,185,129,0.1)", borderColor:"rgba(16,185,129,0.3)"}}>♠</div>
            <div>
              <div className="text-xl font-bold" style={{color:"#6ee7b7"}}>人机对战</div>
              <div className="text-sm mt-1" style={{color:"rgba(110,231,183,0.6)"}}>与 1–5 位电脑玩家对局 · 自选人数 · 筹码归零可重新开局</div>
            </div>
            <div className="ml-auto self-center text-emerald-400/40 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all text-xl">→</div>
          </div>
        </button>
        <button onClick={() => setMode("tutorial")}
          className="group min-h-[110px] rounded-2xl border border-[#d6c28c]/30 bg-[#172a22]/85 p-5 text-left transition-colors hover:border-[#e3d2a5]/60 hover:bg-[#20382d]">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-[#d6c28c]/35 bg-[#d6c28c]/10 text-3xl text-[#e3d2a5]">?</div>
            <div><div className="text-xl font-bold text-[#e9ddbc]">新手教程</div><div className="mt-1 text-sm text-zinc-400">亲手走完一局 · 盲注、下注到摊牌</div></div>
            <span className="ml-auto text-xl text-[#d6c28c]/60 group-hover:text-[#e9ddbc]">→</span>
          </div>
        </button>
      </div>

      {/* 底牌花色 */}
      <div className="flex items-center gap-6" style={{color:"rgba(255,255,255,0.15)"}}>
        <span className="text-lg">♠</span><span className="text-lg">♥</span><span className="text-lg">♣</span><span className="text-lg">♦</span>
      </div>
    </div>
  );
}
