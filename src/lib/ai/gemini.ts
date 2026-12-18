import type {
  Contribution,
  EvidenceType,
  Project,
  ProjectAnalytics,
  ProjectMember,
  StudentPracticeQuestion,
  StudentVivaResponse,
  TeacherAuditQuestion,
  TeacherVivaResponse,
} from "@/types/domain";
import { EVIDENCE_TYPE_META } from "@/types/domain";

export interface ClassificationResult {
  suggestedDomain: string;
  suggestedEvidenceType: EvidenceType;
  confidence: number;
  rationale: string;
  provider: "gemini" | "deterministic";
}

function getGeminiConfig(): { apiKey: string | null; model: string } {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || null;
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  return { apiKey, model };
}

async function callGeminiJson<T>(prompt: string): Promise<T | null> {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey) return null;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          responseMimeType: "application/json",
        },
      }),
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return null;
    }

    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

export function deterministicClassifyContribution(input: {
  title: string;
  description: string;
  availableDomains: string[];
  evidenceUrl?: string | null;
}): ClassificationResult {
  const text = `${input.title} ${input.description} ${input.evidenceUrl ?? ""}`.toLowerCase();
  const domains = input.availableDomains.length > 0 ? input.availableDomains : ["Coding"];

  const pickDomain = (preferredKeywords: string[], fallbackIndex = 0): string => {
    for (const domain of domains) {
      const lower = domain.toLowerCase();
      if (preferredKeywords.some((kw) => lower.includes(kw))) {
        return domain;
      }
    }
    return domains[Math.min(fallbackIndex, domains.length - 1)];
  };

  let suggestedEvidenceType: EvidenceType = "offline_research";
  let suggestedDomain = domains[0];
  let rationale = "Matched general project contribution keywords.";

  if (
    /unsuccessful|failed|abandoned|dead end|didn'?t work|reverted|latency spike/.test(text)
  ) {
    suggestedEvidenceType = "unsuccessful_experiment";
    suggestedDomain = pickDomain(["research", "coding", "hardware"]);
    rationale =
      "Detected exploration or unsuccessful attempt — categorized as Invisible Work so dead-end learning is credited.";
  } else if (/mentor|unblock|walked through|helped|guided|onboarding/.test(text)) {
    suggestedEvidenceType = "mentoring_unblocking";
    suggestedDomain = pickDomain(["testing", "coding", "documentation"]);
    rationale =
      "Detected mentoring/unblocking activity — credited under Invisible Collaborative Work.";
  } else if (/pair|paired|shared problem|joint|together|brainstorm/.test(text)) {
    suggestedEvidenceType = "shared_problem_solving";
    suggestedDomain = pickDomain(["coding", "research", "testing"]);
    rationale =
      "Detected collaborative troubleshooting or joint design session.";
  } else if (/debug|sqlite_busy|stack trace|root cause|bugfix|race condition|fixed/.test(text)) {
    suggestedEvidenceType = "debugging_session";
    suggestedDomain = pickDomain(["testing", "coding"]);
    rationale =
      "Detected root-cause debugging and diagnostic investigation.";
  } else if (/youtu\.be|youtube|vimeo|loom|video|demo|recording|walkthrough/.test(text)) {
    suggestedEvidenceType = "video_demo";
    suggestedDomain = pickDomain(["video", "presentation", "testing"]);
    rationale = "Detected prototype demo or video walkthrough evidence.";
  } else if (/github\.com|gitlab|pull\/|commit|pr\b|api|endpoint|schema|react|typescript|code/.test(text)) {
    suggestedEvidenceType = "github_pr";
    suggestedDomain = pickDomain(["coding", "development", "software"]);
    rationale = "Detected code repository, PR, or software implementation signals.";
  } else if (/test|qa|regression|bug report|pytest|vitest|unit test|checklist/.test(text)) {
    suggestedEvidenceType = "bug_report";
    suggestedDomain = pickDomain(["testing", "qa"]);
    rationale = "Detected verification, QA, or test coverage signals.";
  } else if (/slide|deck|presentation|ppt|viva|pitch/.test(text)) {
    suggestedEvidenceType = "document_slide";
    suggestedDomain = pickDomain(["presentation", "documentation"]);
    rationale = "Detected presentation or slide artifact signals.";
  } else if (/srs|erd|documentation|docs|readme|spec|manual|report/.test(text)) {
    suggestedEvidenceType = "document_slide";
    suggestedDomain = pickDomain(["documentation", "writing", "research"]);
    rationale = "Detected technical documentation or specification artifact.";
  } else if (/paper|ieee|literature|survey|benchmark|research|whiteboard|experiment/.test(text)) {
    suggestedEvidenceType = "offline_research";
    suggestedDomain = pickDomain(["research", "hardware"]);
    rationale = "Detected research synthesis, benchmarking, or offline investigation.";
  }

  return {
    suggestedDomain,
    suggestedEvidenceType,
    confidence: 0.82,
    rationale,
    provider: "deterministic",
  };
}

export async function classifyContribution(input: {
  title: string;
  description: string;
  availableDomains: string[];
  evidenceUrl?: string | null;
}): Promise<ClassificationResult> {
  const validEvidenceTypes = Object.keys(EVIDENCE_TYPE_META) as EvidenceType[];
  const prompt = `You are a semantic classifier for college group project contributions.
Available project domains: ${JSON.stringify(input.availableDomains)}
Valid evidenceType values: ${JSON.stringify(validEvidenceTypes)}

Contribution:
Title: ${input.title}
Description: ${input.description}
URL: ${input.evidenceUrl || "none"}

Return strict JSON with keys:
- suggestedDomain (must be one of the available project domains)
- suggestedEvidenceType (must be one of validEvidenceTypes)
- confidence (number 0.0 to 1.0)
- rationale (1 concise sentence explaining why)`;

  const aiResult = await callGeminiJson<{
    suggestedDomain?: string;
    suggestedEvidenceType?: string;
    confidence?: number;
    rationale?: string;
  }>(prompt);

  if (
    aiResult &&
    aiResult.suggestedDomain &&
    input.availableDomains.includes(aiResult.suggestedDomain) &&
    aiResult.suggestedEvidenceType &&
    validEvidenceTypes.includes(aiResult.suggestedEvidenceType as EvidenceType)
  ) {
    return {
      suggestedDomain: aiResult.suggestedDomain,
      suggestedEvidenceType: aiResult.suggestedEvidenceType as EvidenceType,
      confidence: Math.min(1, Math.max(0.1, Number(aiResult.confidence) || 0.88)),
      rationale: aiResult.rationale?.trim() || "Classified semantically via Gemini.",
      provider: "gemini",
    };
  }

  return deterministicClassifyContribution(input);
}

/**
 * STRICTLY STUDENT-SCOPED VIVA PRACTICE GENERATOR
 * Only receives the requesting student's own claimed contributions & domains.
 * Never exposes Red Zone alerts, peer flags, or teacher audit prompts.
 */
export async function generateStudentPracticeViva(input: {
  project: Project;
  student: ProjectMember;
  studentContributions: Contribution[];
}): Promise<StudentVivaResponse> {
  const { project, student, studentContributions } = input;

  if (studentContributions.length > 0) {
    const summaryItems = studentContributions.slice(0, 8).map((c) => ({
      id: c.id,
      title: c.title,
      domain: c.domain,
      evidenceType: EVIDENCE_TYPE_META[c.evidenceType]?.label ?? c.evidenceType,
      description: c.description,
      role: c.authorId === student.userId ? "Primary Author" : "Co-Contributor / Mentor",
    }));

    const prompt = `You are a supportive academic viva coach helping a college student prepare for their project defense.
Project: ${project.name} (${project.description})
Student: ${student.userName}
Student Domains: ${JSON.stringify(student.domains)}
Student's Own Logged Contributions: ${JSON.stringify(summaryItems)}

Generate 4 realistic, constructive viva practice questions strictly grounded in THIS student's logged domains and contributions above. Do NOT invent unlogged work.
Return JSON: { "questions": [ { "question": string, "domain": string, "focusTopic": string, "linkedContributionIds": string[], "prepTip": string } ] }`;

    const aiRes = await callGeminiJson<{
      questions?: {
        question: string;
        domain: string;
        focusTopic: string;
        linkedContributionIds?: string[];
        prepTip: string;
      }[];
    }>(prompt);

    if (aiRes?.questions && aiRes.questions.length > 0) {
      return {
        mode: "student_practice",
        provider: "gemini",
        generatedAt: new Date().toISOString(),
        studentId: student.userId,
        studentName: student.userName,
        questions: aiRes.questions.slice(0, 5).map((q, idx) => ({
          id: `spq_${student.userId}_${idx + 1}`,
          question: q.question,
          domain: q.domain || student.domains[0] || project.domains[0],
          focusTopic: q.focusTopic || "Core Implementation & Decisions",
          linkedContributionIds: Array.isArray(q.linkedContributionIds)
            ? q.linkedContributionIds
            : [],
          prepTip:
            q.prepTip ||
            "Walk through your concrete design trade-offs and point to your logged artifact.",
        })),
      };
    }
  }

  // Deterministic fallback strictly scoped to student's own work
  const questions: StudentPracticeQuestion[] = [];
  const prioritized = [...studentContributions].slice(0, 4);

  prioritized.forEach((c, idx) => {
    const isAuthor = c.authorId === student.userId;
    if (c.evidenceType === "unsuccessful_experiment") {
      questions.push({
        id: `spq_${student.userId}_${idx + 1}`,
        domain: c.domain,
        focusTopic: "Experimental Trade-offs & Pivoting",
        linkedContributionIds: [c.id],
        question: `In "${c.title}", what specific bottleneck caused you to abandon that approach, and how did those findings shape your final design?`,
        prepTip:
          "Explain the hypothesis, the failure signal you measured, and why pivoting saved team time.",
      });
    } else if (
      c.evidenceType === "mentoring_unblocking" ||
      c.evidenceType === "shared_problem_solving" ||
      !isAuthor
    ) {
      questions.push({
        id: `spq_${student.userId}_${idx + 1}`,
        domain: c.domain,
        focusTopic: "Collaborative Problem-Solving",
        linkedContributionIds: [c.id],
        question: `For "${c.title}", what was the root blocker your team faced, and what exact diagnostic step did you contribute to unblock it?`,
        prepTip:
          "Describe the state before and after your intervention, plus how you verified the fix.",
      });
    } else if (c.evidenceType === "github_pr" || c.evidenceType === "debugging_session") {
      questions.push({
        id: `spq_${student.userId}_${idx + 1}`,
        domain: c.domain,
        focusTopic: "Technical Architecture & Edge Cases",
        linkedContributionIds: [c.id],
        question: `Walk through "${c.title}": what edge cases or failure modes did you handle, and what would break if load increased 10x?`,
        prepTip:
          "Reference your exact module boundaries, error handling paths, and validation checks.",
      });
    } else {
      questions.push({
        id: `spq_${student.userId}_${idx + 1}`,
        domain: c.domain,
        focusTopic: `${c.domain} Methodology`,
        linkedContributionIds: [c.id],
        question: `How did your work in "${c.title}" directly inform or validate the rest of the team's implementation?`,
        prepTip:
          "Connect your artifact or findings to concrete decisions made by teammates.",
      });
    }
  });

  if (questions.length === 0) {
    const domain = student.domains[0] ?? project.domains[0] ?? "Project";
    questions.push({
      id: `spq_${student.userId}_fallback`,
      domain,
      focusTopic: "Getting Started & Domain Ownership",
      linkedContributionIds: [],
      question: `You are assigned to ${student.domains.join(", ") || domain}. Which initial artifact or experiment will you log first, and how will you validate it?`,
      prepTip:
        "Log your research notes, commits, or debugging sessions early so your preparation questions adapt to your real work.",
    });
  }

  return {
    mode: "student_practice",
    provider: "deterministic",
    generatedAt: new Date().toISOString(),
    studentId: student.userId,
    studentName: student.userName,
    questions,
  };
}

/**
 * STRICTLY TEACHER-ONLY VIVA & AUDIT GENERATOR
 * Uses Red Zone alerts, peer flags, contribution share disparities, and
 * full cross-member evidence trails. NEVER callable by students.
 */
export async function generateTeacherAuditViva(input: {
  project: Project;
  members: ProjectMember[];
  contributions: Contribution[];
  analytics: ProjectAnalytics;
}): Promise<TeacherVivaResponse> {
  const { project, members, contributions, analytics } = input;

  const memberSnapshots = analytics.members.map((m) => {
    const authored = contributions.filter((c) => c.authorId === m.userId);
    const flagged = authored.filter((c) =>
      c.confirmations.some((r) => r.status === "flag")
    );
    const alerts = analytics.redZones.filter(
      (rz) => rz.affectedMemberId === m.userId || rz.type === "inactivity"
    );
    return {
      memberId: m.userId,
      memberName: m.userName,
      sharePercentage: m.sharePercentage,
      authoredCount: m.authoredCount,
      coContributedCount: m.coContributedCount,
      invisibleWorkCount: m.invisibleWorkCount,
      flaggedItems: flagged.map((f) => ({
        id: f.id,
        title: f.title,
        flagNotes: f.confirmations
          .filter((r) => r.status === "flag")
          .map((r) => r.note || "Flagged by peer"),
      })),
      alerts: alerts.map((a) => a.title),
      recentContributions: authored.slice(0, 5).map((c) => ({
        id: c.id,
        title: c.title,
        domain: c.domain,
        evidenceType: c.evidenceType,
        hasUrl: Boolean(c.evidenceUrl),
      })),
    };
  });

  const prompt = `You are an academic viva audit assistant for a college professor evaluating "${project.name}".
This is for teacher decision support only (never grades automatically).
Red Zone Alerts: ${JSON.stringify(analytics.redZones)}
Member Evidence Summaries: ${JSON.stringify(memberSnapshots)}

For EACH student in Member Evidence Summaries, generate 2 targeted probing audit questions that verify authentic understanding, investigate Red Zone anomalies (overload, drop-off, inactivity), or follow up on flagged/unlinked evidence.
Return strict JSON:
{
  "studentAssessments": [
    {
      "memberId": string,
      "memberName": string,
      "riskSummary": string,
      "questions": [
        {
          "question": string,
          "auditFocus": string,
          "riskSignal": "red_zone" | "discrepancy" | "flagged_evidence" | "verification" | "invisible_work",
          "linkedContributionIds": string[],
          "expectedEvidenceHint": string
        }
      ]
    }
  ]
}`;

  const aiRes = await callGeminiJson<{
    studentAssessments?: {
      memberId: string;
      memberName: string;
      riskSummary: string;
      questions: {
        question: string;
        auditFocus: string;
        riskSignal: TeacherAuditQuestion["riskSignal"];
        linkedContributionIds?: string[];
        expectedEvidenceHint: string;
      }[];
    }[];
  }>(prompt);

  if (aiRes?.studentAssessments && aiRes.studentAssessments.length > 0) {
    return {
      mode: "teacher_audit",
      provider: "gemini",
      generatedAt: new Date().toISOString(),
      studentAssessments: aiRes.studentAssessments.map((sa) => ({
        memberId: sa.memberId,
        memberName: sa.memberName,
        riskSummary: sa.riskSummary,
        questions: (sa.questions ?? []).map((q, idx) => ({
          id: `taq_${sa.memberId}_${idx + 1}`,
          targetMemberId: sa.memberId,
          targetMemberName: sa.memberName,
          question: q.question,
          auditFocus: q.auditFocus,
          riskSignal: q.riskSignal || "verification",
          linkedContributionIds: Array.isArray(q.linkedContributionIds)
            ? q.linkedContributionIds
            : [],
          expectedEvidenceHint: q.expectedEvidenceHint,
        })),
      })),
    };
  }

  // Deterministic teacher audit fallback
  const studentAssessments = members.map((member) => {
    const stats = analytics.members.find((m) => m.userId === member.userId)!;
    const authored = contributions.filter((c) => c.authorId === member.userId);
    const flagged = authored.filter((c) =>
      c.confirmations.some((r) => r.status === "flag")
    );
    const memberAlerts = analytics.redZones.filter(
      (rz) => rz.affectedMemberId === member.userId
    );
    const questions: TeacherAuditQuestion[] = [];

    if (flagged.length > 0) {
      const f = flagged[0];
      const flagNote =
        f.confirmations.find((r) => r.status === "flag")?.note ??
        "Peer flagged for missing verification.";
      questions.push({
        id: `taq_${member.userId}_flag`,
        targetMemberId: member.userId,
        targetMemberName: member.userName,
        auditFocus: "Flagged Evidence Follow-Up",
        riskSignal: "flagged_evidence",
        linkedContributionIds: [f.id],
        question: `Teammates flagged "${f.title}" (${flagNote}). Can ${member.userName} demonstrate the raw output, measurement logs, or artifact right now?`,
        expectedEvidenceHint:
          "Look for concrete raw data, test logs, or acknowledgement of incomplete work.",
      });
    }

    for (const alert of memberAlerts) {
      if (alert.type === "overload") {
        questions.push({
          id: `taq_${member.userId}_overload`,
          targetMemberId: member.userId,
          targetMemberName: member.userName,
          auditFocus: "Single-Contributor Bottleneck Audit",
          riskSignal: "red_zone",
          linkedContributionIds: authored.slice(0, 3).map((c) => c.id),
          question: `${member.userName} logged ${stats.sharePercentage}% of project work. Ask them to explain how handoffs worked with teammates and whether knowledge transfer actually occurred.`,
          expectedEvidenceHint:
            "Check if teammates understand the core architecture or if one person soloed critical modules.",
        });
      } else if (alert.type === "dropoff") {
        questions.push({
          id: `taq_${member.userId}_dropoff`,
          targetMemberId: member.userId,
          targetMemberName: member.userName,
          auditFocus: "Mid-Project Drop-off Investigation",
          riskSignal: "red_zone",
          linkedContributionIds: authored.map((c) => c.id),
          question: `${member.userName} stopped logging evidence in the recent 14 days after early activity. Ask what changed in their module ownership during the second half of the sprint.`,
          expectedEvidenceHint:
            "Verify whether offline unlogged work occurred or if responsibilities shifted to peers.",
        });
      }
    }

    const unlinked = authored.find((c) => !c.evidenceUrl && !c.isInvisibleWork);
    if (unlinked && questions.length < 2) {
      questions.push({
        id: `taq_${member.userId}_unlinked`,
        targetMemberId: member.userId,
        targetMemberName: member.userName,
        auditFocus: "Unlinked Deliverable Verification",
        riskSignal: "discrepancy",
        linkedContributionIds: [unlinked.id],
        question: `"${unlinked.title}" has no attached repository or document link. Ask ${member.userName} to trace the exact file or artifact live.`,
        expectedEvidenceHint:
          "Student should locate the specific file, commit, or slide section without hesitation.",
      });
    }

    const primary = authored.find((c) => !c.isInvisibleWork) ?? authored[0];
    if (primary && questions.length < 2) {
      questions.push({
        id: `taq_${member.userId}_verify`,
        targetMemberId: member.userId,
        targetMemberName: member.userName,
        auditFocus: `${primary.domain} Depth Verification`,
        riskSignal: primary.isInvisibleWork ? "invisible_work" : "verification",
        linkedContributionIds: [primary.id],
        question: `Ask ${member.userName} to justify one non-trivial decision inside "${primary.title}" and explain what alternative they rejected.`,
        expectedEvidenceHint:
          "Authentic contributors can compare alternatives and explain concrete failure modes.",
      });
    }

    if (questions.length === 0) {
      questions.push({
        id: `taq_${member.userId}_zero`,
        targetMemberId: member.userId,
        targetMemberName: member.userName,
        auditFocus: "Zero Authored Evidence",
        riskSignal: "discrepancy",
        linkedContributionIds: [],
        question: `${member.userName} has 0 authored entries (only ${stats.coContributedCount} co-contributor tags). Ask them to identify any concrete deliverable they own end-to-end.`,
        expectedEvidenceHint:
          "Clarify whether contributions were unlogged or minimal.",
      });
    }

    const riskTags: string[] = [];
    if (memberAlerts.length > 0) {
      riskTags.push(memberAlerts.map((a) => a.type.toUpperCase()).join(", "));
    }
    if (flagged.length > 0) {
      riskTags.push(`${flagged.length} FLAGGED`);
    }
    if (stats.confirmedCount > 0) {
      riskTags.push(`${stats.confirmedCount} PEER CONFIRMED`);
    }

    return {
      memberId: member.userId,
      memberName: member.userName,
      riskSummary:
        riskTags.length > 0
          ? `${stats.sharePercentage}% share · ${riskTags.join(" · ")}`
          : `${stats.sharePercentage}% share · Balanced evidence trail`,
      questions: questions.slice(0, 3),
    };
  });

  return {
    mode: "teacher_audit",
    provider: "deterministic",
    generatedAt: new Date().toISOString(),
    studentAssessments,
  };
}
