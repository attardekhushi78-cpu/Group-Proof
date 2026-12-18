import { NextRequest, NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { classifyContribution } from "@/lib/ai/gemini";

export async function POST(req: NextRequest) {
  const auth = await requireSessionUser();
  if (auth.error) {
    return NextResponse.json({ error: auth.error.message }, { status: auth.error.status });
  }

  const body = (await req.json().catch(() => null)) as {
    title?: string;
    description?: string;
    availableDomains?: string[];
    evidenceUrl?: string;
  } | null;

  const title = body?.title?.trim() ?? "";
  const description = body?.description?.trim() ?? "";
  if (!title && !description) {
    return NextResponse.json(
      { error: "Provide a title or description to classify." },
      { status: 400 }
    );
  }

  const result = await classifyContribution({
    title,
    description,
    availableDomains:
      Array.isArray(body?.availableDomains) && body.availableDomains.length > 0
        ? body.availableDomains
        : ["Coding", "Research", "Documentation", "Testing"],
    evidenceUrl: body?.evidenceUrl,
  });

  return NextResponse.json({ classification: result });
}
