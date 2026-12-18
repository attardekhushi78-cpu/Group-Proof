"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck, GraduationCap, BookOpenCheck } from "lucide-react";
import type { User } from "@/types/domain";
import { ThemeToggle } from "./ThemeToggle";

interface NavbarProps {
  user: User | null;
}

export function Navbar({ user }: NavbarProps) {
  const router = useRouter();

  const handleSignOut = async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#d6d9e0] dark:border-[#262b34] bg-white/95 dark:bg-[#12151a]/95 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href={user ? (user.role === "teacher" ? "/teacher" : "/student") : "/"}
            className="flex items-center gap-2 font-semibold tracking-tight text-base"
          >
            <span className="inline-flex items-center justify-center w-7 h-7 bg-[#0f766e] text-white">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>GroupProof</span>
          </Link>

          {user && (
            <nav className="hidden sm:flex items-center gap-1 text-xs">
              <Link
                href={user.role === "teacher" ? "/teacher" : "/student"}
                className="px-2.5 py-1 border border-transparent hover:border-[#d6d9e0] dark:hover:border-[#262b34] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
              >
                {user.role === "teacher" ? "Teacher Dashboard" : "Student Hub"}
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {user && (
            <div className="flex items-center gap-2 px-2.5 py-1 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] text-xs">
              {user.role === "teacher" ? (
                <BookOpenCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              ) : (
                <GraduationCap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              )}
              <span className="font-medium truncate max-w-[120px] sm:max-w-[180px]">
                {user.name}
              </span>
              <span className="uppercase font-mono text-[10px] px-1.5 py-0.5 bg-[#0f766e]/10 text-[#0f766e] dark:bg-teal-500/15 dark:text-teal-300 border border-[#0f766e]/20">
                {user.role}
              </span>
            </div>
          )}

          <ThemeToggle />

          {user && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Switch User</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
