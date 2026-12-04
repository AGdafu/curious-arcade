"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { io, type Socket } from "socket.io-client";
import { EV, type GameState, type Side } from "@/lib/chess";
import type { Action } from "@cs/shared";
import { GameView } from "@/components/chess/game/GameView";
import { SkinProvider } from "@/components/chess/skins/SkinContext";

type Phase = "name" | "lobby" | "waiting" | "playing" | "gameover";

export default function ChessOnlinePage() {
  const [phase, setPhase] = useState<Phase>("name");
  const [myName, setMyName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [roomId, setRoomId] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [note, setNote] = useState("");
  const [game, setGame] = useState<GameState | null>(null);
  const [mySide, setMySide] = useState<Side | null>(null);
  const [oppName, setOppName] = useState("");
  const socketRef = useRef<Socket | null>(null);
  const [serverUrl, setServerUrl] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
    fetch(`${base}/api/chess-server`)
      .then(r => r.json())
      .then(d => setServerUrl(d.url || ""))
      .catch(() => setServerUrl(""));
  }, []);

  useEffect(() => {
    if (!serverUrl) return;
    const s = io(serverUrl, { transports: ["websocket"] });
    socketRef.current = s;

    s.on("connect", () => {
      const saved = localStorage.getItem("chess-online-name");
      if (saved) { setMyName(saved); setPhase("lobby"); s.emit(EV.join, { name: saved, avatar: "wP" }); }
    });

    s.on(EV.authResult, (res: any) => {
      if (res.ok) setPhase("lobby");
    });

    s.on(EV.lobby, (snap: any) => {
      if (!roomId) {
        const myRoom = snap.rooms?.filter((r: any) => !r.guestId).pop();
        if (myRoom) setRoomId(myRoom.id);
      }
      const myRoom = snap.rooms?.find((r: any) => r.id === roomId);
      if (myRoom?.guestId) setNote("");
    });

    s.on(EV.gameStart, (msg: any) => {
      setGame(msg.state);
      setMySide(msg.mySide);
      setRoomId(msg.roomId || "");
      setOppName(msg.opponent?.nickname || "对手");
      setPhase("playing");
    });

    s.on(EV.gameState, (d: { state: GameState }) => {
      setGame(d.state);
      if (d.state.result) setPhase("gameover");
    });

    s.on(EV.opponentLeft, () => {
      setPhase("lobby"); setGame(null); setNote("对手已离开");
    });

    s.on(EV.errorMsg, (m: any) => setNote(typeof m === "string" ? m : "出错了"));

    return () => { s.disconnect(); };
  }, [serverUrl]);

  const emit = (ev: string, data?: any) => socketRef.current?.emit(ev, data);

  const submit = useCallback((a: Action) => {
    socketRef.current?.emit(EV.move, { action: a });
  }, []);

  function doSetName() {
    if (!nameInput.trim()) return;
    localStorage.setItem("chess-online-name", nameInput.trim());
    setMyName(nameInput.trim());
    emit(EV.join, { name: nameInput.trim(), avatar: "wP" });
  }

  function doCreate() {
    setNote("创建中…");
    setRoomId("");
    emit(EV.createRoom, { side: "random" });
    setTimeout(() => setPhase("waiting"), 500);
  }

  function doJoin() {
    if (!joinCode.trim()) return;
    setRoomId(joinCode.trim());
    emit(EV.joinRoom, { roomId: joinCode.trim() });
  }

  function doLeave() { emit(EV.leaveRoom); setPhase("lobby"); setGame(null); setRoomId(""); }

  // ===== 名字输入 =====
  if (phase === "name") {
    return (
      <div className="flex items-center justify-center min-h-screen" style={{background:"#0f0d1a"}}>
        <div className="text-center">
          <div className="text-5xl mb-4">🌐</div>
          <h1 className="text-2xl font-bold text-white mb-6">联机对战</h1>
          <input value={nameInput} onChange={e => setNameInput(e.target.value)}
            placeholder="输入昵称" onKeyDown={e => e.key === "Enter" && doSetName()}
            className="w-56 px-4 py-2 rounded-xl bg-white/10 border border-white/10 text-white text-center outline-none mb-4" />
          <br/>
          <button onClick={doSetName} className="px-6 py-2 rounded-xl bg-violet-600 text-white font-medium hover:bg-violet-500">确认</button>
          <br/>
          <Link href="/chess" className="inline-block mt-4 text-sm text-zinc-500 hover:text-zinc-300">← 返回</Link>
        </div>
      </div>
    );
  }

  // ===== 大厅 =====
  if (phase === "lobby") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-6 px-6" style={{background:"#0f0d1a"}}>
        <Link href="/chess" className="absolute top-4 left-4 text-sm text-zinc-500 hover:text-zinc-300">← 返回</Link>
        <div className="text-5xl mb-2">🌐</div>
        <h1 className="text-2xl font-bold text-white">联机对战</h1>
        <p className="text-sm text-zinc-400">{myName}</p>
        <button onClick={doCreate} className="w-56 rounded-xl bg-violet-600 py-3 text-sm font-medium text-white hover:bg-violet-500">创建房间</button>
        <div className="flex items-center gap-2 w-56">
          <input value={joinCode} onChange={e => setJoinCode(e.target.value)}
            placeholder="房间号" onKeyDown={e => e.key === "Enter" && doJoin()}
            className="flex-1 px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-white text-sm text-center outline-none" />
          <button onClick={doJoin} className="px-4 py-2 rounded-xl bg-amber-600 text-sm text-white hover:bg-amber-500">加入</button>
        </div>
        {note && <div className="text-sm text-zinc-400">{note}</div>}
      </div>
    );
  }

  // ===== 等待对手 =====
  if (phase === "waiting") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 px-6" style={{background:"#0f0d1a"}}>
        <div className="text-4xl">⏳</div>
        <h2 className="text-xl font-bold text-white">等待对手</h2>
        {roomId && (
          <div className="bg-zinc-800 rounded-xl px-6 py-3 text-center">
            <div className="text-xs text-zinc-500 mb-1">房间号</div>
            <div className="text-2xl font-mono font-bold text-amber-300 tracking-widest">{roomId}</div>
          </div>
        )}
        <div className="text-sm text-zinc-400">发给对手这个房间号</div>
        <button onClick={() => { doLeave(); setPhase("lobby"); }} className="text-sm text-zinc-500 hover:text-zinc-300">取消</button>
      </div>
    );
  }

  // ===== 游戏中 / 结束 =====
  if ((phase === "playing" || phase === "gameover") && game && mySide) {
    if (!mounted) {
      return (
        <div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh",background:"#0f0d1a",color:"#71717a"}}>
          棋盘加载中…
        </div>
      );
    }
    return (
      <div style={{minHeight:"100vh",background:"radial-gradient(ellipse at 50% 30%, #1e1b2e 0%, #0f0d1a 100%)"}}>
        <SkinProvider>
          <GameView
            live={game}
            submit={submit}
            canPlay={game.turn === mySide && !game.result}
            resetKey={`online-${roomId}`}
            basePerspective={mySide}
            mySide={mySide}
            myProfile={{ nickname: myName, avatar: "wP" }}
            opponent={{ nickname: oppName, avatar: "wP" }}
            onLeave={doLeave}
            note={note || undefined}
          />
        </SkinProvider>
      </div>
    );
  }

  return null;
}
