import { NextResponse } from "next/server";
import { readFileSync } from "fs";

export async function GET() {
  let url = process.env.ARCADE_SERVER_URL ?? "";
  if (!url) {
    try { url = readFileSync("/root/cf-arcade-url.txt", "utf-8").trim(); } catch { url = ""; }
  }
  return NextResponse.json({ url });
}
