import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser();
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const { id } = await context.params;
  const project = repository.getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const hasAccess =
    auth.user.role === "student"
      ? repository.isStudentMember(id, auth.user.id)
      : repository.isTeacherLinked(id, auth.user.id);

  if (!hasAccess) {
    return NextResponse.json(
      { error: "You do not have access to this project." },
      { status: 403 }
    );
  }

  const members = repository.listProjectMembers(id);
  const contributions = repository.listContributions(id);
  const analytics = computeProjectAnalytics(project, members, contributions);

  return NextResponse.json({
    project,
    members,
    contributions,
    analytics,
    viewerRole: auth.user.role,
  });
}
