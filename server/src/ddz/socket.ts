// 斗地主房间 & socket.io 事件处理（服务端）

import type { Namespace, Socket } from "socket.io";
import { dealGame, applyPlay, type DdzState } from "./engine.js";

// ─── 类型 ──────────────────────────────────────────────────────────────────────

interface Player { sid: string; name: string; }
interface DdzRoom {
  id: string;
  players: Player[];          // 最多 2 人
  state: DdzState | null;
}

// ─── 房间存储 ──────────────────────────────────────────────────────────────────

const rooms     = new Map<string, DdzRoom>();
const sidToRoom = new Map<string, string>(); // socket.id → roomId

function makeId(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

// ─── 视图净化（隐藏对手手牌）─────────────────────────────────────────────────

function names(room: DdzRoom): Record<string, string> {
  const m: Record<string, string> = {};
  for (const p of room.players) m[p.sid] = p.name;
  return m;
}

function sanitize(state: DdzState, myId: string, nm: Record<string, string>) {
  const oppEntry = Object.entries(state.hands).find(([id]) => id !== myId);
  const oppHandCount = oppEntry?.[1]?.length ?? 0;
  const oppId = oppEntry?.[0] ?? "";
  return {
    phase:        state.phase,
    myHand:       state.hands[myId] ?? [],
    oppHandCount,
    oppName:      nm[oppId] ?? "对手",
    landlordCards: state.landlordCards,
    landlord:     state.landlord,
    landlordName: nm[state.landlord] ?? state.landlord,
    isLandlord:   state.landlord === myId,
    turn:         state.turn,
    isMyTurn:     state.turn === myId,
    lastPlay:     state.lastPlay
      ? {
          isMe:       state.lastPlay.playerId === myId,
          playerName: nm[state.lastPlay.playerId] ?? state.lastPlay.playerId,
          cards:      state.lastPlay.cards,
          shape:      state.lastPlay.shape,
        }
      : null,
    winner:       state.winner,
    winnerName:   state.winner ? nm[state.winner] : null,
    isWin:        state.winner ? state.winner === myId : null,
  };
}

function broadcast(ns: Namespace, room: DdzRoom) {
  const nm = names(room);
  for (const p of room.players) {
    ns.to(p.sid).emit("update", sanitize(room.state!, p.sid, nm));
  }
}

// ─── 清理房间 ─────────────────────────────────────────────────────────────────

function cleanRoom(ns: Namespace, roomId: string, disconnectedSid: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  for (const p of room.players) {
    sidToRoom.delete(p.sid);
    if (p.sid !== disconnectedSid) {
      ns.to(p.sid).emit("oppLeft");
    }
  }
  rooms.delete(roomId);
}

// ─── 主注册函数 ────────────────────────────────────────────────────────────────

export function registerDdzHandlers(ns: Namespace, socket: Socket) {

  /** 创建房间 */
  socket.on("create", ({ name }: { name: string }) => {
    // 若已在房间先离开
    const oldRoom = sidToRoom.get(socket.id);
    if (oldRoom) cleanRoom(ns, oldRoom, "");

    const roomId = makeId();
    const room: DdzRoom = { id: roomId, players: [{ sid: socket.id, name }], state: null };
    rooms.set(roomId, room);
    sidToRoom.set(socket.id, roomId);
    socket.join(roomId);
    socket.emit("waiting", { roomId });
  });

  /** 加入房间 */
  socket.on("join", ({ roomId, name }: { roomId: string; name: string }) => {
    const room = rooms.get(roomId.toUpperCase());
    if (!room) { socket.emit("error", { message: "房间不存在" }); return; }
    if (room.players.length >= 2) { socket.emit("error", { message: "房间已满" }); return; }
    if (room.players.some(p => p.sid === socket.id)) { socket.emit("error", { message: "已在房间" }); return; }

    room.players.push({ sid: socket.id, name });
    sidToRoom.set(socket.id, roomId.toUpperCase());
    socket.join(roomId.toUpperCase());

    // 开始游戏
    const [p0, p1] = room.players;
    const seed = Date.now() >>> 0;
    room.state = dealGame([p0.sid, p1.sid], seed);

    const nm = names(room);
    for (const p of room.players) {
      ns.to(p.sid).emit("start", {
        ...sanitize(room.state, p.sid, nm),
        myName: p.name,
      });
    }
  });

  /** 出牌或过牌（cardIds=[] 为过） */
  socket.on("play", ({ cardIds }: { cardIds: string[] }) => {
    const roomId = sidToRoom.get(socket.id);
    if (!roomId) { socket.emit("error", { message: "未在房间" }); return; }
    const room = rooms.get(roomId);
    if (!room?.state) { socket.emit("error", { message: "游戏未开始" }); return; }

    const result = applyPlay(room.state, socket.id, cardIds ?? []);
    if (!result.ok) { socket.emit("error", { message: result.error }); return; }

    room.state = result.state!;
    broadcast(ns, room);
  });

  /** 断线 */
  socket.on("disconnect", () => {
    const roomId = sidToRoom.get(socket.id);
    if (roomId) cleanRoom(ns, roomId, socket.id);
  });
}
