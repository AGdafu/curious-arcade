"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { io, type Socket } from "socket.io-client";
import Link from "next/link";

// ─── 类型 ─────────────────────────────────────────────────────────────────────

interface DCard { val: number; suit: string; id: string; }
interface LastPlay { isMe: boolean; playerName: string; cards: DCard[]; shape: { kind: string }; }
interface GameSnap {
  phase: string;
  myHand: DCard[];
  oppHandCount: number;
  oppName: string;
  landlordCards: DCard[];
  landlordName: string;
  isLandlord: boolean;
  isMyTurn: boolean;
  lastPlay: LastPlay | null;
  winner: string | null;
  winnerName: string | null;
  isWin: boolean | null;
  myName?: string;
}

type Phase = "name" | "lobby" | "waiting" | "playing" | "over";

// ─── 牌面渲染 ─────────────────────────────────────────────────────────────────

const VAL_LABEL: Record<number, string> = { 11:"J", 12:"Q", 13:"K", 14:"A", 15:"2" };
const SUIT_LABEL: Record<string, string> = { S:"♠", H:"♥", D:"♦", C:"♣" };
const RED_SUIT = new Set(["H","D"]);

function sortCards(cs: DCard[]): DCard[] {
  return [...cs].sort((a, b) => a.val - b.val);
}

function DdzCard({
  card, selected, onClick, size = "md",
}: {
  card: DCard; selected?: boolean; onClick?: () => void; size?: "sm" | "md";
}) {
  const w = size === "sm" ? 30 : 42;
  const h = size === "sm" ? 44 : 60;
  const fs = size === "sm" ? 9 : 13;

  const sel: React.CSSProperties = selected
    ? { transform: "translateY(-12px)", boxShadow: "0 6px 16px rgba(251,191,36,0.5)" }
    : { transform: "translateY(0)" };

  const base: React.CSSProperties = {
    width: w, height: h, borderRadius: 6, flexShrink: 0, userSelect: "none",
    border: "1px solid rgba(0,0,0,0.2)", cursor: onClick ? "pointer" : "default",
    transition: "transform 0.1s, box-shadow 0.1s",
    boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
    ...sel,
  };

  if (card.val >= 16) {
    const isRed = card.val === 17;
    return (
      <div onClick={onClick} style={{ ...base, background: isRed ? "#fef2f2" : "#f8fafc", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap: 1 }}>
        <span style={{ fontSize: fs + 1, fontWeight: 800, color: isRed ? "#dc2626" : "#1e293b", lineHeight: 1 }}>{isRed ? "大" : "小"}</span>
        <span style={{ fontSize: fs, lineHeight: 1, color: isRed ? "#dc2626" : "#1e293b" }}>王</span>
      </div>
    );
  }

  const label = VAL_LABEL[card.val] ?? String(card.val);
  const suit  = SUIT_LABEL[card.suit] ?? card.suit;
  const red   = RED_SUIT.has(card.suit);

  return (
    <div onClick={onClick} style={{ ...base, background: "#fff", display:"flex", flexDirection:"column", alignItems:"flex-start", justifyContent:"flex-start", padding:"2px 3px", gap:0 }}>
      <span style={{ fontSize: fs, fontWeight: 700, color: red ? "#dc2626" : "#111", lineHeight: 1 }}>{label}</span>
      <span style={{ fontSize: fs - 1, color: red ? "#dc2626" : "#111", lineHeight: 1.1 }}>{suit}</span>
    </div>
  );
}

function CardBack({ size = "md" }: { size?: "sm" | "md" }) {
  const w = size === "sm" ? 28 : 40;
  const h = size === "sm" ? 40 : 56;
  return (
    <div style={{
      width: w, height: h, borderRadius: 5, flexShrink: 0,
      background: "#7f1d1d",
      backgroundImage: "repeating-linear-gradient(45deg,rgba(255,255,255,0.15) 0 1px,transparent 1px 5px),repeating-linear-gradient(-45deg,rgba(255,255,255,0.15) 0 1px,transparent 1px 5px)",
      border: "1px solid rgba(255,255,255,0.15)",
      boxShadow: "0 2px 5px rgba(0,0,0,0.25)",
    }} />
  );
}

function HandRow({ cards, selected, onToggle, size = "md" }: {
  cards: DCard[]; selected?: Set<string>; onToggle?: (id: string) => void; size?: "sm" | "md";
}) {
  const overlap = size === "sm" ? -10 : -8;
  return (
    <div style={{ display: "flex", paddingLeft: 4, paddingRight: 4 }}>
      {cards.map((c, i) => (
        <div key={c.id} style={{ marginLeft: i === 0 ? 0 : overlap, zIndex: i }}>
          <DdzCard card={c} size={size}
            selected={selected?.has(c.id)}
            onClick={onToggle ? () => onToggle(c.id) : undefined}
          />
        </div>
      ))}
    </div>
  );
}

// ─── 高级背景 & 装饰 ───────────────────────────────────────────────────────────

const TABLE_BG =
  "radial-gradient(ellipse 130% 90% at 50% -10%, #3a151a 0%, #260e13 36%, #15080b 68%, #0b0506 100%)";

function GlowBlobs() {
  return (
    <>
      <div style={{ position:"absolute", top:"-12%", left:"12%", width:360, height:360, borderRadius:"50%", background:"rgba(251,191,36,0.07)", filter:"blur(120px)", pointerEvents:"none" }} />
      <div style={{ position:"absolute", bottom:"-14%", right:"10%", width:400, height:400, borderRadius:"50%", background:"rgba(239,68,68,0.06)", filter:"blur(140px)", pointerEvents:"none" }} />
      <div style={{ position:"absolute", top:"38%", left:"46%", width:220, height:220, borderRadius:"50%", background:"rgba(180,83,9,0.06)", filter:"blur(100px)", pointerEvents:"none", transform:"translate(-50%,-50%)" }} />
    </>
  );
}

function DecoCards() {
  const items: { suit:string; red:boolean; style:React.CSSProperties }[] = [
    { suit:"♠", red:false, style:{ top:"-5%",  left:"-4%",  transform:"rotate(-20deg)" } },
    { suit:"♥", red:true,  style:{ top:"7%",   right:"-5%", transform:"rotate(16deg)" } },
    { suit:"♣", red:false, style:{ bottom:"-7%", left:"7%",  transform:"rotate(13deg)" } },
    { suit:"♦", red:true,  style:{ bottom:"5%",  right:"6%", transform:"rotate(-15deg)" } },
    { suit:"♠", red:false, style:{ top:"44%",  left:"-7%",  transform:"rotate(8deg)" } },
  ];
  return (
    <>
      {items.map((it, i) => (
        <div key={i} style={{
          position:"absolute", width:150, height:210, borderRadius:18,
          border:"1px solid rgba(255,255,255,0.045)",
          background:"linear-gradient(135deg, rgba(255,255,255,0.03), rgba(255,255,255,0.008))",
          display:"flex", alignItems:"center", justifyContent:"center",
          pointerEvents:"none", boxShadow:"0 30px 80px rgba(0,0,0,0.35)",
          ...it.style,
        }}>
          <span style={{ fontSize:80, color: it.red ? "rgba(239,68,68,0.10)" : "rgba(255,255,255,0.055)" }}>{it.suit}</span>
        </div>
      ))}
    </>
  );
}

function BigCard({ kind, label, suit, red }: { kind:"normal"|"joker"; label?:string; suit?:string; red?:boolean }) {
  const base: React.CSSProperties = {
    width:64, height:92, borderRadius:9, background:"#fff",
    border:"1px solid rgba(0,0,0,0.12)", position:"relative", overflow:"hidden",
    boxShadow:"0 12px 28px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.3)",
  };
  if (kind === "joker") {
    return (
      <div style={{ ...base, background:"linear-gradient(150deg,#fff 0%,#fee2e2 100%)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3 }}>
        <span style={{ fontSize:24, fontWeight:900, color:"#dc2626", lineHeight:1 }}>大</span>
        <span style={{ fontSize:18, fontWeight:800, color:"#dc2626", lineHeight:1 }}>王</span>
        <span style={{ position:"absolute", top:6, left:7, fontSize:13, color:"#dc2626" }}>✦</span>
        <span style={{ position:"absolute", bottom:6, right:7, fontSize:13, color:"#dc2626", transform:"rotate(180deg)" }}>✦</span>
      </div>
    );
  }
  const col = red ? "#dc2626" : "#18181b";
  return (
    <div style={base}>
      <div style={{ position:"absolute", top:5, left:6, textAlign:"center", lineHeight:1.05 }}>
        <div style={{ fontSize:15, fontWeight:800, color:col }}>{label}</div>
        <div style={{ fontSize:12, color:col }}>{suit}</div>
      </div>
      <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center", fontSize:36, color:col }}>{suit}</div>
      <div style={{ position:"absolute", bottom:5, right:6, textAlign:"center", lineHeight:1.05, transform:"rotate(180deg)" }}>
        <div style={{ fontSize:15, fontWeight:800, color:col }}>{label}</div>
        <div style={{ fontSize:12, color:col }}>{suit}</div>
      </div>
    </div>
  );
}

function HeroFan() {
  const cards: { kind:"normal"|"joker"; label?:string; suit?:string; red?:boolean }[] = [
    { kind:"normal", label:"J", suit:"♦", red:true },
    { kind:"normal", label:"K", suit:"♠" },
    { kind:"joker", red:true },
    { kind:"normal", label:"A", suit:"♥", red:true },
    { kind:"normal", label:"Q", suit:"♣" },
  ];
  return (
    <div style={{ position:"relative", width:260, height:132, marginBottom:6 }}>
      {cards.map((c, i) => {
        const off = i - 2;
        return (
          <div key={i} style={{
            position:"absolute", left:"50%", bottom:0,
            transform:`translateX(-50%) translateX(${off*44}px) translateY(${Math.abs(off)*8}px) rotate(${off*12}deg)`,
            transformOrigin:"bottom center",
            zIndex: 10 - Math.abs(off),
            filter: off === 0 ? "drop-shadow(0 0 18px rgba(251,191,36,0.3))" : "none",
          }}>
            <BigCard {...c} />
          </div>
        );
      })}
    </div>
  );
}

function Backdrop({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position:"relative", minHeight:"100vh", overflow:"hidden", background: TABLE_BG }}>
      <GlowBlobs />
      <DecoCards />
      <div style={{ position:"relative", zIndex:10, minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, textAlign:"center" }}>
        {children}
      </div>
    </div>
  );
}

const GOLD_TITLE: React.CSSProperties = {
  fontSize:30, fontWeight:900, letterSpacing:"0.04em", margin:0,
  background:"linear-gradient(180deg,#fef3c7 0%,#f5d78c 50%,#cf9b3f 100%)",
  WebkitBackgroundClip:"text", backgroundClip:"text", WebkitTextFillColor:"transparent", color:"transparent",
  filter:"drop-shadow(0 2px 10px rgba(251,191,36,0.3))",
};
const DIVIDER: React.CSSProperties = {
  height:1, width:170, marginTop:14,
  background:"linear-gradient(90deg, transparent, rgba(251,191,36,0.45), transparent)",
};
const SUBTITLE: React.CSSProperties = {
  fontSize:11, letterSpacing:"0.3em", textTransform:"uppercase", color:"rgba(255,255,255,0.35)", marginTop:12,
};
const INPUT_STYLE: React.CSSProperties = {
  padding:"11px 16px", borderRadius:12, background:"rgba(0,0,0,0.35)",
  border:"1px solid rgba(255,255,255,0.12)", color:"#fff", textAlign:"center",
  outline:"none", fontSize:14, backdropFilter:"blur(4px)",
};
const GOLD_BTN: React.CSSProperties = {
  padding:"12px 0", borderRadius:12, border:"1px solid rgba(251,191,36,0.5)",
  background:"linear-gradient(180deg,#f5c451,#d99a2b)", color:"#3a1d00",
  fontSize:15, fontWeight:800, cursor:"pointer", letterSpacing:"0.05em",
  boxShadow:"0 6px 20px rgba(217,154,43,0.3)",
};
const AMBER_BTN: React.CSSProperties = {
  padding:"0 18px", borderRadius:12, border:"1px solid rgba(251,191,36,0.3)",
  background:"rgba(180,83,9,0.45)", color:"#fde68a", fontSize:13, fontWeight:700, cursor:"pointer",
};
const GHOST_BTN: React.CSSProperties = {
  background:"none", border:"none", color:"rgba(255,255,255,0.4)", fontSize:13, cursor:"pointer",
};
const BACK_LINK_CENTER: React.CSSProperties = {
  display:"inline-block", marginTop:16, color:"rgba(255,255,255,0.4)", fontSize:13, textDecoration:"none",
};
const BACK_LINK_TL: React.CSSProperties = {
  position:"absolute", top:18, left:18, color:"rgba(255,255,255,0.45)", fontSize:13, textDecoration:"none", zIndex:20,
};

// ─── 主页面 ───────────────────────────────────────────────────────────────────

export default function DoudizhuOnlinePage() {
  const [phase, setPhase] = useState<Phase>("name");
  const [nameInput, setNameInput] = useState("");
  const [myName, setMyName] = useState("");
  const [roomId, setRoomId] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [note, setNote] = useState("");
  const [game, setGame] = useState<GameSnap | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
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

  // 建立 socket 连接（/ddz namespace）
  useEffect(() => {
    if (!serverUrl) return;
    const s = io(serverUrl + "/ddz", { transports: ["websocket"] });
    socketRef.current = s;

    s.on("waiting",  ({ roomId: rid }: any) => { setRoomId(rid); });
    s.on("start",    (snap: GameSnap) => { setGame(snap); setSelected(new Set()); setPhase("playing"); setNote(""); });
    s.on("update",   (snap: GameSnap) => {
      setGame(snap);
      setSelected(new Set());
      if (snap.winner !== null) setPhase("over");
    });
    s.on("oppLeft",  () => { setNote("对手已离开"); setPhase("lobby"); setGame(null); });
    s.on("error",    (e: any) => setNote(e?.message ?? "出错了"));

    return () => { s.disconnect(); };
  }, [serverUrl]);

  const emit = (ev: string, data?: any) => socketRef.current?.emit(ev, data);

  function doSetName() {
    const n = nameInput.trim();
    if (!n) return;
    setMyName(n);
    setPhase("lobby");
  }

  function doCreate() {
    emit("create", { name: myName });
    setPhase("waiting");
  }

  function doJoin() {
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    setRoomId(code);
    emit("join", { roomId: code, name: myName });
  }

  function toggleCard(id: string) {
    if (!game?.isMyTurn) return;
    setSelected(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  }

  function doPlay() {
    if (!game?.isMyTurn) return;
    emit("play", { cardIds: [...selected] });
  }

  function doPass() {
    if (!game?.isMyTurn) return;
    emit("play", { cardIds: [] });
  }

  // ─── UI ───────────────────────────────────────────────────────────────────

  const bg = { background: TABLE_BG };

  // 名字输入
  if (phase === "name") return (
    <Backdrop>
      <HeroFan />
      <h1 style={GOLD_TITLE}>斗地主 · 联机对战</h1>
      <div style={DIVIDER} />
      <p style={SUBTITLE}>REAL-TIME&nbsp;&nbsp;1&nbsp;v&nbsp;1</p>
      <input value={nameInput} onChange={e => setNameInput(e.target.value)}
        onKeyDown={e => e.key === "Enter" && doSetName()}
        placeholder="输入昵称" maxLength={10}
        style={{ ...INPUT_STYLE, width:220, marginTop:22 }} />
      <button onClick={doSetName} style={{ ...GOLD_BTN, width:220, marginTop:12 }}>进入牌局</button>
      <Link href="/doudizhu" style={BACK_LINK_CENTER}>← 返回</Link>
    </Backdrop>
  );

  // 大厅
  if (phase === "lobby") return (
    <Backdrop>
      <Link href="/doudizhu" style={BACK_LINK_TL}>← 返回</Link>
      <HeroFan />
      <h1 style={GOLD_TITLE}>斗地主 · 联机对战</h1>
      <div style={DIVIDER} />
      <p style={{ ...SUBTITLE, marginBottom:18 }}>欢迎，{myName}</p>
      <button onClick={doCreate} style={{ ...GOLD_BTN, width:240 }}>＋ 创建房间</button>
      <div style={{ display:"flex", gap:8, width:240, marginTop:14 }}>
        <input value={joinCode} onChange={e => setJoinCode(e.target.value)}
          onKeyDown={e => e.key === "Enter" && doJoin()}
          placeholder="输入房间号" maxLength={8}
          style={{ ...INPUT_STYLE, flex:1, letterSpacing:"0.1em" }} />
        <button onClick={doJoin} style={AMBER_BTN}>加入</button>
      </div>
      {note && <p style={{ color:"#fca5a5", fontSize:13, marginTop:14 }}>{note}</p>}
    </Backdrop>
  );

  // 等待对手
  if (phase === "waiting") return (
    <Backdrop>
      <HeroFan />
      <h2 style={{ ...GOLD_TITLE, fontSize:24 }}>等待对手加入…</h2>
      <div style={DIVIDER} />
      {roomId && (
        <div style={{ marginTop:16, background:"rgba(0,0,0,0.4)", borderRadius:16, padding:"16px 36px", textAlign:"center", border:"1px solid rgba(251,191,36,0.25)", boxShadow:"0 0 30px rgba(251,191,36,0.1)", backdropFilter:"blur(4px)" }}>
          <div style={{ color:"rgba(255,255,255,0.4)", fontSize:11, marginBottom:6, letterSpacing:"0.15em", textTransform:"uppercase" }}>房间号</div>
          <div style={{ color:"#fcd34d", fontSize:34, fontWeight:800, letterSpacing:"0.2em", fontFamily:"monospace", textShadow:"0 0 24px rgba(251,191,36,0.35)" }}>{roomId}</div>
        </div>
      )}
      <p style={{ color:"rgba(255,255,255,0.4)", fontSize:13, marginTop:16 }}>把房间号发给对手即可开局</p>
      <button onClick={() => { setPhase("lobby"); }} style={{ ...GHOST_BTN, marginTop:8 }}>取消</button>
    </Backdrop>
  );

  // 游戏中 / 结束
  if ((phase === "playing" || phase === "over") && game) {
    const myHand = sortCards(game.myHand);
    const landlordCards = game.landlordCards ?? [];

    return (
      <div style={{ minHeight:"100vh", ...bg, display:"flex", flexDirection:"column", userSelect:"none", overflow:"hidden" }}>

        {/* 结束蒙层 */}
        {phase === "over" && (
          <div style={{ position:"fixed", inset:0, zIndex:50, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(0,0,0,0.75)" }}>
            <div style={{ textAlign:"center", padding:32, borderRadius:20, background:"#1c1917", border:"1px solid rgba(255,255,255,0.1)" }}>
              <div style={{ fontSize:40, marginBottom:8 }}>{game.isWin ? "🏆" : "💀"}</div>
              <div style={{ color: game.isWin ? "#fcd34d" : "#a1a1aa", fontSize:22, fontWeight:700, marginBottom:16 }}>
                {game.isWin ? "你赢了！" : `${game.winnerName ?? "对手"} 获胜`}
              </div>
              <div style={{ display:"flex", gap:12, justifyContent:"center" }}>
                <button onClick={() => { setPhase("lobby"); setGame(null); setRoomId(""); }}
                  style={{ padding:"8px 20px", borderRadius:10, background:"#dc2626", color:"#fff", border:"none", cursor:"pointer", fontSize:14 }}>再来一局</button>
                <Link href="/doudizhu"
                  style={{ padding:"8px 20px", borderRadius:10, background:"#3f3f46", color:"#fff", textDecoration:"none", fontSize:14 }}>返回</Link>
              </div>
            </div>
          </div>
        )}

        {/* 对手区 */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"12px 8px 4px", position:"relative", minHeight:100 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:8 }}>
            <span style={{ fontSize:11, color:"#a1a1aa" }}>{game.oppName}</span>
            {game.landlordName === game.oppName && <span style={{ fontSize:9, color:"#fcd34d", background:"rgba(251,191,36,0.15)", border:"1px solid rgba(251,191,36,0.3)", borderRadius:4, padding:"1px 4px" }}>地主</span>}
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", justifyContent:"center", gap:2 }}>
            {Array.from({ length: Math.min(game.oppHandCount, 25) }).map((_, i) => (
              <CardBack key={i} size="sm" />
            ))}
          </div>
          {!game.isMyTurn && phase === "playing" && (
            <div style={{ position:"absolute", bottom:0, fontSize:11, color:"#f97316" }}>思考中…</div>
          )}
        </div>

        {/* 中间：地主牌 + 上家出牌 */}
        <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:8, padding:"4px 16px", minHeight:90 }}>
          {/* 底牌 */}
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            <span style={{ fontSize:10, color:"#71717a", marginRight:2 }}>底牌</span>
            {landlordCards.map(c => <DdzCard key={c.id} card={c} size="sm" />)}
          </div>
          {/* 上一手 */}
          {game.lastPlay ? (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
              <span style={{ fontSize:10, color:"#71717a" }}>
                {game.lastPlay.isMe ? "你出的" : `${game.lastPlay.playerName} 出的`}
              </span>
              <div style={{ display:"flex", gap:3 }}>
                {game.lastPlay.cards.map(c => <DdzCard key={c.id} card={c} size="sm" />)}
              </div>
            </div>
          ) : (
            <span style={{ fontSize:11, color:"#3f3f46" }}>自由出牌</span>
          )}
        </div>

        {/* 我的手牌 */}
        <div style={{ background:"rgba(0,0,0,0.4)", padding:"8px 4px 4px", display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
          <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:2 }}>
            <span style={{ fontSize:11, color:"#a1a1aa" }}>你的手牌（{myHand.length}张）</span>
            {game.isLandlord && <span style={{ fontSize:9, color:"#fcd34d", background:"rgba(251,191,36,0.15)", border:"1px solid rgba(251,191,36,0.3)", borderRadius:4, padding:"1px 4px" }}>地主</span>}
            {!game.isMyTurn && <span style={{ fontSize:10, color:"#71717a" }}>等待对手…</span>}
          </div>

          <div style={{ overflowX:"auto", width:"100%", paddingBottom:16 }}>
            <div style={{ display:"flex", justifyContent:"center", paddingBottom:4, paddingLeft:4 }}>
              {myHand.map((c, i) => (
                <div key={c.id} style={{ marginLeft: i === 0 ? 0 : -8, zIndex: i }}>
                  <DdzCard card={c} selected={selected.has(c.id)} onClick={() => toggleCard(c.id)} />
                </div>
              ))}
            </div>
          </div>

          {/* 操作按钮 */}
          <div style={{ display:"flex", gap:12, paddingBottom:8 }}>
            <button
              onClick={doPass}
              disabled={!game.isMyTurn || !game.lastPlay || game.lastPlay.isMe}
              style={{
                padding:"10px 24px", borderRadius:12, fontSize:15, fontWeight:600, cursor:"pointer",
                background: (!game.isMyTurn || !game.lastPlay || game.lastPlay.isMe) ? "#27272a" : "#3f3f46",
                color: (!game.isMyTurn || !game.lastPlay || game.lastPlay.isMe) ? "#52525b" : "#d4d4d8",
                border:"none",
              }}>
              过牌
            </button>
            <button
              onClick={doPlay}
              disabled={!game.isMyTurn || selected.size === 0}
              style={{
                padding:"10px 32px", borderRadius:12, fontSize:15, fontWeight:700, cursor:"pointer",
                background: (!game.isMyTurn || selected.size === 0) ? "#27272a" : "#dc2626",
                color: (!game.isMyTurn || selected.size === 0) ? "#52525b" : "#fff",
                border:"none",
              }}>
              出牌{selected.size > 0 ? `（${selected.size}张）` : ""}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
