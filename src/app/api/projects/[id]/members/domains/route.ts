import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSessionUser("student");
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const { id } = await context.params;
  if (!repository.isStudentMember(id, auth.user.id)) {
    return NextResponse.json(
      { error: "Only project student members can update their domains." },
      { status: 403 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    domains?: string[];
  } | null;

  const domains = Array.isArray(body?.domains) ? body.domains : [];
  const updated = repository.updateMemberDomains(id, auth.user.id, domains);
  if (!updated) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  return NextResponse.json({ member: updated });
}
