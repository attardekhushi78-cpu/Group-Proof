"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  FolderPlus,
  KeyRound,
  Layers,
  Users,
} from "lucide-react";
import type { Project, RedZoneAlert, User } from "@/types/domain";
import { Navbar } from "./Navbar";
import { CreateProjectWizard } from "./CreateProjectWizard";

export type ProjectSummary = Project & {
  memberCount: number;
  contributionCount: number;
  redZoneCount: number;
  redZones: RedZoneAlert[];
};

interface StudentHubClientProps {
  user: User;
  initialProjects: ProjectSummary[];
}

export function StudentHubClient({
  user,
  initialProjects,
}: StudentHubClientProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectSummary[]>(initialProjects);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinSuccess, setJoinSuccess] = useState<string | null>(null);

  const refreshProjects = async () => {
    const res = await fetch("/api/projects");
    if (res.ok) {
      const data = (await res.json()) as { projects: ProjectSummary[] };
      setProjects(data.projects);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoining(true);
    setJoinError(null);
    setJoinSuccess(null);
    try {
      const res = await fetch("/api/projects/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: inviteCode }),
      });
      const data = (await res.json()) as { project?: Project; error?: string };
      if (!res.ok || !data.project) {
        setJoinError(data.error ?? "Unable to join project.");
        return;
      }
      setJoinSuccess(`Joined "${data.project.name}". Opening workspace...`);
      setInviteCode("");
      await refreshProjects();
      router.push(`/projects/${data.project.id}`);
    } catch {
      setJoinError("Network error while joining project.");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d6d9e0] dark:border-[#262b34] pb-6">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
              Student Hub
            </p>
            <h1 className="text-2xl font-semibold tracking-tight mt-1">
              Welcome back, {user.name}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Manage your group projects, log multi-domain & invisible work, or join
              a teammate&apos;s project with a <span className="font-mono">GP-</span>{" "}
              invite code.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setWizardOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#0f766e] text-white hover:bg-[#0d655e] transition-colors cursor-pointer shrink-0"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Create New Project</span>
          </button>
        </div>

        {/* Join via Invite Code */}
        <section className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5">
          <form
            onSubmit={handleJoin}
            className="flex flex-col sm:flex-row sm:items-center gap-3"
          >
            <div className="flex items-center gap-2 text-xs font-medium shrink-0">
              <KeyRound className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
              <span>Join Project via Invite Code</span>
            </div>
            <input
              type="text"
              required
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              placeholder="Enter Student Invite Code (e.g., GP-4829)"
              className="flex-1 px-3 py-2 text-sm font-mono uppercase border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
            />
            <button
              type="submit"
              disabled={joining}
              className="px-4 py-2 text-xs font-medium border border-[#0f766e] text-[#0f766e] dark:text-teal-300 hover:bg-[#0f766e] hover:text-white transition-colors cursor-pointer"
            >
              {joining ? "Joining..." : "Join Team"}
            </button>
          </form>
          {joinError && (
            <p className="text-xs text-rose-600 dark:text-rose-400 mt-2">
              {joinError}
            </p>
          )}
          {joinSuccess && (
            <p className="text-xs text-teal-600 dark:text-teal-400 mt-2">
              {joinSuccess}
            </p>
          )}
        </section>

        {/* Existing Projects List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Your Projects ({projects.length})
            </h2>
          </div>

          {projects.length === 0 ? (
            <div className="border border-dashed border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-10 text-center space-y-3">
              <p className="text-sm font-medium">
                You are not a member of any project yet.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create a new project or join the seeded demo team with invite code{" "}
                <span className="font-mono font-semibold">GP-4829</span>.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((proj) => (
                <div
                  key={proj.id}
                  className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-semibold text-base leading-snug">
                        {proj.name}
                      </h3>
                      {proj.redZoneCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30 shrink-0">
                          <AlertTriangle className="w-3 h-3" />
                          {proj.redZoneCount} Red Zone
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                          Healthy
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                      {proj.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {proj.domains.map((d) => (
                        <span
                          key={d}
                          className="text-[11px] px-2 py-0.5 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#d6d9e0] dark:border-[#262b34] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400 font-mono">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {proj.memberCount}/{proj.teamSize}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5" />
                        {proj.contributionCount} logs
                      </span>
                      <span className="text-[11px] px-1.5 py-0.5 bg-[#f7f7f5] dark:bg-[#0b0d10] border border-[#d6d9e0] dark:border-[#262b34]">
                        {proj.studentInviteCode}
                      </span>
                    </div>

                    <Link
                      href={`/projects/${proj.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0f766e] text-white hover:bg-[#0d655e] transition-colors"
                    >
                      <span>Open Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <CreateProjectWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        onCreated={() => void refreshProjects()}
      />
    </div>
  );
}
