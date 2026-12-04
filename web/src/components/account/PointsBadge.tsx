"use client";

import { useAccount } from "./AccountProvider";

export default function PointsBadge() {
  // 积分走全局 AccountProvider（localStorage 账户），与签到/各游戏同一份数据。
  // 旧版调用的 /api/account 服务端路由从未实现，会一直显示「—」。
  const { account } = useAccount();
  const points = account?.points ?? null;

  return (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur border border-violet-200 text-sm" style={{ boxShadow: "0 0 18px rgba(139,92,246,0.16)" }}>
      <span>⭐</span>
      <span className="font-bold tabular-nums text-violet-700">
        {points !== null ? points : "—"}
      </span>
    </div>
  );
}
