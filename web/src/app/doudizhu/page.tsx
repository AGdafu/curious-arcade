"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAccount } from "@/components/account/AccountProvider";
import { asset } from "@/lib/basePath";

type DdzMode = "select" | "easy" | "normal" | "hard";

// 各模式配置
const MODES: Record<string, { label: string; icon: string; color: string; dim: string; border: string; badge: string; bet: number; reward: number; nanDu: number; tag: string; desc: string }> = {
  easy:    { label:"简单",  icon:"🎓", color:"#6ee7b7", dim:"rgba(110,231,183,0.6)", border:"rgba(16,185,129,0.3)", badge:"免费",    bet:0,  reward:0,  nanDu:1, tag:"Free", desc:"免费入场 · AI 简单 · 练练手" },
  normal:  { label:"普通",  icon:"⚔️", color:"#fcd34d", dim:"rgba(252,211,77,0.55)", border:"rgba(251,191,36,0.35)",badge:"💰 10", bet:10, reward:20, nanDu:2, tag:"Bet 10", desc:"花费 10 积分入场 · 赢 +20" },
  hard:    { label:"困难",  icon:"💀", color:"#fca5a5", dim:"rgba(252,165,165,0.6)", border:"rgba(239,68,68,0.35)", badge:"💰 20", bet:20, reward:40, nanDu:3, tag:"Bet 20", desc:"花费 20 积分入场 · 赢 +40" },
};

export default function DoudizhuPage() {
  // 积分账户走全局 AccountProvider（localStorage 后端），与签到/大厅同一份数据。
  // 注意：旧版调用的 /api/account* 服务端路由从未实现，故改用 useAccount 真扣真发。
  const { account, addPoints } = useAccount();
  const points = account?.points ?? null;
  const [mode, setMode] = useState<DdzMode>("select");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gameOver, setGameOver] = useState<"win" | "lose" | null>(null);
  const [activeMode, setActiveMode] = useState<string>("easy");

  useEffect(() => {
    function handler(e: MessageEvent) {
      if (e.data?.type === "arcade-ddz-result") {
        setGameOver(e.data.result);
        // 赢了且是付费档：把奖励积分加回账户。免费档（easy）不参与积分。
        if (e.data.result === "win" && activeMode !== "easy") {
          void addPoints(MODES[activeMode].reward, "doudizhu-win");
        }
      }
    }
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [activeMode, addPoints]);

  async function enterMode(key: string) {
    const cfg = MODES[key];
    if (cfg.bet > 0 && (points === null || points < cfg.bet)) return;
    setActiveMode(key);
    setGameOver(null);
    if (cfg.bet > 0) {
      // 入场即扣分（带出制简化版：付费档固定下注，胜则发奖）。
      setBusy(true); setError("");
      try {
        await addPoints(-cfg.bet, "doudizhu-enter");
        setMode(key as DdzMode);
      } catch { setError("入场失败"); }
      setBusy(false);
    } else {
      setMode("easy");
    }
  }

  function backToSelect() { setMode("select"); setGameOver(null); }

  // 游戏中（iframe）
  if (mode === "easy" || mode === "normal" || mode === "hard") {
    const cfg = MODES[mode];
    const iframeUrl = asset(`/doudizhu/index.html?nanDu=${cfg.nanDu}${cfg.bet > 0 ? "&battle=1" : ""}`);
    return (
      <div className="fixed inset-0 flex flex-col bg-zinc-900">
        {gameOver && (
          <div className="absolute top-0 inset-x-0 z-50 flex items-center justify-center p-4" style={{background:"linear-gradient(180deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.6) 80%, transparent 100%)"}}>
            <div className="text-center">
              <div className={`text-xl font-bold ${gameOver === "win" ? "text-amber-300" : "text-zinc-400"}`}>
                {gameOver === "win" ? `🏆 获胜！+${cfg.reward} 积分` : "💀 你输了"}
              </div>
              <div className="flex items-center justify-center gap-3 mt-2">
                <button onClick={backToSelect} className="rounded-lg bg-amber-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-amber-500">再来一局</button>
                <Link href="/" className="rounded-lg bg-zinc-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-zinc-600">返回大厅</Link>
              </div>
            </div>
          </div>
        )}
        <iframe src={iframeUrl} className="flex-1 w-full border-0" />
      </div>
    );
  }

  // 模式选择页
  const keys = ["easy", "normal", "hard"];
  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen gap-10 px-6 overflow-hidden"
      style={{ background: "radial-gradient(ellipse at 50% 20%, #1a1a2e 0%, #0d0d1f 40%, #0a0a0a 100%)" }}>
      <div className="absolute top-0 left-1/4 w-64 h-64 rounded-full bg-amber-500/4 blur-[100px]" />
      <div className="absolute bottom-0 right-1/4 w-80 h-80 rounded-full bg-red-500/3 blur-[120px]" />
      <div className="absolute top-0 inset-x-0 flex items-center justify-between px-6 py-4" style={{background:"linear-gradient(180deg, rgba(0,0,0,0.6) 0%, transparent 100%)"}}>
        <Link href="/" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/10 text-sm text-white/80 hover:text-white transition-all">← 返回大厅</Link>
        {points !== null && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-amber-500/30" style={{background:"rgba(0,0,0,0.5)", boxShadow:"0 0 15px rgba(251,191,36,0.15)"}}>
            <span className="text-amber-400 text-sm">💰</span><span className="font-bold tabular-nums text-amber-300 text-sm">{points}</span>
          </div>
        )}
      </div>

      <div className="text-center">
        <div className="text-7xl mb-4" style={{filter:"drop-shadow(0 0 20px rgba(239,68,68,0.3))"}}>🃏</div>
        <h1 className="text-5xl font-black tracking-tight" style={{color:"#f5d78c", textShadow:"0 0 40px rgba(251,191,36,0.3), 0 2px 4px rgba(0,0,0,0.5)"}}>斗地主</h1>
        <div className="h-px w-48 mx-auto mt-4" style={{background:"linear-gradient(90deg, transparent, rgba(239,68,68,0.3), transparent)"}} />
        <p className="text-sm mt-4 tracking-widest uppercase" style={{color:"rgba(255,255,255,0.35)"}}>Fight the Landlord</p>
      </div>

      <div className="grid gap-4 w-full max-w-md">
        {/* 联机对战入口 */}
        <Link href="/doudizhu-online"
          className="rounded-2xl border p-5 block w-full hover:opacity-90 transition-opacity"
          style={{background:"linear-gradient(135deg, rgba(0,0,0,0.6), rgba(80,0,80,0.25))", borderColor:"rgba(167,139,250,0.35)"}}>
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 border"
              style={{background:"rgba(167,139,250,0.1)", borderColor:"rgba(167,139,250,0.35)"}}>🌐</div>
            <div>
              <div className="text-xl font-bold" style={{color:"#c4b5fd"}}>联机对战</div>
              <div className="text-sm mt-1" style={{color:"rgba(196,181,253,0.6)"}}>创建/加入房间 · 与真人对决</div>
            </div>
            <div className="ml-auto self-center text-violet-400/40 hover:text-violet-400 transition-colors text-xl">→</div>
          </div>
        </Link>

        {keys.map(k => {
          const cfg = MODES[k];
          const cant = cfg.bet > 0 && points !== null && points < cfg.bet;
          const disabled = busy || cant;
          const bg = disabled ? "linear-gradient(135deg, rgba(0,0,0,0.4), rgba(40,40,40,0.3))"
            : `linear-gradient(135deg, rgba(0,0,0,0.6), ${cfg.bet > 0 ? "rgba(80,20,20,0.25)" : "rgba(6,78,59,0.3)"})`;
          return (
            <button key={k} onClick={() => enterMode(k)} disabled={disabled}
              className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition-all active:scale-[0.98] ${disabled ? "opacity-40 cursor-not-allowed" : "pk-card-glow-red"}`}
              style={{background: bg, borderColor: disabled ? "rgba(255,255,255,0.1)" : cfg.border}}>
              <div className="absolute top-2 right-3 text-[10px] tracking-widest uppercase" style={{color: `${cfg.color}60`}}>{cfg.tag}</div>
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 border"
                  style={{background: disabled ? "rgba(255,255,255,0.05)" : `${cfg.color}15`, borderColor: disabled ? "rgba(255,255,255,0.15)" : cfg.border}}>
                  {cfg.icon}
                </div>
                <div>
                  <div className="text-xl font-bold" style={{color: cfg.color}}>
                    {cfg.label}模式
                    {cfg.bet > 0 && <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border" style={{color: cfg.color, borderColor: cfg.border, background:`${cfg.color}10`}}>{cfg.badge}</span>}
                  </div>
                  <div className="text-sm mt-1" style={{color: cfg.dim}}>{cfg.desc}</div>
                  {cant && <div className="mt-2 text-xs font-medium" style={{color:"#f87171"}}>⚠ 积分不足 · 当前仅 {points} 积分</div>}
                </div>
                {!disabled && <div className="ml-auto self-center opacity-40 group-hover:opacity-100 group-hover:translate-x-1 transition-all text-xl" style={{color: cfg.color}}>→</div>}
              </div>
            </button>
          );
        })}
      </div>
      {error && <div className="text-sm px-4 py-2 rounded-lg border border-red-500/30" style={{color:"#fca5a5", background:"rgba(127,29,29,0.5)"}}>{error}</div>}
      {busy && <div className="text-sm" style={{color:"rgba(255,255,255,0.4)"}}>正在入场…</div>}
    </div>
  );
}
