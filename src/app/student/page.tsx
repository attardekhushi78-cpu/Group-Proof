import { redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import { StudentHubClient } from "@/components/StudentHubClient";

export const dynamic = "force-dynamic";

export default async function StudentHubPage() {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect("/");
  }
  if (user.role === "teacher") {
    redirect("/teacher");
  }

  const rawProjects = repository.listProjectsForStudent(user.id);
  const projects = rawProjects.map((proj) => {
    const members = repository.listProjectMembers(proj.id);
    const contributions = repository.listContributions(proj.id);
    const analytics = computeProjectAnalytics(proj, members, contributions);
    return {
      ...proj,
      redZoneCount: analytics.redZones.length,
      redZones: analytics.redZones,
    };
  });

  return <StudentHubClient user={user} initialProjects={projects} />;
}
