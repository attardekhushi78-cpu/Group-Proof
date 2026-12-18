import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";
import { generateTeacherAuditViva } from "@/lib/ai/gemini";

/**
 * STRICTLY TEACHER-ONLY VIVA & AUDIT ENDPOINT
 * Enforces role === 'teacher' AND teacher project linkage via TCH-... code.
 * Students are always rejected with 403 Forbidden.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser("teacher");
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const { id } = await context.params;
  const project = repository.getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  if (!repository.isTeacherLinked(id, auth.user.id)) {
    return NextResponse.json(
      { error: "Teacher share code access required for this project." },
      { status: 403 }
    );
  }

  const members = repository.listProjectMembers(id);
  const contributions = repository.listContributions(id);
  const analytics = computeProjectAnalytics(project, members, contributions);

  const auditViva = await generateTeacherAuditViva({
    project,
    members,
    contributions,
    analytics,
  });

  return NextResponse.json(auditViva);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return GET(req, context);
}
