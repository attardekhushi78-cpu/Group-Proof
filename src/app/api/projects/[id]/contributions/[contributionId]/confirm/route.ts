import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { repository } from "@/lib/db/repository";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string; contributionId: string }> }
) {
  const auth = await requireSessionUser("student");
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const { id, contributionId } = await context.params;
  if (!repository.isStudentMember(id, auth.user.id)) {
    return NextResponse.json(
      { error: "Only teammates in this project can confirm or flag entries." },
      { status: 403 }
    );
  }

  const contribution = repository.getContributionById(contributionId);
  if (!contribution || contribution.projectId !== id) {
    return NextResponse.json({ error: "Contribution not found." }, { status: 404 });
  }

  if (contribution.authorId === auth.user.id) {
    return NextResponse.json(
      { error: "You cannot confirm or flag your own contribution." },
      { status: 400 }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    status?: "confirm" | "flag" | "clear";
    note?: string;
  } | null;

  const status = body?.status;
  if (status === "clear") {
    const confirmations = repository.removePeerConfirmation(
      contributionId,
      auth.user.id
    );
    return NextResponse.json({ confirmations });
  }

  if (status !== "confirm" && status !== "flag") {
    return NextResponse.json(
      { error: "Status must be 'confirm', 'flag', or 'clear'." },
      { status: 400 }
    );
  }

  const confirmations = repository.upsertPeerConfirmation({
    contributionId,
    userId: auth.user.id,
    status,
    note: body?.note,
  });

  return NextResponse.json({ confirmations });
}
