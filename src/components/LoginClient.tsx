"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  GraduationCap,
  ShieldAlert,
  Sparkles,
  Users,
} from "lucide-react";
import type { User, UserRole } from "@/types/domain";
import { ThemeToggle } from "./ThemeToggle";

interface LoginClientProps {
  currentUser: User | null;
  demoUsers: User[];
}

export function LoginClient({ currentUser, demoUsers }: LoginClientProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<UserRole>(
    currentUser?.role ?? "student"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitSession = async (payload: {
    name: string;
    email: string;
    role: UserRole;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error ?? "Failed to create session.");
        return;
      }
      router.push(data.user.role === "teacher" ? "/teacher" : "/student");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitSession({ name, email, role: selectedRole });
  };

  const students = demoUsers.filter((u) => u.role === "student");
  const teachers = demoUsers.filter((u) => u.role === "teacher");

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 bg-[#0f766e] text-white font-mono text-xs font-bold">
              GP
            </span>
            <span className="font-semibold tracking-tight">GroupProof</span>
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 border-l border-[#d6d9e0] dark:border-[#262b34] pl-2.5">
              Contribution Evidence & Viva Review Ledger
            </span>
          </div>
          <div className="flex items-center gap-2">
            {currentUser && (
              <button
                type="button"
                onClick={() =>
                  router.push(currentUser.role === "teacher" ? "/teacher" : "/student")
                }
                className="text-xs px-3 py-1.5 bg-[#0f766e] text-white font-medium hover:bg-[#0d655e] transition-colors cursor-pointer"
              >
                Resume as {currentUser.name} →
              </button>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left column: Value proposition + sharp feature pillars */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono uppercase tracking-wider border border-[#0f766e]/30 bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-300">
              Academic Project Accountability
            </div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
              Every contribution proven. Invisible work recognized.
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              GroupProof gives student teams a multi-domain evidence ledger—including
              research, debugging, mentoring, and failed experiments—while giving
              professors click-to-verify audit trails and Red Zone health alerts.
            </p>
          </div>

          <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] divide-y divide-[#d6d9e0] dark:divide-[#262b34]">
            <div className="p-3.5 flex items-start gap-3">
              <Users className="w-4 h-4 text-[#0f766e] dark:text-teal-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Multi-Domain + Invisible Work</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Log code PRs, docs, demos, debugging, mentoring shout-outs, and
                  dead-end experiments across custom team domains.
                </p>
              </div>
            </div>
            <div className="p-3.5 flex items-start gap-3">
              <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Automated Red Zone Engine</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Flags &gt;60% contributor overload, 2-week inactivity, and sudden
                  member drop-offs early—before final viva day.
                </p>
              </div>
            </div>
            <div className="p-3.5 flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold">Role-Separated AI Viva</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Students get private self-prep questions on their own work. Teachers
                  get a separate audit panel for viva probing.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Role cards + Local session sign-in + Demo quick switch */}
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                Select Your Role & Start Session
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Skeleton session login — choose Student or Teacher and enter your
                name/email, or pick a pre-seeded demo account below.
              </p>
            </div>

            {/* Two Role Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedRole("student")}
                className={`text-left p-4 border transition-colors cursor-pointer ${
                  selectedRole === "student"
                    ? "border-[#0f766e] bg-[#0f766e]/5 dark:bg-teal-500/10"
                    : "border-[#d6d9e0] dark:border-[#262b34] hover:border-slate-400 dark:hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between">
                  <GraduationCap
                    className={`w-5 h-5 ${
                      selectedRole === "student"
                        ? "text-[#0f766e] dark:text-teal-400"
                        : "text-slate-500"
                    }`}
                  />
                  {selectedRole === "student" && (
                    <CheckCircle2 className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
                  )}
                </div>
                <p className="font-semibold text-sm mt-3">Continue as Student</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Create projects, join with <span className="font-mono">GP-</span>{" "}
                  codes, log evidence, confirm peers, and practice viva.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedRole("teacher")}
                className={`text-left p-4 border transition-colors cursor-pointer ${
                  selectedRole === "teacher"
                    ? "border-[#0f766e] bg-[#0f766e]/5 dark:bg-teal-500/10"
                    : "border-[#d6d9e0] dark:border-[#262b34] hover:border-slate-400 dark:hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between">
                  <BookOpenCheck
                    className={`w-5 h-5 ${
                      selectedRole === "teacher"
                        ? "text-[#0f766e] dark:text-teal-400"
                        : "text-slate-500"
                    }`}
                  />
                  {selectedRole === "teacher" && (
                    <CheckCircle2 className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
                  )}
                </div>
                <p className="font-semibold text-sm mt-3">Continue as Teacher</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Add projects with <span className="font-mono">TCH-</span> share
                  codes, inspect Red Zones, verify links, and run viva audits.
                </p>
              </button>
            </div>

            {/* Session Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      selectedRole === "teacher"
                        ? "e.g., Prof. Meera Joshi"
                        : "e.g., Sneha Patil"
                    }
                    className="w-full px-3 py-2 text-sm border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    College Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@college.edu"
                    className="w-full px-3 py-2 text-sm border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
                  />
                </div>
              </div>

              {error && (
                <div className="p-2.5 text-xs border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#0f766e] text-white hover:bg-[#0d655e] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span>
                  {loading
                    ? "Signing in..."
                    : selectedRole === "teacher"
                    ? "Enter Teacher Dashboard"
                    : "Enter Student Hub"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Pre-seeded Demo Quick Login */}
          <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  1-Click Seeded Demo Accounts
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pre-loaded project: <span className="font-medium">Semester Mini-Project</span>{" "}
                  (Student code <span className="font-mono">GP-4829</span> · Teacher code{" "}
                  <span className="font-mono">TCH-9012</span>)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {students.slice(0, 4).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    void submitSession({ name: u.name, email: u.email, role: "student" })
                  }
                  className="flex items-center justify-between px-3 py-2 text-left text-xs border border-[#d6d9e0] dark:border-[#262b34] hover:border-[#0f766e] hover:bg-[#0f766e]/5 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="font-medium">{u.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 border border-[#d6d9e0] dark:border-[#262b34]">
                    Student
                  </span>
                </button>
              ))}

              {teachers.slice(0, 2).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    void submitSession({ name: u.name, email: u.email, role: "teacher" })
                  }
                  className="sm:col-span-2 flex items-center justify-between px-3 py-2 text-left text-xs border border-[#0f766e]/40 bg-[#0f766e]/5 hover:bg-[#0f766e]/10 transition-colors cursor-pointer"
                >
                  <div>
                    <div className="font-medium">{u.name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-[#0f766e] text-white">
                    Teacher Review
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
