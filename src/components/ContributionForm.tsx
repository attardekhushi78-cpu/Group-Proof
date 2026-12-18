"use client";

import { useState } from "react";
import { PlusCircle, Sparkles, Users } from "lucide-react";
import {
  EVIDENCE_TYPE_META,
  type Contribution,
  type EvidenceType,
  type ProjectMember,
} from "@/types/domain";

interface ContributionFormProps {
  projectId: string;
  currentUserId: string;
  domains: string[];
  members: ProjectMember[];
  onCreated: (contribution: Contribution) => void;
}

const DELIVERABLE_TYPES: EvidenceType[] = [
  "github_pr",
  "document_slide",
  "bug_report",
  "video_demo",
];

const INVISIBLE_TYPES: EvidenceType[] = [
  "offline_research",
  "unsuccessful_experiment",
  "debugging_session",
  "mentoring_unblocking",
  "shared_problem_solving",
];

export function ContributionForm({
  projectId,
  currentUserId,
  domains,
  members,
  onCreated,
}: ContributionFormProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [domain, setDomain] = useState(domains[0] ?? "Coding");
  const [evidenceType, setEvidenceType] = useState<EvidenceType>("github_pr");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [coContributors, setCoContributors] = useState<string[]>([]);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teammates = members.filter((m) => m.userId !== currentUserId);

  const toggleCoContributor = (uid: string) => {
    setCoContributors((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleAiClassify = async () => {
    if (!title.trim() && !description.trim()) {
      setError("Enter a title or description before running AI classification.");
      return;
    }
    setClassifying(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          availableDomains: domains,
          evidenceUrl,
        }),
      });
      const data = (await res.json()) as {
        classification?: {
          suggestedDomain: string;
          suggestedEvidenceType: EvidenceType;
          rationale: string;
          provider: string;
        };
        error?: string;
      };
      if (res.ok && data.classification) {
        setDomain(data.classification.suggestedDomain);
        setEvidenceType(data.classification.suggestedEvidenceType);
        setAiNote(
          `[${data.classification.provider}] ${data.classification.rationale}`
        );
      } else {
        setError(data.error ?? "AI classification failed.");
      }
    } catch {
      setError("Unable to reach AI classification endpoint.");
    } finally {
      setClassifying(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/contributions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          domain,
          evidenceType,
          evidenceUrl,
          coContributorIds: coContributors,
          runAiClassification: true,
        }),
      });
      const data = (await res.json()) as {
        contribution?: Contribution;
        error?: string;
      };
      if (!res.ok || !data.contribution) {
        setError(data.error ?? "Failed to log contribution.");
        return;
      }
      setTitle("");
      setDescription("");
      setEvidenceUrl("");
      setCoContributors([]);
      setAiNote(null);
      onCreated(data.contribution);
    } catch {
      setError("Network error while logging contribution.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedMeta = EVIDENCE_TYPE_META[evidenceType];

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d6d9e0] dark:border-[#262b34] pb-3">
        <div>
          <h3 className="text-sm font-semibold">Log Evidence or Invisible Work</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Record commits, docs, demos, failed experiments, debugging, or
            mentoring shout-outs in any project domain.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAiClassify}
          disabled={classifying}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#0f766e]/40 bg-[#0f766e]/5 text-[#0f766e] dark:text-teal-300 hover:bg-[#0f766e]/10 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{classifying ? "Classifying..." : "AI Auto-Classify"}</span>
        </button>
      </div>

      {aiNote && (
        <div className="p-2.5 text-xs border border-[#0f766e]/30 bg-[#0f766e]/5 text-[#0f766e] dark:text-teal-300">
          {aiNote}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium mb-1">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Debugging Session: Fixed sensor batch lock or PR #18"
            className="w-full px-3 py-2 text-sm border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Domain Tag</label>
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
          >
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Evidence Type</label>
          <select
            value={evidenceType}
            onChange={(e) => setEvidenceType(e.target.value as EvidenceType)}
            className="w-full px-3 py-2 text-sm border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
          >
            <optgroup label="Deliverable Evidence">
              {DELIVERABLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {EVIDENCE_TYPE_META[t].label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Invisible & Collaborative Work">
              {INVISIBLE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {EVIDENCE_TYPE_META[t].label}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400">
        {selectedMeta.isInvisibleWork ? (
          <span className="text-amber-700 dark:text-amber-300 font-medium">
            Invisible Work Category:{" "}
          </span>
        ) : null}
        {selectedMeta.description}
      </p>

      <div>
        <label className="block text-xs font-medium mb-1">
          Description & Concrete Outcome
        </label>
        <textarea
          required
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What did you build, test, investigate, or unblock? Mention specific files, findings, or metrics..."
          className="w-full px-3 py-2 text-sm border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
        />
      </div>

      <div>
        <label className="block text-xs font-medium mb-1">
          Optional GitHub PR / Document / Video URL
        </label>
        <input
          type="url"
          value={evidenceUrl}
          onChange={(e) => setEvidenceUrl(e.target.value)}
          placeholder="https://github.com/..."
          className="w-full px-3 py-2 text-sm font-mono border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] focus:outline-none focus:border-[#0f766e]"
        />
      </div>

      {teammates.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <label className="flex items-center gap-1.5 text-xs font-medium">
            <Users className="w-3.5 h-3.5 text-[#0f766e] dark:text-teal-400" />
            <span>
              Co-Contributor / Mentor Shout-Out (Share credit with teammates who
              helped unblock)
            </span>
          </label>
          <div className="flex flex-wrap gap-2">
            {teammates.map((tm) => {
              const checked = coContributors.includes(tm.userId);
              return (
                <button
                  key={tm.userId}
                  type="button"
                  onClick={() => toggleCoContributor(tm.userId)}
                  className={`px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                    checked
                      ? "bg-[#0f766e] text-white border-[#0f766e]"
                      : "border-[#d6d9e0] dark:border-[#262b34] hover:border-slate-400"
                  }`}
                >
                  {checked ? "✓ " : "+ "}
                  {tm.userName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="p-2.5 text-xs border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0f766e] text-white hover:bg-[#0d655e] disabled:opacity-50 cursor-pointer"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>{submitting ? "Logging..." : "Log Contribution"}</span>
        </button>
      </div>
    </form>
  );
}
