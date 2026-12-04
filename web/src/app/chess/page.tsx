import Link from "next/link";

export default function ChessPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#111512] px-5 py-16 text-[#f3eadb]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_12%,rgba(173,132,73,.16),transparent_55%),linear-gradient(135deg,rgba(38,68,55,.48),transparent_45%)]" />
      <Link href="/" className="absolute left-5 top-5 z-10 rounded-full border border-white/15 bg-black/25 px-4 py-2 text-sm text-[#dbcdb6] transition hover:bg-white/10">← 返回大厅</Link>
      <div className="relative w-full max-w-3xl">
        <p className="mb-3 text-center text-xs font-semibold tracking-[.38em] text-[#c7a872]">好奇游戏厅 / 棋类</p>
        <h1 className="text-center font-serif text-4xl font-semibold tracking-[.12em] sm:text-5xl">国象 × 将棋</h1>
        <p className="mx-auto mt-4 max-w-lg text-center text-sm leading-7 text-[#b5b5a9]">两种棋制，同一张棋盘。选择对局方式，落子、吃子与打入都在这里完成。</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <Link href="/chess-game" className="group rounded-2xl border border-[#9d7d4f]/50 bg-[linear-gradient(150deg,rgba(67,57,39,.9),rgba(27,33,27,.96))] p-6 shadow-[0_20px_50px_rgba(0,0,0,.25)] transition hover:-translate-y-1 hover:border-[#d7b883] hover:shadow-[0_25px_55px_rgba(0,0,0,.38)]">
            <span className="text-3xl">♟</span>
            <div className="mt-8 flex items-center justify-between"><h2 className="text-xl font-semibold">本地双人</h2><span className="text-[#d2b17b] transition group-hover:translate-x-1">↗</span></div>
            <p className="mt-2 text-sm leading-6 text-[#bcb6a7]">同屏轮流落子，棋盘会转向下一位玩家。</p>
          </Link>
          <Link href="/chess-ai" className="group rounded-2xl border border-[#4a655a]/65 bg-[linear-gradient(150deg,rgba(37,65,55,.84),rgba(24,34,31,.96))] p-6 shadow-[0_20px_50px_rgba(0,0,0,.25)] transition hover:-translate-y-1 hover:border-[#91b3a0] hover:shadow-[0_25px_55px_rgba(0,0,0,.38)]">
            <span className="text-3xl">♜</span>
            <div className="mt-8 flex items-center justify-between"><h2 className="text-xl font-semibold">人机对战</h2><span className="text-[#a5c4b2] transition group-hover:translate-x-1">↗</span></div>
            <p className="mt-2 text-sm leading-6 text-[#b4c2b8]">选定执方，与电脑对弈。</p>
          </Link>
        </div>
      </div>
    </main>
  );
}
