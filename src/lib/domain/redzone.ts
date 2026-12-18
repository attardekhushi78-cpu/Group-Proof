import type {
  Contribution,
  Project,
  ProjectMember,
  RedZoneAlert,
} from "@/types/domain";

const DAY_MS = 24 * 60 * 60 * 1000;
const TWO_WEEKS_MS = 14 * DAY_MS;

export interface RedZoneInput {
  project: Project;
  members: ProjectMember[];
  contributions: Contribution[];
  now?: Date;
}

/**
 * Evaluates project health across three deterministic Red Zone rules:
 * 1. Overload Warning: One member authored > 60% of total logged work (with >= 2 members and >= 3 logs).
 * 2. Inactivity Warning: Zero project activity for 2 consecutive weeks (14+ days).
 * 3. Drop-off Warning: A previously active member (>= 2 prior logs) has 0 logs in the last 14 days.
 */
export function evaluateRedZones({
  project,
  members,
  contributions,
  now = new Date(),
}: RedZoneInput): RedZoneAlert[] {
  const alerts: RedZoneAlert[] = [];
  const nowMs = now.getTime();
  const total = contributions.length;

  // 1. Overload Warning (> 60% authored by one member)
  if (members.length >= 2 && total >= 3) {
    const countsByAuthor = new Map<string, number>();
    for (const c of contributions) {
      countsByAuthor.set(c.authorId, (countsByAuthor.get(c.authorId) ?? 0) + 1);
    }

    for (const member of members) {
      const count = countsByAuthor.get(member.userId) ?? 0;
      const ratio = count / total;
      if (ratio > 0.6) {
        const pct = Math.round(ratio * 100);
        alerts.push({
          id: `rz_overload_${member.userId}`,
          type: "overload",
          severity: "high",
          title: `Overload Warning: ${member.userName} (${pct}%)`,
          description: `${member.userName} authored ${count} of ${total} logged contributions (${pct}%), exceeding the 60% single-contributor threshold.`,
          affectedMemberId: member.userId,
          affectedMemberName: member.userName,
          metricValue: `${pct}% share`,
        });
      }
    }
  }

  // 2. Inactivity Warning (zero project activity for 2 consecutive weeks)
  const latestActivityMs =
    contributions.length > 0
      ? Math.max(...contributions.map((c) => new Date(c.createdAt).getTime()))
      : new Date(project.createdAt).getTime();

  const inactiveDurationMs = nowMs - latestActivityMs;
  if (inactiveDurationMs >= TWO_WEEKS_MS) {
    const daysInactive = Math.floor(inactiveDurationMs / DAY_MS);
    alerts.push({
      id: "rz_inactivity_project",
      type: "inactivity",
      severity: "high",
      title: `Inactivity Warning: ${daysInactive} days without logs`,
      description:
        contributions.length > 0
          ? `Zero contributions have been logged across the entire project for ${daysInactive} consecutive days (2+ weeks).`
          : `Project was created ${daysInactive} days ago with zero contributions logged so far.`,
      metricValue: `${daysInactive}d silent`,
    });
  }

  // 3. Drop-off Warning (previously active member stopped contributing in the last 14 days)
  const twoWeeksAgoMs = nowMs - TWO_WEEKS_MS;
  for (const member of members) {
    const memberContributions = contributions.filter(
      (c) => c.authorId === member.userId
    );
    if (memberContributions.length < 2) continue;

    const priorCount = memberContributions.filter(
      (c) => new Date(c.createdAt).getTime() < twoWeeksAgoMs
    ).length;
    const recentCount = memberContributions.filter(
      (c) => new Date(c.createdAt).getTime() >= twoWeeksAgoMs
    ).length;

    if (priorCount >= 2 && recentCount === 0) {
      alerts.push({
        id: `rz_dropoff_${member.userId}`,
        type: "dropoff",
        severity: "medium",
        title: `Drop-off Warning: ${member.userName}`,
        description: `${member.userName} logged ${priorCount} contributions earlier in the project but recorded 0 entries in the past 14 days.`,
        affectedMemberId: member.userId,
        affectedMemberName: member.userName,
        metricValue: `${priorCount} prior → 0 recent`,
      });
    }
  }

  return alerts;
}
