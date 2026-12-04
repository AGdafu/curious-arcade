// 德州扑克房间 & socket.io 事件处理（服务端）

import type { Namespace, Socket } from "socket.io";
import {
  createTable, startHand, applyAction, legalActions, potTotal,
} from "./engine.js";
import type { TableState, PlayerAction } from "./types.js";

// ─── 类型 ──────────────────────────────────────────────────────────────────────

interface Player { sid: string; name: string; }
interface PokerRoom {
  id: string;
  players: Player[];          // 最多 2 人
  state: TableState | null;
  nextHandTimer: ReturnType<typeof setTimeout> | null;
  readySet: Set<string>;      // 主动点"下一手"的玩家 sid
}

// ─── 房间存储 ──────────────────────────────────────────────────────────────────

const rooms     = new Map<string, PokerRoom>();
const sidToRoom = new Map<string, string>();

function makeId(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

// ─── 视图净化（隐藏对手底牌）────────────────────────────────────────────────

function sanitize(state: TableState, myId: string): any {
  const showAll = state.street === "showdown" || state.result !== null;
  return {
    ...state,
    deck: [],   // 从不下发牌堆
    seats: state.seats.map(seat => ({
      ...seat,
      hole: (seat.id === myId || showAll)
        ? seat.hole
        : seat.hole.map(() => null),  // null = 背面牌
    })),
    pot: potTotal(state),
    legalActions: state.toAct >= 0 && state.seats[state.toAct]?.id === myId
      ? legalActions(state)
      : null,
  };
}

function broadcast(ns: Namespace, room: PokerRoom) {
  if (!room.state) return;
  for (const p of room.players) {
    ns.to(p.sid).emit("update", sanitize(room.state, p.sid));
  }
}

// ─── 下一手逻辑 ────────────────────────────────────────────────────────────────

function scheduleNextHand(ns: Namespace, room: PokerRoom) {
  if (room.nextHandTimer) clearTimeout(room.nextHandTimer);
  room.nextHandTimer = setTimeout(() => {
    room.nextHandTimer = null;
    doNextHand(ns, room);
  }, 4000); // 4 秒后自动开始下一手
}

function doNextHand(ns: Namespace, room: PokerRoom) {
  if (!room.state) return;
  if (room.nextHandTimer) { clearTimeout(room.nextHandTimer); room.nextHandTimer = null; }
  room.readySet.clear();

  // 检查是否有玩家出局
  const busted = room.state.seats.filter(s => s.stack <= 0);
  if (busted.length > 0) {
    // 游戏结束
    const winner = room.state.seats.find(s => s.stack > 0);
    for (const p of room.players) {
      ns.to(p.sid).emit("gameover", {
        winnerId: winner?.id ?? "",
        winnerName: winner?.name ?? "?",
        isWin: winner?.id === p.sid,
      });
    }
    return;
  }

  try {
    room.state = startHand(room.state);
    broadcast(ns, room);
  } catch (e) {
    console.error("startHand error:", e);
  }
}

// ─── 清理房间 ─────────────────────────────────────────────────────────────────

function cleanRoom(ns: Namespace, roomId: string, disconnectedSid: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  if (room.nextHandTimer) clearTimeout(room.nextHandTimer);
  for (const p of room.players) {
    sidToRoom.delete(p.sid);
    if (p.sid !== disconnectedSid) {
      ns.to(p.sid).emit("oppLeft");
    }
  }
  rooms.delete(roomId);
}

// ─── 主注册函数 ────────────────────────────────────────────────────────────────

export function registerPokerHandlers(ns: Namespace, socket: Socket) {

  /** 创建房间 */
  socket.on("create", ({ name }: { name: string }) => {
    const oldRoom = sidToRoom.get(socket.id);
    if (oldRoom) cleanRoom(ns, oldRoom, "");

    const roomId = makeId();
    const room: PokerRoom = {
      id: roomId,
      players: [{ sid: socket.id, name }],
      state: null,
      nextHandTimer: null,
      readySet: new Set(),
    };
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

    // 建牌桌
    const [p0, p1] = room.players;
    const seed = Date.now() >>> 0;
    const table = createTable({
      players: [
        { id: p0.sid, name: p0.name, isAI: false },
        { id: p1.sid, name: p1.name, isAI: false },
      ],
      smallBlind: 10,
      bigBlind:   20,
      startingStack: 1000,
      seed,
    });
    room.state = startHand(table);

    broadcast(ns, room);
  });

  /** 玩家行动 */
  socket.on("action", (action: PlayerAction) => {
    const roomId = sidToRoom.get(socket.id);
    if (!roomId) { socket.emit("error", { message: "未在房间" }); return; }
    const room = rooms.get(roomId);
    if (!room?.state) { socket.emit("error", { message: "游戏未开始" }); return; }

    const st = room.state;
    if (st.street === "handComplete") { socket.emit("error", { message: "本手已结束" }); return; }

    const actorSeat = st.seats[st.toAct];
    if (!actorSeat || actorSeat.id !== socket.id) {
      socket.emit("error", { message: "不是你的回合" }); return;
    }

    try {
      room.state = applyAction(st, action);
      broadcast(ns, room);

      // 若本手结束，安排下一手
      if (room.state.street === "handComplete") {
        scheduleNextHand(ns, room);
      }
    } catch (e: any) {
      socket.emit("error", { message: e?.message ?? "操作失败" });
    }
  });

  /** 提前开始下一手 */
  socket.on("next", () => {
    const roomId = sidToRoom.get(socket.id);
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room?.state) return;
    if (room.state.street !== "handComplete") return;

    room.readySet.add(socket.id);
    if (room.readySet.size >= room.players.length) {
      doNextHand(ns, room);
    }
  });

  /** 断线 */
  socket.on("disconnect", () => {
    const roomId = sidToRoom.get(socket.id);
    if (roomId) cleanRoom(ns, roomId, socket.id);
  });
}
