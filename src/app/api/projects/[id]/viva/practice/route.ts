import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { generateStudentPracticeViva } from "@/lib/ai/gemini";

/**
 * STRICTLY STUDENT-ONLY PRACTICE VIVA ENDPOINT
 * Returns practice questions derived ONLY from the requesting student's own
 * claimed work and domains. Never exposes teacher audit prompts, Red Zone
 * warnings, or other teammates' private questions.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser("student");
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const { id } = await context.params;
  const project = repository.getProjectById(id);
  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const members = repository.listProjectMembers(id);
  const currentMember = members.find((m) => m.userId === auth.user.id);
  if (!currentMember) {
    return NextResponse.json(
      { error: "You are not a member of this project." },
      { status: 403 }
    );
  }

  const allContributions = repository.listContributions(id);
  // Strictly filter to ONLY this student's authored or co-contributed items
  const studentOwnContributions = allContributions.filter(
    (c) =>
      c.authorId === auth.user.id ||
      c.coContributors.some((cc) => cc.userId === auth.user.id)
  );

  const practiceViva = await generateStudentPracticeViva({
    project,
    student: currentMember,
    studentContributions: studentOwnContributions,
  });

  return NextResponse.json(practiceViva);
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return GET(req, context);
}
