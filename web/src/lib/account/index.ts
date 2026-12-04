import type { AccountBackend } from "./types";
import { localAccountBackend } from "./localBackend";

declare global {
  interface Window {
    /**
     * 宿主站接入点：在 arcade 挂载前给 window 注入一个 AccountBackend，
     * arcade 即用宿主的账户 / 积分体系，而不是内置 localStorage。
     * 例如宿主可包一层把 load/save 转成对自家后端的请求或 postMessage。
     */
    __ARCADE_ACCOUNT__?: AccountBackend;
  }
}

/** 选用账户后端：宿主注入优先，否则回退到 localStorage 独立模式。 */
export function resolveBackend(): AccountBackend {
  if (typeof window !== "undefined" && window.__ARCADE_ACCOUNT__) {
    return window.__ARCADE_ACCOUNT__;
  }
  return localAccountBackend;
}

export type { AccountBackend, PlayerAccount, CheckinState } from "./types";
export { localAccountBackend, defaultAccount } from "./localBackend";
export * from "./checkin";
export * from "./economy";
