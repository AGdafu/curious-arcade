"use client";

import { useState } from "react";
import { useAccount } from "./AccountProvider";
import {
  previewCheckin,
  STREAK_CYCLE,
  WEEKLY_BONUS,
  type CheckinResult,
} from "@/lib/account";

export default function CheckinCard() {
  const { account, checkin } = useAccount();
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<CheckinResult | null>(null);

  // 加载骨架：与服务端首屏保持一致（account=null），避免 hydration 不匹配。
  if (!account) {
    return (
      <div className="mt-6 h-[132px] animate-pulse rounded-2xl border border-zinc-200 bg-zinc-100" />
    );
  }

  const preview = previewCheckin(account);
  // 展示用「已达成」的真实连签天数（按钮才显示点击后能领的 preview.reward），
  // 否则未签到时会把「点了能到第 1 天」误显示成「已连签 1 天」。
  const streak = account.checkin.streak;
  // 本周期内点亮几颗点（0..7）。
  const filled = streak === 0 ? 0 : ((streak - 1) % STREAK_CYCLE) + 1;

  async function onCheckin() {
    if (busy || preview.alreadyDone) return;
    setBusy(true);
    const res = await checkin();
    setBusy(false);
    if (res && !res.alreadyDone) setFlash(res);
  }

  return (
    <div className="mt-6 rounded-2xl border border-zinc-200 bg-white shadow-sm p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-sm text-zinc-500">我的积分</div>
          <div className="text-2xl font-bold tabular-nums text-amber-600">
            {account.points}
          </div>
        </div>
        <button
          onClick={onCheckin}
          disabled={preview.alreadyDone || busy}
          className={`rounded-lg px-5 py-2 font-medium transition-colors ${
            preview.alreadyDone
              ? "cursor-default bg-zinc-100 text-zinc-400"
              : "bg-emerald-600 text-white hover:bg-emerald-500"
          }`}
        >
          {preview.alreadyDone ? "今日已签到" : `签到 +${preview.reward}`}
        </button>
      </div>

      {/* 7 天连签进度 */}
      <div className="mt-4 flex items-start gap-1.5">
        {Array.from({ length: STREAK_CYCLE }).map((_, i) => {
          const day = i + 1;
          const lit = day <= filled;
          const bonus = day === STREAK_CYCLE;
          return (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div
                className={`h-2 w-full rounded-full ${
                  lit ? (bonus ? "bg-amber-400" : "bg-emerald-500") : "bg-zinc-200"
                }`}
              />
              <span className="h-3 text-[10px] leading-3 text-amber-600">
                {bonus ? "第7天" : ""}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-2 text-xs text-zinc-500">
        {flash
          ? flash.isBonus
            ? `连签 ${flash.streak} 天，丰厚奖励 +${flash.reward} 积分！`
            : `签到成功 +${flash.reward}，已连签 ${flash.streak} 天`
          : `连续签到 ${streak} 天 · 连满 ${STREAK_CYCLE} 天领 ${WEEKLY_BONUS} 积分`}
      </div>
    </div>
  );
}
