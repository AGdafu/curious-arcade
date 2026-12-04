import type { AccountBackend, PlayerAccount } from "./types";

const STORAGE_KEY = "curious-arcade.account.v1";

/** 全新玩家的初始账户：0 积分，未签到。首日签到即可领够进最低档。 */
export function defaultAccount(): PlayerAccount {
  return {
    id: "local",
    name: "玩家",
    points: 0,
    checkin: { lastDate: null, streak: 0, totalDays: 0 },
  };
}

/** 独立运行用的账户后端：数据落在浏览器 localStorage。 */
export const localAccountBackend: AccountBackend = {
  async load() {
    if (typeof window === "undefined") return defaultAccount();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultAccount();
      const parsed = JSON.parse(raw) as Partial<PlayerAccount>;
      const base = defaultAccount();
      // 与默认值合并，兼容字段缺失 / 旧版本数据。
      return {
        ...base,
        ...parsed,
        checkin: { ...base.checkin, ...parsed.checkin },
      };
    } catch {
      return defaultAccount();
    }
  },
  async save(next) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // 隐私模式 / 配额已满：静默忽略，内存态仍可用。
    }
  },
};
