"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type {
  Contribution,
  DomainScore,
  MemberAnalytics,
} from "@/types/domain";
import { EVIDENCE_TYPE_META } from "@/types/domain";

interface DomainBreakdownChartProps {
  domains: string[];
  members: MemberAnalytics[];
  contributions: Contribution[];
}

const MEMBER_COLORS = [
  "#0f766e", // teal
  "#d97706", // amber
  "#2563eb", // blue
  "#dc2626", // rose
  "#7c3aed", // violet
  "#059669", // emerald
];

export function DomainBreakdownChart({
  domains,
  members,
  contributions,
}: DomainBreakdownChartProps) {
  const [selectedMemberId, setSelectedMemberId] = useState<string>("all");
  const [provenanceSelection, setProvenanceSelection] = useState<{
    memberName: string;
    domain: string;
    contributionIds: string[];
  } | null>(null);

  const maxWeighted = Math.max(
    2,
    ...members.flatMap((m) => m.domainScores.map((ds) => ds.weightedScore))
  );

  // SVG Radar coordinates for >= 3 domains
  const radarSize = 260;
  const center = radarSize / 2;
  const radius = 84;
  const axisDomains = domains.slice(0, 8);
  const angleStep =
    axisDomains.length > 0 ? (Math.PI * 2) / axisDomains.length : 0;

  const getPoint = (axisIdx: number, ratio: number) => {
    const angle = -Math.PI / 2 + axisIdx * angleStep;
    return {
      x: center + Math.cos(angle) * radius * ratio,
      y: center + Math.sin(angle) * radius * ratio,
    };
  };

  const visibleMembers =
    selectedMemberId === "all"
      ? members
      : members.filter((m) => m.userId === selectedMemberId);

  const provenanceItems = provenanceSelection
    ? contributions.filter((c) =>
        provenanceSelection.contributionIds.includes(c.id)
      )
    : [];

  return (
    <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#d6d9e0] dark:border-[#262b34] pb-3">
        <div>
          <h3 className="text-sm font-semibold">
            Multi-Domain Contribution Breakdown
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any domain bar to inspect the exact linked evidence entries
            (authored + co-contributor credit).
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Focus:</span>
          <select
            value={selectedMemberId}
            onChange={(e) => setSelectedMemberId(e.target.value)}
            className="px-2.5 py-1 border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] text-xs focus:outline-none"
          >
            <option value="all">All Members ({members.length})</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>
                {m.userName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: SVG Radar Chart */}
        {axisDomains.length >= 3 && (
          <div className="lg:col-span-5 flex flex-col items-center border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] p-4">
            <svg
              viewBox={`0 0 ${radarSize} ${radarSize}`}
              className="w-full max-w-[260px] h-auto"
              role="img"
              aria-label="Multi-domain contribution radar chart"
            >
              {/* Concentric rings */}
              {[0.33, 0.66, 1].map((ring) => {
                const pts = axisDomains
                  .map((_, i) => {
                    const p = getPoint(i, ring);
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(" ");
                return (
                  <polygon
                    key={ring}
                    points={pts}
                    fill="none"
                    stroke="currentColor"
                    className="text-slate-300 dark:text-slate-700"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Axis spokes & labels */}
              {axisDomains.map((domain, i) => {
                const outer = getPoint(i, 1);
                const labelPt = getPoint(i, 1.24);
                return (
                  <g key={domain}>
                    <line
                      x1={center}
                      y1={center}
                      x2={outer.x}
                      y2={outer.y}
                      stroke="currentColor"
                      className="text-slate-300 dark:text-slate-700"
                      strokeWidth="1"
                    />
                    <text
                      x={labelPt.x}
                      y={labelPt.y}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-slate-600 dark:fill-slate-300 text-[9px] font-mono"
                    >
                      {domain.length > 11 ? `${domain.slice(0, 10)}…` : domain}
                    </text>
                  </g>
                );
              })}

              {/* Member polygons */}
              {visibleMembers.map((member) => {
                const originalIdx = members.findIndex(
                  (m) => m.userId === member.userId
                );
                const color = MEMBER_COLORS[originalIdx % MEMBER_COLORS.length];
                const pts = axisDomains
                  .map((domain, i) => {
                    const score =
                      member.domainScores.find((ds) => ds.domain === domain)
                        ?.weightedScore ?? 0;
                    const ratio = Math.min(1, score / maxWeighted);
                    const p = getPoint(i, Math.max(0.06, ratio));
                    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                  })
                  .join(" ");

                return (
                  <polygon
                    key={member.userId}
                    points={pts}
                    fill={color}
                    fillOpacity={visibleMembers.length === 1 ? 0.25 : 0.12}
                    stroke={color}
                    strokeWidth="2"
                  />
                );
              })}
            </svg>

            <div className="flex flex-wrap justify-center gap-3 mt-2 text-[11px]">
              {visibleMembers.map((member) => {
                const originalIdx = members.findIndex(
                  (m) => m.userId === member.userId
                );
                const color = MEMBER_COLORS[originalIdx % MEMBER_COLORS.length];
                return (
                  <span
                    key={member.userId}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span
                      className="w-2.5 h-2.5 inline-block"
                      style={{ backgroundColor: color }}
                    />
                    <span>{member.userName.split(" ")[0]}</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Right: Click-to-Verify Per-Member Domain Matrix Bars */}
        <div
          className={`${
            axisDomains.length >= 3 ? "lg:col-span-7" : "lg:col-span-12"
          } space-y-4`}
        >
          {visibleMembers.map((member) => {
            const originalIdx = members.findIndex(
              (m) => m.userId === member.userId
            );
            const color = MEMBER_COLORS[originalIdx % MEMBER_COLORS.length];

            return (
              <div
                key={member.userId}
                className="border border-[#d6d9e0] dark:border-[#262b34] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 inline-block"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-semibold text-sm">
                        {member.userName}
                      </span>
                      <span className="font-mono text-[11px] px-1.5 py-0.5 bg-[#f7f7f5] dark:bg-[#0b0d10] border border-[#d6d9e0] dark:border-[#262b34]">
                        {member.sharePercentage}% share
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Domains: {member.assignedDomains.join(", ") || "Unassigned"} ·{" "}
                      {member.authoredCount} authored · {member.coContributedCount}{" "}
                      co-contributed · {member.invisibleWorkCount} invisible work
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {member.domainScores.map((ds: DomainScore) => {
                    const widthPct = Math.min(
                      100,
                      Math.round((ds.weightedScore / maxWeighted) * 100)
                    );
                    const isSelected =
                      provenanceSelection?.memberName === member.userName &&
                      provenanceSelection?.domain === ds.domain;

                    return (
                      <button
                        key={ds.domain}
                        type="button"
                        disabled={ds.contributionIds.length === 0}
                        onClick={() =>
                          setProvenanceSelection({
                            memberName: member.userName,
                            domain: ds.domain,
                            contributionIds: ds.contributionIds,
                          })
                        }
                        className={`text-left p-2 border transition-colors ${
                          ds.contributionIds.length > 0
                            ? "cursor-pointer hover:border-[#0f766e]"
                            : "opacity-55 cursor-default"
                        } ${
                          isSelected
                            ? "border-[#0f766e] bg-[#0f766e]/5"
                            : "border-[#d6d9e0] dark:border-[#262b34]"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-medium truncate">{ds.domain}</span>
                          <span className="font-mono text-slate-600 dark:text-slate-300">
                            {ds.authoredCount}
                            {ds.coContributedCount > 0
                              ? `+${ds.coContributedCount}co`
                              : ""}
                          </span>
                        </div>
                        <div className="h-1.5 bg-[#efeff2] dark:bg-[#1e232c] overflow-hidden">
                          <div
                            className="h-full transition-all"
                            style={{
                              width: `${ds.weightedScore > 0 ? Math.max(8, widthPct) : 0}%`,
                              backgroundColor: color,
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Click-to-Verify Provenance Inspector */}
      {provenanceSelection && (
        <div className="border-2 border-[#0f766e] bg-[#f7f7f5] dark:bg-[#0b0d10] p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
                Click-to-Verify Provenance
              </p>
              <h4 className="text-sm font-semibold">
                {provenanceSelection.memberName} — {provenanceSelection.domain} (
                {provenanceItems.length} linked{" "}
                {provenanceItems.length === 1 ? "entry" : "entries"})
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setProvenanceSelection(null)}
              className="p-1 border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] cursor-pointer"
              aria-label="Close provenance panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="divide-y divide-[#d6d9e0] dark:divide-[#262b34] border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a]">
            {provenanceItems.map((item) => {
              const meta = EVIDENCE_TYPE_META[item.evidenceType];
              const confirms = item.confirmations.filter(
                (r) => r.status === "confirm"
              ).length;
              const flags = item.confirmations.filter(
                (r) => r.status === "flag"
              ).length;
              const isCoContrib = item.authorName !== provenanceSelection.memberName;

              return (
                <div key={item.id} className="p-3 text-xs space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{item.title}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#d6d9e0] dark:border-[#262b34]">
                        {meta?.shortLabel ?? item.evidenceType}
                      </span>
                      {item.isInvisibleWork && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          <Sparkles className="w-2.5 h-2.5" /> Invisible Work
                        </span>
                      )}
                      {isCoContrib && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/30">
                          <Users className="w-2.5 h-2.5" /> Shared Credit (Author:{" "}
                          {item.authorName})
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-slate-500">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" /> {confirms} confirmed
                      </span>
                      {flags > 0 && (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                          <Flag className="w-3 h-3" /> {flags} flagged
                        </span>
                      )}
                    </div>
                    {item.evidenceUrl && (
                      <a
                        href={item.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#0f766e] dark:text-teal-400 hover:underline font-mono text-[11px]"
                      >
                        <span>Verify Artifact Link</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
