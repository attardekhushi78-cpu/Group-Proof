import { notFound, redirect } from "next/navigation";
import { getCurrentSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import { ProjectWorkspaceClient } from "@/components/ProjectWorkspaceClient";

export const dynamic = "force-dynamic";

export default async function ProjectWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentSessionUser();
  if (!user) {
    redirect("/");
  }

  const { id } = await params;
  const project = repository.getProjectById(id);
  if (!project) {
    notFound();
  }

  const hasAccess =
    user.role === "student"
      ? repository.isStudentMember(id, user.id)
      : repository.isTeacherLinked(id, user.id);

  if (!hasAccess) {
    redirect(user.role === "teacher" ? "/teacher" : "/student");
  }

  const members = repository.listProjectMembers(id);
  const contributions = repository.listContributions(id);
  const analytics = computeProjectAnalytics(project, members, contributions);

  return (
    <ProjectWorkspaceClient
      user={user}
      project={project}
      initialMembers={members}
      initialContributions={contributions}
      initialAnalytics={analytics}
    />
  );
}
