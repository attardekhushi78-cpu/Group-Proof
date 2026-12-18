"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  Sparkles,
  Users,
} from "lucide-react";
import {
  EVIDENCE_TYPE_META,
  type Contribution,
  type PeerConfirmation,
  type UserRole,
} from "@/types/domain";

interface ActivityFeedProps {
  projectId: string;
  contributions: Contribution[];
  domains: string[];
  currentUserId: string;
  viewerRole: UserRole;
  onReviewUpdated: (
    contributionId: string,
    confirmations: PeerConfirmation[]
  ) => void;
}

export function ActivityFeed({
  projectId,
  contributions,
  domains,
  currentUserId,
  viewerRole,
  onReviewUpdated,
}: ActivityFeedProps) {
  const [filterMode, setFilterMode] = useState<
    "all" | "invisible" | "flagged"
  >("all");
  const [domainFilter, setDomainFilter] = useState<string>("all");
  const [flaggingId, setFlaggingId] = useState<string | null>(null);
  const [flagNote, setFlagNote] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = contributions.filter((c) => {
    if (filterMode === "invisible" && !c.isInvisibleWork) return false;
    if (
      filterMode === "flagged" &&
      !c.confirmations.some((r) => r.status === "flag")
    ) {
      return false;
    }
    if (domainFilter !== "all" && c.domain !== domainFilter) return false;
    return true;
  });

  const submitReview = async (
    contributionId: string,
    status: "confirm" | "flag" | "clear",
    note?: string
  ) => {
    setBusyId(contributionId);
    try {
      const res = await fetch(
        `/api/projects/${projectId}/contributions/${contributionId}/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, note }),
        }
      );
      const data = (await res.json()) as {
        confirmations?: PeerConfirmation[];
      };
      if (res.ok && data.confirmations) {
        onReviewUpdated(contributionId, data.confirmations);
        setFlaggingId(null);
        setFlagNote("");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d6d9e0] dark:border-[#262b34] pb-3">
        <div>
          <h3 className="text-sm font-semibold">
            Live Project Evidence Feed ({filtered.length})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Timestamped activity across all domains with peer verification and
            co-contributor shout-outs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "invisible", "flagged"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterMode(mode)}
              className={`px-2.5 py-1 text-xs border cursor-pointer ${
                filterMode === mode
                  ? "bg-[#0f766e] text-white border-[#0f766e]"
                  : "border-[#d6d9e0] dark:border-[#262b34]"
              }`}
            >
              {mode === "all"
                ? "All Logs"
                : mode === "invisible"
                ? "Invisible Work"
                : "Flagged"}
            </button>
          ))}

          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-2 py-1 text-xs border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10]"
          >
            <option value="all">All Domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center">
          No contributions match the current filter.
        </p>
      ) : (
        <div className="divide-y divide-[#d6d9e0] dark:divide-[#262b34] border border-[#d6d9e0] dark:border-[#262b34]">
          {filtered.map((item) => {
            const meta = EVIDENCE_TYPE_META[item.evidenceType];
            const confirms = item.confirmations.filter(
              (r) => r.status === "confirm"
            );
            const flags = item.confirmations.filter((r) => r.status === "flag");
            const myReview = item.confirmations.find(
              (r) => r.userId === currentUserId
            );
            const canPeerReview =
              viewerRole === "student" && item.authorId !== currentUserId;

            return (
              <div key={item.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">{item.title}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#0f766e]/10 text-[#0f766e] dark:text-teal-300 border border-[#0f766e]/30">
                        {item.domain}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#d6d9e0] dark:border-[#262b34]">
                        {meta?.label ?? item.evidenceType}
                      </span>
                      {item.isInvisibleWork && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                          <Sparkles className="w-2.5 h-2.5" /> Invisible Work
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono">
                      Logged by <span className="font-semibold text-slate-700 dark:text-slate-300">{item.authorName}</span> ·{" "}
                      {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {item.evidenceUrl && (
                    <a
                      href={item.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#d6d9e0] dark:border-[#262b34] hover:border-[#0f766e] text-[#0f766e] dark:text-teal-400 font-mono text-[11px] shrink-0"
                    >
                      <span>Evidence Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>

                {item.coContributors.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Users className="w-3 h-3 text-[#0f766e]" /> Co-contributor
                      shout-out:
                    </span>
                    {item.coContributors.map((cc) => (
                      <span
                        key={cc.userId}
                        className="px-2 py-0.5 bg-teal-500/10 text-teal-800 dark:text-teal-200 border border-teal-500/30 font-medium"
                      >
                        @{cc.userName}
                      </span>
                    ))}
                  </div>
                )}

                {flags.length > 0 && (
                  <div className="p-2 border border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200 space-y-1">
                    {flags.map((f) => (
                      <p key={f.id} className="text-[11px]">
                        <span className="font-semibold">Flagged by {f.userName}:</span>{" "}
                        {f.note || "Needs clarification or artifact verification."}
                      </p>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {confirms.length} confirmed
                        {confirms.length > 0
                          ? ` (${confirms.map((c) => c.userName.split(" ")[0]).join(", ")})`
                          : ""}
                      </span>
                    </span>
                    {flags.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <Flag className="w-3.5 h-3.5" /> {flags.length} flagged
                      </span>
                    )}
                  </div>

                  {canPeerReview && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void submitReview(
                            item.id,
                            myReview?.status === "confirm" ? "clear" : "confirm"
                          )
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 border text-[11px] font-medium cursor-pointer transition-colors ${
                          myReview?.status === "confirm"
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "border-[#d6d9e0] dark:border-[#262b34] hover:border-emerald-600"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>
                          {myReview?.status === "confirm" ? "Confirmed" : "Confirm"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => {
                          if (myReview?.status === "flag") {
                            void submitReview(item.id, "clear");
                          } else {
                            setFlaggingId(
                              flaggingId === item.id ? null : item.id
                            );
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 border text-[11px] font-medium cursor-pointer transition-colors ${
                          myReview?.status === "flag"
                            ? "bg-rose-600 text-white border-rose-600"
                            : "border-[#d6d9e0] dark:border-[#262b34] hover:border-rose-600"
                        }`}
                      >
                        <Flag className="w-3 h-3" />
                        <span>{myReview?.status === "flag" ? "Flagged" : "Flag"}</span>
                      </button>
                    </div>
                  )}
                </div>

                {flaggingId === item.id && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      value={flagNote}
                      onChange={(e) => setFlagNote(e.target.value)}
                      placeholder="Optional note (e.g., Missing test output or broken PR link)"
                      className="flex-1 px-2.5 py-1.5 text-xs border border-rose-500/40 bg-[#f7f7f5] dark:bg-[#0b0d10]"
                    />
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void submitReview(item.id, "flag", flagNote)}
                      className="px-3 py-1.5 text-xs bg-rose-600 text-white font-medium cursor-pointer"
                    >
                      Submit Flag
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
