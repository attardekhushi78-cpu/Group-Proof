"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  Info,
  Layers,
  Sparkles,
  Users,
} from "lucide-react";
import type {
  Contribution,
  PeerConfirmation,
  Project,
  ProjectAnalytics,
  ProjectMember,
  User,
} from "@/types/domain";
import { Navbar } from "./Navbar";
import { RedZoneBanner } from "./RedZoneBanner";
import { DomainBreakdownChart } from "./DomainBreakdownChart";
import { ConsistencyTimeline } from "./ConsistencyTimeline";
import { ContributionForm } from "./ContributionForm";
import { ActivityFeed } from "./ActivityFeed";
import { VivaPanel } from "./VivaPanel";

interface ProjectWorkspaceClientProps {
  user: User;
  project: Project;
  initialMembers: ProjectMember[];
  initialContributions: Contribution[];
  initialAnalytics: ProjectAnalytics;
}

export function ProjectWorkspaceClient({
  user,
  project,
  initialMembers,
  initialContributions,
  initialAnalytics,
}: ProjectWorkspaceClientProps) {
  const [members, setMembers] = useState<ProjectMember[]>(initialMembers);
  const [contributions, setContributions] =
    useState<Contribution[]>(initialContributions);
  const [analytics, setAnalytics] =
    useState<ProjectAnalytics>(initialAnalytics);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [savingDomains, setSavingDomains] = useState(false);

  const currentMember = members.find((m) => m.userId === user.id);

  const reloadWorkspace = async () => {
    const res = await fetch(`/api/projects/${project.id}`);
    if (res.ok) {
      const data = (await res.json()) as {
        members: ProjectMember[];
        contributions: Contribution[];
        analytics: ProjectAnalytics;
      };
      setMembers(data.members);
      setContributions(data.contributions);
      setAnalytics(data.analytics);
    }
  };

  const handleContributionCreated = () => {
    void reloadWorkspace();
  };

  const handleReviewUpdated = (
    contributionId: string,
    confirmations: PeerConfirmation[]
  ) => {
    setContributions((prev) =>
      prev.map((c) => (c.id === contributionId ? { ...c, confirmations } : c))
    );
    void reloadWorkspace();
  };

  const toggleMyDomain = async (domain: string) => {
    if (!currentMember || savingDomains) return;
    const nextDomains = currentMember.domains.includes(domain)
      ? currentMember.domains.filter((d) => d !== domain)
      : [...currentMember.domains, domain];

    setSavingDomains(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/members/domains`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domains: nextDomains }),
      });
      if (res.ok) {
        await reloadWorkspace();
      }
    } finally {
      setSavingDomains(false);
    }
  };

  const copyCode = (val: string) => {
    void navigator.clipboard?.writeText(val);
    setCopiedCode(val);
    setTimeout(() => setCopiedCode(null), 1500);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar user={user} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Back link & Jump Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={user.role === "teacher" ? "/teacher" : "/student"}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0f766e]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              Back to{" "}
              {user.role === "teacher" ? "Teacher Dashboard" : "Student Hub"}
            </span>
          </Link>

          <nav className="flex flex-wrap items-center gap-2 text-xs">
            <a
              href="#breakdown"
              className="px-2.5 py-1 border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] hover:border-[#0f766e]"
            >
              Breakdown & Provenance
            </a>
            <a
              href="#timeline"
              className="px-2.5 py-1 border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] hover:border-[#0f766e]"
            >
              Consistency
            </a>
            <a
              href="#activity"
              className="px-2.5 py-1 border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] hover:border-[#0f766e]"
            >
              Evidence Feed
            </a>
            <a
              href="#viva"
              className="px-2.5 py-1 border border-[#0f766e]/40 bg-[#0f766e]/5 text-[#0f766e] dark:text-teal-300 font-medium"
            >
              {user.role === "teacher" ? "Teacher Viva Audit" : "My Viva Prep"}
            </a>
          </nav>
        </div>

        {/* Teacher Decision-Support Note */}
        {user.role === "teacher" && (
          <div className="border border-[#0f766e]/40 bg-[#0f766e]/5 px-4 py-3 flex items-start gap-2.5 text-xs">
            <Info className="w-4 h-4 text-[#0f766e] dark:text-teal-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Teacher Review Mode: </span>
              <span>
                Supports teacher review and viva evaluation — does not
                automatically assign grades. You are not counted as a student
                team member.
              </span>
            </div>
          </div>
        )}

        {/* Project Header Card */}
        <section className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">
                  {project.name}
                </h1>
                <span className="text-[11px] font-mono px-2 py-0.5 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]">
                  {members.length}/{project.teamSize} Students
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {project.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyCode(project.studentInviteCode)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] cursor-pointer"
                title="Copy Student Invite Code"
              >
                <span className="text-slate-500">Student:</span>
                <span className="font-mono font-semibold">
                  {project.studentInviteCode}
                </span>
                {copiedCode === project.studentInviteCode ? (
                  <Check className="w-3.5 h-3.5 text-teal-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() => copyCode(project.teacherShareCode)}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-xs border border-[#0f766e]/40 bg-[#0f766e]/5 cursor-pointer"
                title="Copy Teacher Share Code"
              >
                <span className="text-[#0f766e] dark:text-teal-400">
                  Teacher:
                </span>
                <span className="font-mono font-semibold">
                  {project.teacherShareCode}
                </span>
                {copiedCode === project.teacherShareCode ? (
                  <Check className="w-3.5 h-3.5 text-teal-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
            </div>
          </div>

          {/* Student Self Domain Selector */}
          {user.role === "student" && currentMember && (
            <div className="pt-3 border-t border-[#d6d9e0] dark:border-[#262b34] flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-slate-600 dark:text-slate-300">
                My Assigned Domains (click to toggle):
              </span>
              {project.domains.map((domain) => {
                const active = currentMember.domains.includes(domain);
                return (
                  <button
                    key={domain}
                    type="button"
                    disabled={savingDomains}
                    onClick={() => void toggleMyDomain(domain)}
                    className={`px-2.5 py-1 border text-xs transition-colors cursor-pointer ${
                      active
                        ? "bg-[#0f766e] text-white border-[#0f766e]"
                        : "border-[#d6d9e0] dark:border-[#262b34] text-slate-600 dark:text-slate-400 hover:border-[#0f766e]"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {domain}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Automated Red Zone Warning Engine */}
        <RedZoneBanner alerts={analytics.redZones} />

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-3.5">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Layers className="w-3.5 h-3.5" /> Total Logged Evidence
            </div>
            <div className="text-xl font-mono font-semibold mt-1">
              {analytics.totalContributions}
            </div>
          </div>
          <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-3.5">
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
              <Sparkles className="w-3.5 h-3.5" /> Invisible & Research Work
            </div>
            <div className="text-xl font-mono font-semibold mt-1">
              {analytics.totalInvisibleWork}
            </div>
          </div>
          <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-3.5">
            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> Peer Confirmations
            </div>
            <div className="text-xl font-mono font-semibold mt-1">
              {analytics.totalConfirmed}
            </div>
          </div>
          <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-3.5">
            <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <Flag className="w-3.5 h-3.5" /> Peer Flags
            </div>
            <div className="text-xl font-mono font-semibold mt-1">
              {analytics.totalFlagged}
            </div>
          </div>
        </section>

        {/* Multi-Domain Breakdown & Click-to-Verify Provenance */}
        <section id="breakdown">
          <DomainBreakdownChart
            domains={project.domains}
            members={analytics.members}
            contributions={contributions}
          />
        </section>

        {/* Consistency Timeline */}
        <section id="timeline">
          <ConsistencyTimeline
            projectTimeline={analytics.projectWeeklyTimeline}
            members={analytics.members}
          />
        </section>

        {/* Role-Separated AI Viva Section */}
        <section id="viva">
          <VivaPanel
            projectId={project.id}
            viewerRole={user.role}
            contributions={contributions}
          />
        </section>

        {/* Log Form (Students Only) + Live Activity Feed */}
        <section id="activity" className="space-y-6">
          {user.role === "student" && (
            <ContributionForm
              projectId={project.id}
              currentUserId={user.id}
              domains={project.domains}
              members={members}
              onCreated={handleContributionCreated}
            />
          )}

          <ActivityFeed
            projectId={project.id}
            contributions={contributions}
            domains={project.domains}
            currentUserId={user.id}
            viewerRole={user.role}
            onReviewUpdated={handleReviewUpdated}
          />
        </section>

        {/* Team Roster Footer */}
        <section className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-medium">
            <Users className="w-4 h-4 text-[#0f766e]" />
            <span>Student Roster ({members.length}):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <span
                key={m.userId}
                className="px-2.5 py-1 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]"
              >
                <span className="font-medium">{m.userName}</span>{" "}
                <span className="text-slate-500 font-mono">
                  ({m.domains.join(", ") || "All"})
                </span>
              </span>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
