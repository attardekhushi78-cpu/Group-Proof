import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";
import { classifyContribution } from "@/lib/ai/gemini";
import { EVIDENCE_TYPE_META, type EvidenceType } from "@/types/domain";

export async function POST(
  req: NextRequest,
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

  if (!repository.isStudentMember(id, auth.user.id)) {
    return NextResponse.json(
      { error: "Only project student members can log contributions." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    title?: string;
    description?: string;
    domain?: string;
    evidenceType?: EvidenceType;
    evidenceUrl?: string;
    coContributorIds?: string[];
    runAiClassification?: boolean;
  } | null;

  const title = body?.title?.trim() ?? "";
  const description = body?.description?.trim() ?? "";
  const domain = body?.domain?.trim() || project.domains[0] || "Coding";
  const evidenceType = body?.evidenceType ?? "github_pr";

  if (!title || title.length < 3) {
    return NextResponse.json(
      { error: "Contribution title must be at least 3 characters." },
      { status: 400 }
    );
  }
  if (!description || description.length < 5) {
    return NextResponse.json(
      { error: "Please provide a brief description of your work or findings." },
      { status: 400 }
    );
  }
  if (!(evidenceType in EVIDENCE_TYPE_META)) {
    return NextResponse.json({ error: "Invalid evidence type." }, { status: 400 });
  }

  let aiClassification = null;
  if (body?.runAiClassification !== false) {
    aiClassification = await classifyContribution({
      title,
      description,
      availableDomains: project.domains,
      evidenceUrl: body?.evidenceUrl,
    });
  }

  const members = repository.listProjectMembers(id);
  const validMemberIds = new Set(members.map((m) => m.userId));
  const coContributorIds = Array.isArray(body?.coContributorIds)
    ? body.coContributorIds.filter((uid) => validMemberIds.has(uid) && uid !== auth.user.id)
    : [];

  const contribution = repository.createContribution({
    projectId: id,
    authorId: auth.user.id,
    title,
    description,
    domain,
    evidenceType,
    evidenceUrl: body?.evidenceUrl?.trim() || null,
    coContributorIds,
    aiClassification,
  });

  return NextResponse.json({ contribution }, { status: 201 });
}
