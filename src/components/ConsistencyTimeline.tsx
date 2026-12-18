"use client";

import type { MemberAnalytics, WeeklyActivityPoint } from "@/types/domain";

interface ConsistencyTimelineProps {
  projectTimeline: WeeklyActivityPoint[];
  members: MemberAnalytics[];
}

function cadenceBadgeStyle(cadence: MemberAnalytics["cadenceLabel"]): string {
  switch (cadence) {
    case "Steady Cadence":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    case "Last-Minute Spike":
      return "bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30";
    case "Early Drop-off":
      return "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30";
    default:
      return "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30";
  }
}

export function ConsistencyTimeline({
  projectTimeline,
  members,
}: ConsistencyTimelineProps) {
  const maxWeekly = Math.max(
    1,
    ...projectTimeline.map((w) => w.count),
    ...members.flatMap((m) => m.weeklyTimeline.map((w) => w.count))
  );

  return (
    <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-white dark:bg-[#12151a] p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#d6d9e0] dark:border-[#262b34] pb-3">
        <div>
          <h3 className="text-sm font-semibold">
            Weekly Consistency Timeline (Steady Work vs. Cramming)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            5-week rolling cadence per team member showing sustained contributions
            vs. sudden drop-offs or last-minute spikes.
          </p>
        </div>
      </div>

      {/* Project-wide weekly bar strip */}
      <div className="border border-[#d6d9e0] dark:border-[#262b34] bg-[#f7f7f5] dark:bg-[#0b0d10] p-3.5">
        <p className="text-[11px] font-mono uppercase text-slate-500 mb-2">
          Team Weekly Volume
        </p>
        <div className="grid grid-cols-5 gap-2 items-end h-20">
          {projectTimeline.map((wk) => {
            const pct = Math.round((wk.count / maxWeekly) * 100);
            return (
              <div
                key={wk.weekKey}
                className="flex flex-col items-center justify-end h-full gap-1"
              >
                <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">
                  {wk.count}
                </span>
                <div className="w-full max-w-[44px] bg-[#efeff2] dark:bg-[#1e232c] h-11 flex items-end">
                  <div
                    className="w-full bg-[#0f766e] transition-all"
                    style={{ height: `${wk.count > 0 ? Math.max(14, pct) : 0}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-slate-500">
                  {wk.weekLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Member Matrix */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#d6d9e0] dark:border-[#262b34] text-left font-mono text-[11px] text-slate-500">
              <th className="py-2 pr-3">Member</th>
              {projectTimeline.map((wk) => (
                <th key={wk.weekKey} className="py-2 px-2 text-center">
                  {wk.weekLabel}
                </th>
              ))}
              <th className="py-2 pl-3 text-right">Cadence Pattern</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#d6d9e0] dark:divide-[#262b34]">
            {members.map((m) => (
              <tr key={m.userId}>
                <td className="py-2.5 pr-3 font-medium whitespace-nowrap">
                  {m.userName}
                </td>
                {m.weeklyTimeline.map((wk) => {
                  const intensity =
                    wk.count === 0
                      ? "bg-[#efeff2] dark:bg-[#1a1f27] text-slate-400"
                      : wk.count === 1
                      ? "bg-[#0f766e]/25 text-[#0f766e] dark:text-teal-200"
                      : wk.count === 2
                      ? "bg-[#0f766e]/55 text-white"
                      : "bg-[#0f766e] text-white font-semibold";
                  return (
                    <td key={wk.weekKey} className="py-2 px-2 text-center">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-6 font-mono text-[11px] ${intensity}`}
                        title={`${m.userName}: ${wk.count} logs (${wk.weekLabel})`}
                      >
                        {wk.count}
                      </span>
                    </td>
                  );
                })}
                <td className="py-2.5 pl-3 text-right whitespace-nowrap">
                  <span
                    className={`inline-block text-[10px] font-mono px-2 py-0.5 border ${cadenceBadgeStyle(
                      m.cadenceLabel
                    )}`}
                  >
                    {m.cadenceLabel}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
