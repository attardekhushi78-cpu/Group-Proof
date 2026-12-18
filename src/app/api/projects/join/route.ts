import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const body = (await req.json().catch(() => null)) as {
    code?: string;
    domains?: string[];
  } | null;

  const code = body?.code?.trim().toUpperCase() ?? "";
  if (!code) {
    return NextResponse.json({ error: "Invite or share code is required." }, { status: 400 });
  }

  if (auth.user.role === "student") {
    if (code.startsWith("TCH-")) {
      return NextResponse.json(
        {
          error:
            "That is a Teacher Share Code (TCH-...). Students must join with a Student Invite Code (GP-...).",
        },
        { status: 400 }
      );
    }

    const project = repository.getProjectByStudentInviteCode(code);
    if (!project) {
      return NextResponse.json(
        { error: `No project found with student invite code "${code}".` },
        { status: 404 }
      );
    }

    const selectedDomains =
      Array.isArray(body?.domains) && body.domains.length > 0
        ? body.domains.filter((d) => project.domains.includes(d))
        : project.domains.slice(0, 2);

    const member = repository.joinProjectAsStudent(
      project.id,
      auth.user.id,
      selectedDomains
    );

    return NextResponse.json({ project, member });
  }

  // Teacher joining via TCH-... share code (never added to student project_members)
  if (code.startsWith("GP-")) {
    return NextResponse.json(
      {
        error:
          "That is a Student Invite Code (GP-...). Teachers must add projects using a Teacher Share Code (TCH-...).",
      },
      { status: 400 }
    );
  }

  const project = repository.getProjectByTeacherShareCode(code);
  if (!project) {
    return NextResponse.json(
      { error: `No project found with teacher share code "${code}".` },
      { status: 404 }
    );
  }

  repository.linkProjectToTeacher(project.id, auth.user.id);
  return NextResponse.json({ project });
}
