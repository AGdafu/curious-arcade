"use client";
import Link from "next/link";
import ChessGame from "@/components/chess/ChessGame";

export default function ChessGamePage() {
  return (
    <div className="relative min-h-screen bg-[#111512]">
      <div className="absolute left-5 top-4 z-40">
        <Link href="/chess" className="rounded-full border border-white/15 bg-[#161b18]/90 px-4 py-2 text-sm text-[#eadcc4]">← 返回选择</Link>
      </div>
      <ChessGame />
    </div>
  );
}
