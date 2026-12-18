import { NextResponse } from "next/server";
import { getDatabase } from "@/lib/db/sqlite";
import { ensureDemoSeeded } from "@/lib/db/seed";

export async function GET() {
  ensureDemoSeeded();
  const db = getDatabase();
  const row = db.prepare("SELECT COUNT(*) AS count FROM projects").get() as {
    count: number;
  };
  return NextResponse.json({
    ok: true,
    database: "sqlite",
    projectCount: row.count,
    aiMode: process.env.GEMINI_API_KEY?.trim() ? "gemini" : "deterministic-fallback",
  });
}
