import type { PlayerAccount } from "./types";

// 每日签到补给：基础奖励 = 够进最低档（10 档）的积分；连续第 7 天给更丰厚的一笔。
// 初衷 = 别让玩家一局上头输光后从此不再登录，用「每天来都有、连签更香」拉留存。
export const DAILY_REWARD = 10;
export const WEEKLY_BONUS = 50;
export const STREAK_CYCLE = 7;

/** 本地日期 YYYY-MM-DD（按玩家本地时区判定「今天」，而非 UTC）。 */
export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** 给定日期 key 的前一天 key。 */
function previousKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return dateKey(dt);
}

/** 第 streak 天签到能领多少积分（每满 7 天给一次丰厚奖励）。streak 从 1 起。 */
export function checkinReward(streak: number): number {
  return streak > 0 && streak % STREAK_CYCLE === 0 ? WEEKLY_BONUS : DAILY_REWARD;
}

export interface CheckinPreview {
  /** 今天是否已签到。 */
  alreadyDone: boolean;
  /** 签到后将达成的连续天数（已签到则为当前值）。 */
  streak: number;
  /** 本次可领 / 已领积分。 */
  reward: number;
  /** 是否第 7 天的丰厚奖励。 */
  isBonus: boolean;
}

/** 不落库地预测「现在签到会发生什么」，供 UI 展示。 */
export function previewCheckin(
  account: PlayerAccount,
  today: string = dateKey(),
): CheckinPreview {
  const c = account.checkin;
  if (c.lastDate === today) {
    return { alreadyDone: true, streak: c.streak, reward: 0, isBonus: false };
  }
  // 上次签到正好是昨天 → 连签延续；否则断签从 1 重新计。
  const continuing = c.lastDate === previousKey(today);
  const streak = continuing ? c.streak + 1 : 1;
  const reward = checkinReward(streak);
  return { alreadyDone: false, streak, reward, isBonus: reward === WEEKLY_BONUS };
}

export interface CheckinResult extends CheckinPreview {
  /** 应用签到后的账户（纯计算、未落库；alreadyDone 时即原账户）。 */
  account: PlayerAccount;
}

/** 计算签到结果（纯函数，不落库）。调用方负责把 result.account 交给 backend.save。 */
export function performCheckin(
  account: PlayerAccount,
  today: string = dateKey(),
): CheckinResult {
  const preview = previewCheckin(account, today);
  if (preview.alreadyDone) {
    return { ...preview, account };
  }
  const next: PlayerAccount = {
    ...account,
    points: account.points + preview.reward,
    checkin: {
      lastDate: today,
      streak: preview.streak,
      totalDays: account.checkin.totalDays + 1,
    },
  };
  return { ...preview, account: next };
}
