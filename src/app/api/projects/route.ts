import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { computeProjectAnalytics } from "@/lib/domain/analytics";

export async function GET() {
  const auth = await requireSessionUser();
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const rawProjects =
    auth.user.role === "student"
      ? repository.listProjectsForStudent(auth.user.id)
      : repository.listProjectsForTeacher(auth.user.id);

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

  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser("student");
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const body = (await req.json().catch(() => null)) as {
    name?: string;
    description?: string;
    teamSize?: number;
    domains?: string[];
    creatorDomains?: string[];
  } | null;

  const name = body?.name?.trim() ?? "";
  const description = body?.description?.trim() ?? "";
  const domains = Array.isArray(body?.domains) ? body.domains : [];

  if (!name || name.length < 3) {
    return NextResponse.json(
      { error: "Project name must be at least 3 characters." },
      { status: 400 }
    );
  }
  if (!description || description.length < 10) {
    return NextResponse.json(
      { error: "Please provide a short project description (at least 10 characters)." },
      { status: 400 }
    );
  }
  if (domains.length === 0) {
    return NextResponse.json(
      { error: "Select at least one work domain for the project." },
      { status: 400 }
    );
  }

  const project = repository.createProject({
    name,
    description,
    teamSize: Number(body?.teamSize) || 4,
    domains,
    createdBy: auth.user.id,
    creatorDomains: Array.isArray(body?.creatorDomains) ? body.creatorDomains : undefined,
  });

  return NextResponse.json({ project }, { status: 201 });
}
