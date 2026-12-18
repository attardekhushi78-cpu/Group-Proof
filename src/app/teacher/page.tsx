import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import {
  TeacherDashboardClient,
  type TeacherProjectSummary,
} from "@/components/TeacherDashboardClient";

export const dynamic = "force-dynamic";

export default async function TeacherDashboardPage() {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect("/");
  }
  if (user.role === "student") {
    redirect("/student");
  }

  const rawProjects = repository.listProjectsForTeacher(user.id);
  const projects: TeacherProjectSummary[] = rawProjects.map((proj) => {
    const members = repository.listProjectMembers(proj.id);
    const contributions = repository.listContributions(proj.id);
    const analytics = computeProjectAnalytics(proj, members, contributions);
    return {
      ...proj,
      invisibleWorkCount: analytics.totalInvisibleWork,
      flaggedCount: analytics.totalFlagged,
      redZones: analytics.redZones,
      memberSummary: analytics.members.map((m) => ({
        userId: m.userId,
        userName: m.userName,
        authoredCount: m.authoredCount,
        coContributedCount: m.coContributedCount,
        sharePercentage: m.sharePercentage,
      })),
    };
  });

  return <TeacherDashboardClient user={user} initialProjects={projects} />;
}
