"use client";

import { useState, useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import Link from "next/link";
import CardView from "@/components/poker/CardView";
import HandGuide from "@/components/poker/HandGuide";
import { TableFelt, FeltAmbience, STAGE_BG, SeatPod, ActionBar, type PodSeat } from "@/components/poker/tableParts";
import type { Card } from "@/lib/poker/cards";
import { evaluateBest, CATEGORY_LABEL } from "@/lib/poker/handEval";
import type { PlayerAction, LegalActions } from "@/lib/poker/types";

// ─── 类型 ─────────────────────────────────────────────────────────────────────

interface SeatSnap {
  id: string;
  name: string;
  stack: number;
  hole: (Card | null)[];   // null = face-down
  committedRound: number;
  folded: boolean;
  allIn: boolean;
  inHand: boolean;
}
interface TableSnap {
  seats: SeatSnap[];
  street: string;
  board: Card[];
  currentBet: number;
  toAct: number;
  pot: number;
  result: any;
  log: string[];
  legalActions: LegalActions | null;
  handNumber: number;
}

type Phase = "name" | "lobby" | "waiting" | "playing" | "over";

// ─── helpers ──────────────────────────────────────────────────────────────────

const STREET_LABEL: Record<string, string> = {
  preflop:"翻前", flop:"翻牌", turn:"转牌", river:"河牌",
  showdown:"摊牌", handComplete:"本手结束",
};

// ─── 主页面 ───────────────────────────────────────────────────────────────────

export default function PokerOnlinePage() {
  const [phase,     setPhase]     = useState<Phase>("name");
  const [nameInput, setNameInput] = useState("");
  const [myName,    setMyName]    = useState("");
  const [myId,      setMyId]      = useState("");
  const [roomId,    setRoomId]    = useState("");
  const [joinCode,  setJoinCode]  = useState("");
  const [note,      setNote]      = useState("");
  const [table,     setTable]     = useState<TableSnap | null>(null);
  const [betSlider, setBetSlider] = useState(0);
  const [gameOver,  setGameOver]  = useState<{ isWin: boolean; name: string } | null>(null);
  const [joining,   setJoining]   = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const [serverUrl, setServerUrl] = useState("");

  // 取服务器地址
  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    fetch(`${base}/api/arcade-server`)
      .then(r => r.json())
      .then(d => setServerUrl(d.url || ""))
      .catch(() => setServerUrl(""));
  }, []);

  // 建立 socket 连接
  useEffect(() => {
    if (!serverUrl) return;
    const s = io(serverUrl + "/poker", { transports: ["websocket"] });
    socketRef.current = s;

    // 保存本socket ID作为我的座位id
    s.on("connect", () => setMyId(s.id ?? ""));

    s.on("waiting",  ({ roomId: rid }: any) => setRoomId(rid));
    s.on("update",   (snap: TableSnap) => {
      setTable(snap);
      setJoining(false);
      // 收到第一份牌桌状态 = 对局已开始：双方都切到牌桌界面
      setPhase(prev => (prev === "over" ? "over" : "playing"));
      if (snap.legalActions) {
        const la = snap.legalActions;
        // 加注时 betMin 为 0,真正下限在 raiseMin —— 用合法下限初始化滑杆
        setBetSlider(la.canBet ? la.betMin : la.canRaise ? la.raiseMin : 0);
      }
      if (snap.street === "handComplete") {
        // 5 秒后可提前开下一手
      }
      if (snap.result) setNote("本手结束，等待下一手…");
      else setNote("");
    });
    s.on("gameover", (d: any) => {
      setGameOver({ isWin: d.isWin, name: d.winnerName });
      setPhase("over");
    });
    s.on("oppLeft",  () => { setNote("对手已离开"); setPhase("lobby"); setTable(null); setJoining(false); });
    s.on("error",    (e: any) => { setNote(e?.message ?? "出错了"); setJoining(false); });

    return () => { s.disconnect(); };
  }, [serverUrl]);

  const emit = (ev: string, data?: any) => socketRef.current?.emit(ev, data);

  function doSetName() {
    const n = nameInput.trim();
    if (!n) return;
    setMyName(n);
    setPhase("lobby");
  }

  function doCreate() { emit("create", { name: myName }); setPhase("waiting"); }
  function doJoin()   {
    if (joining) return;                 // 防重复点击导致服务端"房间已满"
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    setNote("");
    setJoining(true);
    emit("join", { roomId: code, name: myName });
  }

  function doAction(action: PlayerAction) {
    if (!table?.legalActions) return;
    emit("action", action);
  }

  function doNext() { emit("next"); }

  // ─── UI ───────────────────────────────────────────────────────────────────

  const bg = STAGE_BG;

  if (phase === "name") return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"center", minHeight:"100vh", background:bg }}>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:56, marginBottom:12 }}>♠️</div>
        <h1 style={{ color:"#fff", fontSize:22, fontWeight:700, marginBottom:20 }}>德扑联机</h1>
        <input value={nameInput} onChange={e => setNameInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && doSetName()} placeholder="输入昵称" maxLength={10}
          style={{ width:200, padding:"8px 16px", borderRadius:10, background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.15)", color:"#fff", textAlign:"center", outline:"none", fontSize:14, display:"block", margin:"0 auto 12px" }} />
        <button onClick={doSetName} style={{ padding:"8px 28px", borderRadius:10, background:"#16a34a", color:"#fff", border:"none", fontSize:14, cursor:"pointer" }}>确认</button>
        <br/>
        <Link href="/poker" style={{ display:"inline-block", marginTop:12, color:"#71717a", fontSize:13 }}>← 返回</Link>
      </div>
    </div>
  );

  if (phase === "lobby") return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:"100vh", gap:16, background:bg, padding:24, position:"relative" }}>
      <Link href="/poker" style={{ position:"absolute", top:16, left:16, color:"#71717a", fontSize:13 }}>← 返回</Link>
      <div style={{ fontSize:48 }}>♠️</div>
      <h1 style={{ color:"#fff", fontSize:22, fontWeight:700 }}>德扑联机</h1>
      <p style={{ color:"#a1a1aa", fontSize:13 }}>{myName}</p>
      <button onClick={doCreate} style={{ width:220, padding:"12px 0", borderRadius:12, background:"#16a34a", color:"#fff", border:"none", fontSize:14, cursor:"pointer" }}>创建房间</button>
      <div style={{ display:"flex", gap:8, width:220 }}>
        <input value={joinCode} onChange={e => setJoinCode(e.target.value)}
          onKeyDown={e => e.key === "Enter" && doJoin()}
          placeholder="房间号" maxLength={8}
          style={{ flex:1, padding:"10px 12px", borderRadius:10, background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.15)", color:"#fff", textAlign:"center", outline:"none", fontSize:13 }} />
        <button onClick={doJoin} disabled={joining} style={{ padding:"10px 14px", borderRadius:10, background:"#b45309", color:"#fff", border:"none", fontSize:13, cursor: joining ? "default" : "pointer", opacity: joining ? 0.6 : 1 }}>{joining ? "加入中…" : "加入"}</button>
      </div>
      {note && <p style={{ color:"#f87171", fontSize:13 }}>{note}</p>}
    </div>
  );

  if (phase === "waiting") return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:"100vh", gap:16, background:bg, padding:24 }}>
      <div style={{ fontSize:36 }}>⏳</div>
      <h2 style={{ color:"#fff", fontSize:20, fontWeight:700 }}>等待对手</h2>
      {roomId && (
        <div style={{ background:"#14532d", borderRadius:14, padding:"12px 28px", textAlign:"center", border:"1px solid rgba(255,255,255,0.1)" }}>
          <div style={{ color:"#71717a", fontSize:12, marginBottom:4 }}>房间号</div>
          <div style={{ color:"#fcd34d", fontSize:28, fontWeight:800, letterSpacing:"0.15em", fontFamily:"monospace" }}>{roomId}</div>
        </div>
      )}
      <p style={{ color:"#71717a", fontSize:13 }}>把房间号发给对手</p>
      <button onClick={() => setPhase("lobby")} style={{ color:"#71717a", background:"none", border:"none", cursor:"pointer", fontSize:13 }}>取消</button>
    </div>
  );

  if (phase === "over" && gameOver) return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:"100vh", background:bg, gap:16, padding:24 }}>
      <div style={{ fontSize:48 }}>{gameOver.isWin ? "🏆" : "💀"}</div>
      <div style={{ color: gameOver.isWin ? "#fcd34d" : "#a1a1aa", fontSize:24, fontWeight:700 }}>
        {gameOver.isWin ? "你赢了！" : `${gameOver.name} 获胜`}
      </div>
      <div style={{ display:"flex", gap:12 }}>
        <button onClick={() => { setPhase("lobby"); setTable(null); setRoomId(""); setGameOver(null); }}
          style={{ padding:"10px 24px", borderRadius:12, background:"#16a34a", color:"#fff", border:"none", cursor:"pointer", fontSize:14 }}>再来一局</button>
        <Link href="/poker" style={{ padding:"10px 24px", borderRadius:12, background:"#3f3f46", color:"#fff", textDecoration:"none", fontSize:14 }}>返回</Link>
      </div>
    </div>
  );

  if (phase === "playing" && table) {
    const mySeat  = table.seats.find(s => s.id === myId);
    const oppSeat = table.seats.find(s => s.id !== myId);
    const la      = table.legalActions;
    const isMyTurn = !!la;
    const isHandComplete = table.street === "handComplete";
    const toActId = table.seats[table.toAct]?.id;

    // 实时牌型（翻牌后客户端本地计算，与人机版体验一致）
    const heroHole = (mySeat?.hole ?? []).filter((c): c is Card => c !== null);
    const heroLive = !isHandComplete && heroHole.length === 2 && table.board.length >= 3
      ? evaluateBest([...heroHole, ...table.board])
      : null;
    const liveLabel = heroLive ? CATEGORY_LABEL[heroLive.category] : null;

    const heroPod: PodSeat | null = mySeat ? {
      name: myName || mySeat.name, stack: mySeat.stack, hole: mySeat.hole,
      committedRound: mySeat.committedRound, folded: mySeat.folded, allIn: mySeat.allIn, isAI: false,
    } : null;
    const oppPod: PodSeat | null = oppSeat ? {
      name: oppSeat.name, stack: oppSeat.stack, hole: oppSeat.hole,
      committedRound: oppSeat.committedRound, folded: oppSeat.folded, allIn: oppSeat.allIn, isAI: false,
    } : null;

    return (
      <div
        className="relative flex h-dvh flex-col items-center gap-2 overflow-hidden px-3 py-3 text-zinc-100 sm:gap-3 sm:px-4"
        style={{ background: STAGE_BG }}
      >
        <FeltAmbience />

        {/* 顶栏 */}
        <header className="relative z-10 flex w-full max-w-5xl shrink-0 items-center justify-between gap-2">
          <Link href="/poker" className="rounded-full bg-white/10 px-3 py-1 text-xs text-zinc-200 hover:bg-white/20">← 离开</Link>
          <h1 className="text-base font-semibold tracking-tight sm:text-lg">德州扑克 · 联机</h1>
          <div className="rounded-full bg-white/10 px-2.5 py-1 text-xs text-zinc-300">
            房间 <span className="font-semibold tracking-widest text-amber-300">{roomId}</span>
          </div>
        </header>

        <div className="relative z-10 -mt-1 shrink-0 text-xs text-zinc-400">
          第 <span className="font-semibold text-amber-300">{table.handNumber}</span> 手 · {STREET_LABEL[table.street] ?? table.street}
        </div>

        {/* 牌桌 */}
        <TableFelt>
          {/* 中央:底池 + 公共牌 */}
          <div className="absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2">
            {table.pot > 0 ? (
              <div key={table.pot} className="pk-pop rounded-full bg-black/45 px-4 py-1 text-sm shadow ring-1 ring-amber-300/30">
                底池 <span className="font-semibold text-amber-300">{table.pot}</span>
              </div>
            ) : null}
            <div className="flex gap-1.5">
              {[0, 1, 2, 3, 4].map((i) => {
                const c = table.board[i];
                return c ? (
                  <CardView key={i} card={c} size="md" deal delayMs={i * 30} />
                ) : (
                  <div key={i} className="h-[4.8rem] w-[3.4rem] rounded-lg border border-white/10 bg-black/15" />
                );
              })}
            </div>
          </div>

          {/* 对手座位(上) */}
          {oppPod && (
            <div className="absolute z-20 -translate-x-1/2 -translate-y-1/2" style={{ left: "50%", top: "12%" }}>
              <SeatPod seat={oppPod} isHero={false} active={!isHandComplete && toActId === oppSeat?.id} isDealer={false} />
            </div>
          )}

          {/* 我的座位(下) */}
          {heroPod && (
            <div className="absolute z-20 -translate-x-1/2 -translate-y-1/2" style={{ left: "50%", top: "84%" }}>
              <SeatPod seat={heroPod} isHero active={!isHandComplete && toActId === myId} isDealer={false} />
            </div>
          )}
        </TableFelt>

        {/* 操作区 */}
        <div className="relative z-10 flex w-full max-w-3xl shrink-0 flex-col gap-2">
          {/* 实时牌型提示（与人机版一致） */}
          {!isHandComplete && (
            <div className="flex items-center justify-center gap-2 text-sm">
              <span className="text-zinc-400">你的牌型：</span>
              {liveLabel ? (
                <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 font-semibold text-amber-200">
                  {liveLabel}
                </span>
              ) : (
                <span className="text-zinc-500">翻牌后显示</span>
              )}
            </div>
          )}

          {isHandComplete ? (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-zinc-900/90 p-4 ring-1 ring-white/5">
              {table.log.length > 0 && (
                <div className="text-center text-sm text-zinc-300">
                  {table.log.slice(-3).map((l, i) => <div key={i}>{l}</div>)}
                </div>
              )}
              <button
                onClick={doNext}
                className="rounded-lg bg-emerald-600 px-6 py-2 font-medium shadow hover:bg-emerald-500"
              >
                继续下一手 →
              </button>
            </div>
          ) : isMyTurn && la ? (
            <ActionBar
              la={la}
              betTo={betSlider}
              setBetTo={setBetSlider}
              pot={table.pot}
              currentBet={table.currentBet}
              onFold={() => doAction({ type: "fold" })}
              onCheck={() => doAction({ type: "check" })}
              onCall={() => doAction({ type: "call" })}
              onBet={() => doAction({ type: la.canBet ? "bet" : "raise", to: betSlider })}
              onAllIn={() => doAction({ type: "allin" })}
            />
          ) : (
            <div className="py-3 text-center text-sm text-zinc-400">
              {oppSeat?.name ?? "对手"} 思考中…
            </div>
          )}

          {note && <div className="text-center text-xs text-zinc-400">{note}</div>}

          {/* 牌局记录（与人机版一致） */}
          {table.log.length > 0 && (
            <details className="rounded-lg bg-zinc-900/60 px-3 py-2 text-xs text-zinc-400">
              <summary className="cursor-pointer select-none">牌局记录</summary>
              <div className="mt-2 flex flex-col gap-0.5">
                {table.log.slice(-14).map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            </details>
          )}
        </div>

        {/* 牌型速查悬浮按钮（与人机版一致） */}
        <HandGuide />
      </div>
    );
  }

  return null;
}
