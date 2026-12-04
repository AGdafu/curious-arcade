"use client";
import Link from "next/link";
import ChessGame from "@/components/chess/ChessGame";

export default function ChessLocalPage() {
  return (
    <div className="relative min-h-screen" style={{background:"radial-gradient(ellipse at 50% 30%, #1e1b2e 0%, #0f0d1a 100%)"}}>
      <div className="absolute top-4 left-4 z-40">
        <Link href="/chess" className="text-sm text-zinc-500 hover:text-zinc-300">← 返回选择</Link>
      </div>
      <ChessGame />
    </div>
  );
}
