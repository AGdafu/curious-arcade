"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  performCheckin,
  resolveBackend,
  type AccountBackend,
  type CheckinResult,
  type PlayerAccount,
} from "@/lib/account";

interface AccountContextValue {
  /** 当前账户；null = 尚在加载（首屏 / 客户端拉取中）。 */
  account: PlayerAccount | null;
  ready: boolean;
  /** 执行签到，落库并刷新；返回结果（含奖励/连签），已签到返回 alreadyDone。 */
  checkin: () => Promise<CheckinResult | null>;
  /** 积分增减（入场扣、带出加等）。下限 0。 */
  addPoints: (delta: number, reason?: string) => Promise<void>;
  /** 重新从后端拉取账户。 */
  refresh: () => Promise<void>;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function AccountProvider({ children }: { children: React.ReactNode }) {
  const backendRef = useRef<AccountBackend | null>(null);
  const [account, setAccount] = useState<PlayerAccount | null>(null);

  // 仅客户端解析后端并加载：localStorage / window 注入都只能在客户端访问。
  useEffect(() => {
    const backend = resolveBackend();
    backendRef.current = backend;
    let alive = true;
    void backend.load().then((a) => {
      if (alive) setAccount(a);
    });
    const unsub = backend.subscribe?.((a) => {
      if (alive) setAccount(a);
    });
    return () => {
      alive = false;
      unsub?.();
    };
  }, []);

  const checkin = useCallback(async () => {
    const backend = backendRef.current;
    if (!backend || !account) return null;
    const res = performCheckin(account);
    if (!res.alreadyDone) {
      setAccount(res.account);
      await backend.save(res.account);
    }
    return res;
  }, [account]);

  const addPoints = useCallback(
    async (delta: number) => {
      const backend = backendRef.current;
      if (!backend || !account) return;
      const next: PlayerAccount = {
        ...account,
        points: Math.max(0, account.points + delta),
      };
      setAccount(next);
      await backend.save(next);
    },
    [account],
  );

  const refresh = useCallback(async () => {
    const backend = backendRef.current;
    if (!backend) return;
    setAccount(await backend.load());
  }, []);

  return (
    <AccountContext.Provider
      value={{ account, ready: account !== null, checkin, addPoints, refresh }}
    >
      {children}
    </AccountContext.Provider>
  );
}

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount 必须在 <AccountProvider> 内使用");
  return ctx;
}
