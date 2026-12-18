"use client";

import { useEffect, useState } from "react";
import { Lock, RefreshCw, ShieldAlert, Sparkles } from "lucide-react";
import type {
  Contribution,
  StudentVivaResponse,
  TeacherVivaResponse,
  UserRole,
} from "@/types/domain";

interface VivaPanelProps {
  projectId: string;
  viewerRole: UserRole;
  contributions: Contribution[];
}

export function VivaPanel({
  projectId,
  viewerRole,
  contributions,
}: VivaPanelProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [studentViva, setStudentViva] = useState<StudentVivaResponse | null>(null);
  const [teacherViva, setTeacherViva] = useState<TeacherVivaResponse | null>(null);

  const fetchViva = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint =
        viewerRole === "teacher"
          ? `/api/projects/${projectId}/viva/audit`
          : `/api/projects/${projectId}/viva/practice`;
      const res = await fetch(endpoint);
      const data = await res.json();
      if (!res.ok) {
        setError((data as { error?: string }).error ?? "Failed to load viva questions.");
        return;
      }
      if (viewerRole === "teacher") {
        setTeacherViva(data as TeacherVivaResponse);
      } else {
        setStudentViva(data as StudentVivaResponse);
      }
    } catch {
      setError("Network error while generating viva questions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchViva();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, viewerRole]);

  const titleById = new Map(contributions.map((c) => [c.id, c.title]));

  if (viewerRole === "student") {
    return (
      <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d6d9e0] dark:border-[#262b34] pb-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
              <h3 className="text-sm font-semibold">
                My Personalized Viva Practice Questions
              </h3>
              {studentViva && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#d6d9e0] dark:border-[#262b34]">
                  {studentViva.provider}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Generated strictly from your own domains and claimed contributions to
              help you prepare. Teacher audit prompts and teammate prompts are never
              visible here.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchViva()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#d6d9e0] dark:border-[#262b34] hover:border-[#0f766e] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Practice</span>
          </button>
        </div>

        {loading && !studentViva ? (
          <p className="text-xs text-slate-500 py-6">
            Generating your domain-specific practice questions...
          </p>
        ) : error ? (
          <p className="text-xs text-rose-600">{error}</p>
        ) : studentViva ? (
          <div className="space-y-3">
            {studentViva.questions.map((q, idx) => (
              <div
                key={q.id}
                className="border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] p-4 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-[#0f766e] dark:text-teal-400">
                    Q{idx + 1} · {q.domain} · {q.focusTopic}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500">
                    <Lock className="w-3 h-3" /> Private Self-Prep
                  </span>
                </div>
                <p className="text-sm font-medium leading-snug">{q.question}</p>
                <p className="text-slate-600 dark:text-slate-400">
                  <span className="font-semibold">Prep tip:</span> {q.prepTip}
                </p>
                {q.linkedContributionIds.length > 0 && (
                  <p className="text-[11px] font-mono text-slate-500">
                    Grounded in:{" "}
                    {q.linkedContributionIds
                      .map((id) => titleById.get(id) ?? id)
                      .join(" · ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  // TEACHER VIEW: Private Teacher Viva & Audit Panel
  return (
    <div className="border-2 border-[#0f766e]/50 bg-white dark:bg-[#12151a] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d6d9e0] dark:border-[#262b34] pb-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#0f766e] dark:text-teal-400" />
            <h3 className="text-sm font-semibold">
              Private Teacher Viva & Audit Panel
            </h3>
            {teacherViva && (
              <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#0f766e] text-white">
                TEACHER ONLY · {teacherViva.provider}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Targeted probing questions grounded in each student&apos;s evidence
            trail, peer flags, and Red Zone anomalies (strictly hidden from student
            routes).
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchViva()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#d6d9e0] dark:border-[#262b34] hover:border-[#0f766e] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Regenerate Audit Probes</span>
        </button>
      </div>

      {loading && !teacherViva ? (
        <p className="text-xs text-slate-500 py-6">
          Analyzing evidence trails & Red Zone signals for viva audit...
        </p>
      ) : error ? (
        <p className="text-xs text-rose-600">{error}</p>
      ) : teacherViva ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teacherViva.studentAssessments.map((sa) => (
            <div
              key={sa.memberId}
              className="border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] p-4 space-y-3"
            >
              <div className="border-b border-[#d6d9e0] dark:border-[#262b34] pb-2">
                <h4 className="font-semibold text-sm">{sa.memberName}</h4>
                <p className="text-[11px] font-mono text-slate-600 dark:text-slate-400 mt-0.5">
                  {sa.riskSummary}
                </p>
              </div>

              <div className="space-y-2.5">
                {sa.questions.map((q) => (
                  <div
                    key={q.id}
                    className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase text-[#0f766e] dark:text-teal-400 font-semibold">
                        {q.auditFocus}
                      </span>
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 border ${
                          q.riskSignal === "red_zone" ||
                          q.riskSignal === "flagged_evidence"
                            ? "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            : "border-[#d6d9e0] dark:border-[#262b34] text-slate-500"
                        }`}
                      >
                        {q.riskSignal.replace("_", " ")}
                      </span>
                    </div>
                    <p className="font-medium leading-snug">{q.question}</p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      <span className="font-semibold">What to listen for:</span>{" "}
                      {q.expectedEvidenceHint}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
