// 斗地主游戏引擎（服务端）—— 纯函数，无副作用

// ─── 牌面值 ───────────────────────────────────────────────────────────────────
// 3~10 → 3~10, J=11, Q=12, K=13, A=14, 2=15, 小王=16, 大王=17
export type CardVal = 3|4|5|6|7|8|9|10|11|12|13|14|15|16|17;
export type Suit = "S"|"H"|"D"|"C"|"BJ"|"RJ"; // spade/heart/diamond/club/BlackJoker/RedJoker
export interface Card { val: CardVal; suit: Suit; id: string }

const RANKS: CardVal[] = [3,4,5,6,7,8,9,10,11,12,13,14,15];
const SUITS: Suit[] = ["S","H","D","C"];

export function buildDeck(): Card[] {
  const deck: Card[] = [];
  for (const v of RANKS)
    for (const s of SUITS)
      deck.push({ val: v, suit: s, id: `${v}${s}` });
  deck.push({ val: 16, suit: "BJ", id: "BJ" });
  deck.push({ val: 17, suit: "RJ", id: "RJ" });
  return deck;
}

export function shuffleDeck(deck: Card[], seed: number): Card[] {
  const d = [...deck];
  let s = seed;
  for (let i = d.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// ─── 牌型 ─────────────────────────────────────────────────────────────────────
export type HandKind =
  | "single" | "pair" | "triple"
  | "tripleOne" | "triplePair"
  | "seq" | "seqPair" | "seqTriple"
  | "seqTripleOnes" | "seqTriplePairs"
  | "fourTwo"
  | "bomb" | "rocket";

export interface HandShape { kind: HandKind; value: CardVal; len: number }

/** 按牌值分桶 */
function groups(vals: CardVal[]): Map<CardVal, number> {
  const m = new Map<CardVal, number>();
  for (const v of vals) m.set(v, (m.get(v) ?? 0) + 1);
  return m;
}

function sorted(vals: CardVal[]): CardVal[] {
  return [...vals].sort((a, b) => a - b);
}

/** 检测顺子（单张顺）: 5+ 连续，无 2 无王 */
function checkSeq(vals: CardVal[]): boolean {
  if (vals.length < 5) return false;
  for (const v of vals) if (v >= 15) return false;
  const s = sorted(vals);
  const g = groups(s);
  for (const c of g.values()) if (c > 1) return false;
  for (let i = 1; i < s.length; i++) if (s[i] - s[i-1] !== 1) return false;
  return true;
}

/** 检测连对: 3+ 对，连续，无 2 无王 */
function checkSeqPair(vals: CardVal[]): boolean {
  if (vals.length < 6 || vals.length % 2 !== 0) return false;
  const g = groups(vals);
  const keys = sorted([...g.keys()]);
  for (const [v, c] of g) { if (c !== 2) return false; if (v >= 15) return false; }
  for (let i = 1; i < keys.length; i++) if (keys[i] - keys[i-1] !== 1) return false;
  return true;
}

/** 检测飞机（连三张）: 2+ 三张连续，无 2 无王 */
function triplesInSeq(g: Map<CardVal, number>): CardVal[] {
  const triples = sorted([...g.entries()].filter(([,c]) => c >= 3).map(([v]) => v));
  return triples.filter(v => v < 15);
}

export function classify(cards: Card[]): HandShape | null {
  if (cards.length === 0) return null;
  const vals: CardVal[] = cards.map(c => c.val);
  const g = groups(vals);
  const n = cards.length;

  // 火箭
  if (n === 2 && vals.includes(16) && vals.includes(17))
    return { kind: "rocket", value: 17, len: 2 };

  // 炸弹
  if (n === 4 && g.size === 1) {
    const v = [...g.keys()][0];
    return { kind: "bomb", value: v, len: 4 };
  }

  // 单张
  if (n === 1) return { kind: "single", value: vals[0], len: 1 };

  // 对子
  if (n === 2 && g.size === 1) {
    const v = [...g.keys()][0];
    return { kind: "pair", value: v, len: 2 };
  }

  // 三张
  if (n === 3 && g.size === 1) {
    const v = [...g.keys()][0];
    return { kind: "triple", value: v, len: 3 };
  }

  // 三带一
  if (n === 4) {
    for (const [v, c] of g) if (c === 3) return { kind: "tripleOne", value: v, len: 4 };
  }

  // 三带二
  if (n === 5) {
    for (const [v, c] of g) if (c === 3) {
      const rest = [...g.entries()].filter(([vv]) => vv !== v);
      if (rest.length === 1 && rest[0][1] === 2)
        return { kind: "triplePair", value: v, len: 5 };
    }
  }

  // 顺子
  if (checkSeq(vals)) return { kind: "seq", value: sorted(vals)[0], len: n };

  // 连对
  if (checkSeqPair(vals)) return { kind: "seqPair", value: sorted([...g.keys()])[0], len: n };

  // 飞机系列
  const ts = triplesInSeq(g);
  if (ts.length >= 2) {
    const sk = sorted(ts);
    const isConsec = sk.every((v, i) => i === 0 || v - sk[i-1] === 1);
    if (isConsec) {
      const tripleCount = sk.length;
      const tripleCards = tripleCount * 3;
      const extra = n - tripleCards;
      if (extra === 0) return { kind: "seqTriple", value: sk[0], len: n };
      if (extra === tripleCount) {
        // 验证附带牌不重复到三张
        const tripleSets = new Set(sk);
        const kickers = vals.filter(v => {
          const cnt = (g.get(v) ?? 0);
          return cnt < 3 || (tripleSets.has(v) && cnt > 3);
        });
        if (kickers.length === tripleCount) return { kind: "seqTripleOnes", value: sk[0], len: n };
      }
      if (extra === tripleCount * 2) {
        const nonTriple = [...g.entries()].filter(([v]) => !ts.includes(v));
        if (nonTriple.every(([,c]) => c === 2))
          return { kind: "seqTriplePairs", value: sk[0], len: n };
      }
    }
  }

  // 四带二 (四带两单 or 四带两对)
  if (n === 6 || n === 8) {
    for (const [v, c] of g) {
      if (c === 4) {
        const extras = n - 4;
        const ekickers = vals.filter(vv => vv !== v);
        if (extras === 2) return { kind: "fourTwo", value: v, len: n };
        if (extras === 4) {
          const eg = groups(ekickers);
          if ([...eg.values()].every(cc => cc === 2)) return { kind: "fourTwo", value: v, len: n };
        }
      }
    }
  }

  return null;
}

/** 能否用 next 打 prev（prev=null 表示自由出牌） */
export function canBeat(prev: HandShape | null, next: HandShape): boolean {
  if (!prev) return true;
  if (next.kind === "rocket") return true;
  if (next.kind === "bomb") {
    if (prev.kind === "bomb") return next.value > prev.value;
    if (prev.kind === "rocket") return false;
    return true;
  }
  if (prev.kind === "bomb" || prev.kind === "rocket") return false;
  if (next.kind !== prev.kind) return false;
  if (next.len !== prev.len) return false;
  return next.value > prev.value;
}

// ─── 游戏状态 ──────────────────────────────────────────────────────────────────
export type DdzPhase = "waiting" | "playing" | "over";

export interface DdzState {
  phase: DdzPhase;
  hands: Record<string, Card[]>;        // playerId → hand
  landlordCards: Card[];                // 3张底牌（亮出后可见）
  landlord: string;                     // 地主 playerId
  turn: string;                         // 当前出牌方
  lastPlay: { playerId: string; cards: Card[]; shape: HandShape } | null;
  winner: string | null;
}

export function dealGame(players: [string, string], seed: number): DdzState {
  const deck = shuffleDeck(buildDeck(), seed);
  const [p0, p1] = players;
  const landlordIdx = seed % 2 === 0 ? 0 : 1;
  const landlord = players[landlordIdx];
  const landlordCards = deck.slice(0, 3);
  const h0 = landlordIdx === 0
    ? [...landlordCards, ...deck.slice(3, 20)]
    : deck.slice(3, 20);
  const h1 = landlordIdx === 1
    ? [...landlordCards, ...deck.slice(20, 37)]
    : deck.slice(20, 37);

  return {
    phase: "playing",
    hands: { [p0]: h0, [p1]: h1 },
    landlordCards,
    landlord,
    turn: landlord,
    lastPlay: null,
    winner: null,
  };
}

export interface PlayResult {
  ok: boolean;
  error?: string;
  state?: DdzState;
}

export function applyPlay(state: DdzState, playerId: string, cardIds: string[]): PlayResult {
  if (state.phase !== "playing") return { ok: false, error: "游戏未进行中" };
  if (state.turn !== playerId) return { ok: false, error: "不是你的回合" };

  const hand = state.hands[playerId];
  if (!hand) return { ok: false, error: "玩家不存在" };

  // 过牌
  if (cardIds.length === 0) {
    if (!state.lastPlay || state.lastPlay.playerId === playerId)
      return { ok: false, error: "自由出牌不能过" };
    const players = Object.keys(state.hands);
    const other = players.find(p => p !== playerId)!;
    return { ok: true, state: { ...state, turn: other } };
  }

  // 找到手牌中对应的牌
  const played: Card[] = [];
  const remaining = [...hand];
  for (const id of cardIds) {
    const idx = remaining.findIndex(c => c.id === id);
    if (idx === -1) return { ok: false, error: `手牌中没有 ${id}` };
    played.push(remaining.splice(idx, 1)[0]);
  }

  // 识别牌型
  const shape = classify(played);
  if (!shape) return { ok: false, error: "无效牌型" };

  // 能否打出（若上一手是自己出的，视为自由出牌，2人模式中对手已过牌）
  const prevShape = (state.lastPlay && state.lastPlay.playerId !== playerId)
    ? state.lastPlay.shape
    : null;
  if (!canBeat(prevShape, shape))
    return { ok: false, error: "不能压过上家" };

  const players = Object.keys(state.hands);
  const other = players.find(p => p !== playerId)!;

  const newState: DdzState = {
    ...state,
    hands: { ...state.hands, [playerId]: remaining },
    lastPlay: { playerId, cards: played, shape },
    turn: other,
    winner: remaining.length === 0 ? playerId : null,
    phase: remaining.length === 0 ? "over" : "playing",
  };
  return { ok: true, state: newState };
}
