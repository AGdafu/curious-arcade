import Link from "next/link";
import PointsBadge from "@/components/account/PointsBadge";

/* ─── 游戏目录（按分类） ──────────────────────────────────────────── */
const CATEGORIES = [
  {
    key: "online",
    label: "网游类",
    icon: "🌐",
    accent: {
      text: "text-cyan-600",
      glow: "rgba(34,211,238,0.16)",
      cardHover: "hover:border-cyan-400 pk-card-glow-cyan",
      chip: "bg-gradient-to-r from-cyan-500 to-sky-500 pk-chip-cyan",
      divider: "from-cyan-400/60",
    },
    games: [
      { href: "/spire/game.html", icon: "⚔️", name: "好奇尖塔", desc: "暗黑奇幻 roguelike · 爬塔战斗", ready: true },
    ],
  },
  {
    key: "card",
    label: "纸牌类",
    icon: "🃏",
    accent: {
      text: "text-fuchsia-600",
      glow: "rgba(217,70,239,0.16)",
      cardHover: "hover:border-fuchsia-400 pk-card-glow-fuchsia",
      chip: "bg-gradient-to-r from-fuchsia-500 to-pink-500 pk-chip-fuchsia",
      divider: "from-fuchsia-400/60",
    },
    games: [
      { href: "/poker", icon: "♠️", name: "德州扑克", desc: "单人打 AI · 多人同桌", ready: true  },
      { href: "/doudizhu",      icon: "🀄", name: "斗地主",   desc: "AI对战10分入场",             ready: true },
    ],
  },
  {
    key: "board",
    label: "棋类",
    icon: "♟️",
    accent: {
      text: "text-violet-600",
      glow: "rgba(139,92,246,0.16)",
      cardHover: "hover:border-violet-400 pk-card-glow-violet",
      chip: "bg-gradient-to-r from-violet-500 to-indigo-500 pk-chip-violet",
      divider: "from-violet-400/60",
    },
    games: [
      { href: "/chess", icon: "♟️", name: "国象×将棋", desc: "9×9 融合规则 · 本地双人", ready: true },
    ],
  },
];

/* ─── 单张游戏卡片 ────────────────────────────────────────────────── */
function GameCard({ game, accent }: {
  game: typeof CATEGORIES[0]["games"][0];
  accent: typeof CATEGORIES[0]["accent"];
}) {
  const inner = (
    <div
      className={[
        "group relative flex items-start gap-4 rounded-2xl border p-5",
        "transition-all duration-200",
        game.ready
          ? `border-zinc-200/80 bg-white shadow-sm hover:-translate-y-0.5 ${accent.cardHover}`
          : "border-zinc-200 bg-zinc-50 opacity-60 cursor-default",
      ].join(" ")}
    >
      {/* 悬停时背景霓虹微光 */}
      {game.ready && (
        <div
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: `radial-gradient(ellipse at 30% 50%, ${accent.glow} 0%, transparent 70%)` }}
        />
      )}

      {/* 图标 */}
      <div className="shrink-0 text-2xl leading-none mt-0.5">{game.icon}</div>

      {/* 文字 */}
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-zinc-900 text-base">{game.name}</span>
          {!game.ready && (
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] text-zinc-400">即将上线</span>
          )}
        </div>
        <div className="mt-1 text-sm text-zinc-500 leading-snug">{game.desc}</div>
      </div>

      {/* PLAY 霓虹按钮（hover 通电） */}
      {game.ready && (
        <div className={`ml-auto shrink-0 self-center flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white opacity-0 translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 ${accent.chip}`}>
          <span>▶</span>
          <span>PLAY</span>
        </div>
      )}
    </div>
  );

  return game.ready ? <Link href={game.href}>{inner}</Link> : <div>{inner}</div>;
}

/* ─── 主页面 ──────────────────────────────────────────────────────── */
export default function Home() {
  return (
    <div
      className="flex flex-1 flex-col items-center min-h-screen px-4 pb-16 pt-12 text-zinc-800"
      style={{
        backgroundColor: "#fbf8fd",
        backgroundImage: [
          "radial-gradient(circle at 1px 1px, rgb(139 92 246 / 0.06) 1px, transparent 0)",
          "radial-gradient(70rem 50rem at 100% -10%, rgb(34 211 238 / 0.12), transparent 60%)",
          "radial-gradient(60rem 45rem at -10% 0%, rgb(217 70 239 / 0.12), transparent 55%)",
          "radial-gradient(65rem 55rem at 50% 120%, rgb(99 102 241 / 0.10), transparent 60%)",
        ].join(", "),
        backgroundSize: "22px 22px, 100% 100%, 100% 100%, 100% 100%",
        backgroundRepeat: "repeat, no-repeat, no-repeat, no-repeat",
        backgroundAttachment: "fixed",
      }}
    >
      {/* ── 右上角积分 ── */}
      <PointsBadge />

      <div className="w-full max-w-xl">

        {/* ── 好奇门户返回 ── */}
        <div className="mb-6">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-zinc-200 text-sm text-zinc-600 hover:text-violet-700 hover:border-violet-300 shadow-sm transition-colors"
          >
            <span>🧭</span>
            <span>好奇首页</span>
          </a>
        </div>

        {/* ── 标题区 ── */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white border border-violet-200 text-3xl mb-4" style={{ boxShadow: "0 0 22px rgba(139,92,246,0.18)" }}>
            🎮
          </div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-violet-600 via-fuchsia-500 to-cyan-500 bg-clip-text text-transparent" style={{ filter: "drop-shadow(0 2px 10px rgba(168,85,247,0.25))" }}>
            好奇游戏厅
          </h1>
          <p className="mt-2 text-sm text-zinc-500">用积分入场，打 AI 赚分 · 更多玩法陆续上线</p>
        </div>

        {/* ── 分类游戏列表 ── */}
        <div className="space-y-8">
          {CATEGORIES.map((cat) => (
            <section key={cat.key}>
              {/* 分类标题 */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-base">{cat.icon}</span>
                <span className={`text-xs font-semibold uppercase tracking-widest ${cat.accent.text}`}>
                  {cat.label}
                </span>
                <div className={`flex-1 h-px ml-1 bg-gradient-to-r to-transparent ${cat.accent.divider}`} />
                <span className="text-[11px] text-zinc-400">
                  {cat.games.filter(g => g.ready).length}/{cat.games.length} 已上线
                </span>
              </div>

              {/* 游戏卡片 */}
              {cat.games.length > 0 ? (
                <div className="space-y-2">
                  {cat.games.map((g) => (
                    <GameCard key={g.name} game={g} accent={cat.accent} />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-zinc-300 py-6 text-center text-sm text-zinc-400">
                  敬请期待，好玩的还在路上
                </div>
              )}
            </section>
          ))}
        </div>

        <p className="mt-12 text-center text-xs text-zinc-400">好奇游戏厅 · 同学小圈</p>
      </div>
    </div>
  );
}
