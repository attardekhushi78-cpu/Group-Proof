import { NextRequest, NextResponse } from "next/server";
import { repository } from "@/lib/db/repository";
import { ensureDemoSeeded } from "@/lib/db/seed";
import {
  getCurrentSessionUser,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import type { UserRole } from "@/types/domain";

export async function GET() {
  ensureDemoSeeded();
  const user = await getCurrentSessionUser();
  const demoUsers = repository.listUsers();
  return NextResponse.json({ user, demoUsers });
}

export async function POST(req: NextRequest) {
  ensureDemoSeeded();
  const body = (await req.json().catch(() => null)) as {
    name?: string;
    email?: string;
    role?: UserRole;
  } | null;

  const role = body?.role;
  const name = body?.name?.trim() ?? "";
  const email = body?.email?.trim().toLowerCase() ?? "";

  if (role !== "student" && role !== "teacher") {
    return NextResponse.json(
      { error: "Role must be either 'student' or 'teacher'." },
      { status: 400 }
    );
  }
  if (!name || !email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Please provide a valid name and email address." },
      { status: 400 }
    );
  }

  const user = repository.upsertUserSession({ name, email, role });
  const res = NextResponse.json({ user });
  res.cookies.set(SESSION_COOKIE_NAME, user.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
