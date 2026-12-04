// Arcade 游戏服务器 —— 斗地主 + 德扑在线对战
// Port: 3003

import { createServer } from "http";
import { Server } from "socket.io";
import { registerDdzHandlers } from "./ddz/socket.js";
import { registerPokerHandlers } from "./poker/socket.js";

const PORT = Number(process.env.PORT ?? 3003);

const httpServer = createServer((req, res) => {
  // 简单健康检查
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
    return;
  }
  res.writeHead(404);
  res.end();
});

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// ─── 斗地主 namespace ─────────────────────────────────────────────────────────
const ddzNs = io.of("/ddz");
ddzNs.on("connection", (socket) => {
  console.log("[ddz] connect", socket.id);
  registerDdzHandlers(ddzNs, socket);
  socket.on("disconnect", () => console.log("[ddz] disconnect", socket.id));
});

// ─── 德扑 namespace ───────────────────────────────────────────────────────────
const pokerNs = io.of("/poker");
pokerNs.on("connection", (socket) => {
  console.log("[poker] connect", socket.id);
  registerPokerHandlers(pokerNs, socket);
  socket.on("disconnect", () => console.log("[poker] disconnect", socket.id));
});

httpServer.listen(PORT, () => {
  console.log(`Arcade server started on port ${PORT}`);
});
