"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { RedZoneAlert } from "@/types/domain";

interface RedZoneBannerProps {
  alerts: RedZoneAlert[];
}

export function RedZoneBanner({ alerts }: RedZoneBannerProps) {
  if (alerts.length === 0) {
    return (
      <div className="border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 flex items-center gap-2.5 text-xs text-emerald-800 dark:text-emerald-200">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>
          <span className="font-semibold">Project Health Normal:</span> No
          overload (&gt;60%), 2-week inactivity, or member drop-off Red Zones
          detected.
        </span>
      </div>
    );
  }

  return (
    <div className="border border-rose-500/40 bg-rose-500/10 p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300">
          <AlertTriangle className="w-4 h-4" />
          <span>Red Zone Health Warning ({alerts.length} Active)</span>
        </div>
        <span className="text-[11px] font-mono px-2 py-0.5 bg-rose-600 text-white">
          ACTION / VIVA REVIEW
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="border border-rose-500/30 bg-white/80 dark:bg-[#12151a]/90 p-3 text-xs space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-rose-700 dark:text-rose-300">
                {alert.title}
              </span>
              {alert.metricValue && (
                <span className="font-mono text-[11px] px-1.5 py-0.5 border border-rose-500/30 text-rose-700 dark:text-rose-300">
                  {alert.metricValue}
                </span>
              )}
            </div>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              {alert.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
