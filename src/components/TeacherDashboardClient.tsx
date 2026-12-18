"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Info,
  KeyRound,
  Layers,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { MemberAnalytics, Project, RedZoneAlert, User } from "@/types/domain";
import { Navbar } from "./Navbar";

export type TeacherProjectSummary = Project & {
  memberCount: number;
  contributionCount: number;
  invisibleWorkCount: number;
  flaggedCount: number;
  redZones: RedZoneAlert[];
  memberSummary: Pick<
    MemberAnalytics,
    "userId" | "userName" | "authoredCount" | "coContributedCount" | "sharePercentage"
  >[];
};

interface TeacherDashboardClientProps {
  user: User;
  initialProjects: TeacherProjectSummary[];
}

export function TeacherDashboardClient({
  user,
  initialProjects,
}: TeacherDashboardClientProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<TeacherProjectSummary[]>(initialProjects);
  const [shareCode, setShareCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/projects/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: shareCode }),
      });
      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        setError(data.error ?? "Unable to add project.");
        return;
      }
      setSuccess(`Added "${data.project.name}" to your review dashboard.`);
      setShareCode("");
      router.refresh();
      // Also update client state by navigating directly or reloading page data
      window.location.href = `/projects/${data.project.id}`;
    } catch {
      setError("Network error while adding project.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Decision Support Disclaimer */}
        <div className="border border-[#0f766e]/40 bg-[#0f766e]/5 px-4 py-3 flex items-start gap-2.5 text-xs">
          <Info className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Decision Support Only: </span>
            <span className="text-slate-700 dark:text-slate-300">
              Supports teacher review and viva evaluation — does not automatically
              assign grades.
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d6d9e0] dark:border-[#262b34] pb-5">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
              Teacher Review Dashboard
            </p>
            <h1 className="text-2xl font-semibold tracking-tight mt-1">
              {user.name}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Add student projects with a <span className="font-mono">TCH-</span>{" "}
              share code to compare multi-domain contributions, verify links, and
              access private viva audit probes.
            </p>
          </div>
        </div>

        {/* Add Project via Teacher Share Code */}
        <section className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5">
          <form
            onSubmit={handleAddProject}
            className="flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <div className="flex items-center gap-2 text-xs font-medium shrink-0">
              <KeyRound className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
              <span>Add Project via Teacher Share Code</span>
            </div>
            <input
              type="text"
              required
              value={shareCode}
              onChange={(e) => setShareCode(e.target.value.toUpperCase())}
              placeholder="Enter Teacher Share Code (e.g., TCH-9012)"
              className="flex-1 px-3 py-2 text-sm font-mono uppercase border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-xs font-medium bg-[#0f766e] text-white hover:bg-[#0d655e] transition-colors cursor-pointer"
            >
              {loading ? "Linking..." : "Add to Dashboard"}
            </button>
          </form>
          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400 mt-2">
              {error}
            </p>
          )}
          {success && (
            <p className="text-xs text-teal-600 dark:text-teal-400 mt-2">
              {success}
            </p>
          )}
        </section>

        {/* Linked Projects */}
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Monitored Student Projects ({projects.length})
          </h2>

          {projects.length === 0 ? (
            <div className="border border-dashed border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-10 text-center space-y-2">
              <p className="text-sm font-medium">No projects linked yet.</p>
              <p className="text-xs text-slate-500">
                Enter a <span className="font-mono font-semibold">TCH-...</span>{" "}
                code above (sample: <span className="font-mono">TCH-9012</span>).
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold">{proj.name}</h3>
                        <span className="text-[11px] font-mono px-1.5 py-0.5 border border-[#d6d9e0] dark:border-[#262b34]">
                          {proj.teacherShareCode}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {proj.description}
                      </p>
                    </div>

                    <Link
                      href={`/projects/${proj.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0f766e] text-white hover:bg-[#0d655e] transition-colors shrink-0 self-start"
                    >
                      <span>Open Audit & Viva Review</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {/* Quick Metrics Row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="p-2.5 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]">
                      <div className="text-slate-500 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> Student Members
                      </div>
                      <div className="font-mono font-semibold text-base mt-0.5">
                        {proj.memberCount}
                      </div>
                    </div>
                    <div className="p-2.5 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]">
                      <div className="text-slate-500 flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5" /> Logged Evidence
                      </div>
                      <div className="font-mono font-semibold text-base mt-0.5">
                        {proj.contributionCount}
                      </div>
                    </div>
                    <div className="p-2.5 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]">
                      <div className="text-slate-500 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> Invisible Work
                      </div>
                      <div className="font-mono font-semibold text-base mt-0.5">
                        {proj.invisibleWorkCount}
                      </div>
                    </div>
                    <div className="p-2.5 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]">
                      <div className="text-slate-500 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Red Zone Alerts
                      </div>
                      <div
                        className={`font-mono font-semibold text-base mt-0.5 ${
                          proj.redZones.length > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {proj.redZones.length}
                      </div>
                    </div>
                  </div>

                  {/* Side-by-Side Member Share Preview + Red Zone Badges */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#d6d9e0] dark:border-[#262b34]">
                    <div className="space-y-2">
                      <p className="text-[11px] font-mono uppercase text-slate-500">
                        Side-by-Side Contribution Share
                      </p>
                      <div className="space-y-1.5">
                        {proj.memberSummary.map((m) => (
                          <div key={m.userId} className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium">{m.userName}</span>
                              <span className="font-mono text-slate-600 dark:text-slate-400">
                                {m.authoredCount} authored
                                {m.coContributedCount > 0
                                  ? ` + ${m.coContributedCount} co-contrib`
                                  : ""}{" "}
                                ({m.sharePercentage}%)
                              </span>
                            </div>
                            <div className="h-1.5 bg-[#efeff2] dark:bg-[#1e232c] overflow-hidden">
                              <div
                                className={`h-full ${
                                  m.sharePercentage > 60
                                    ? "bg-rose-500"
                                    : "bg-[#0f766e]"
                                }`}
                                style={{ width: `${Math.max(m.sharePercentage, 3)}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-[11px] font-mono uppercase text-slate-500">
                        Automated Health Status
                      </p>
                      {proj.redZones.length === 0 ? (
                        <p className="text-xs text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 bg-emerald-500/5 p-2.5">
                          No Red Zone alerts triggered for this project.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {proj.redZones.map((rz) => (
                            <div
                              key={rz.id}
                              className="p-2 text-xs border border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200 flex items-start gap-2"
                            >
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                              <div>
                                <span className="font-semibold">{rz.title}</span>
                                <p className="text-[11px] opacity-90">{rz.description}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
