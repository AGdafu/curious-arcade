// 已锁定的经济模型（chichu 拍板，勿擅改）：积分入场、现金桌带出制。
// 四档入场，入场筹码 = 积分 × 10。低档仍是 100 短码以保证快节奏。
export const ENTRY_TIERS = [10, 20, 50, 100] as const;
export type EntryTier = (typeof ENTRY_TIERS)[number];

export const CHIPS_PER_POINT = 10;

/** 某档入场拿到的初始筹码（= 积分 × 10，即 100 / 200 / 500 / 1000）。 */
export function entryChips(tier: EntryTier): number {
  return tier * CHIPS_PER_POINT;
}

// 限额续充（防上头）：单桌筹码跌破初始额度的 10% 才允许「再次充值」；
// 每次固定补初始额度的 20%。整个账户积分 = 0 才真正出局。
// 意图：快没了才给、且只给一小口，避免玩家上头连充把积分一次性输光。
export const REBUY_THRESHOLD = 0.1; // 跌破初始额度的 10%
export const REBUY_FRACTION = 0.2; // 每次补初始额度的 20%

/** 当前单桌筹码是否已低到可以续充。 */
export function canRebuy(stack: number, initialChips: number): boolean {
  return stack < initialChips * REBUY_THRESHOLD;
}

/** 一次续充补多少筹码（按档 = 20 / 40 / 100 / 200）。 */
export function rebuyChips(initialChips: number): number {
  return Math.round(initialChips * REBUY_FRACTION);
}

/** 一次续充花多少账户积分（= 续充筹码 / 10，按档 = 2 / 4 / 10 / 20）。 */
export function rebuyCost(initialChips: number): number {
  return rebuyChips(initialChips) / CHIPS_PER_POINT;
}
