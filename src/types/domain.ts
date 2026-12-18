export type UserRole = "student" | "teacher";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export const DEFAULT_DOMAINS = [
  "Coding",
  "Research",
  "Documentation",
  "Testing",
  "Presentation",
  "Hardware",
  "Video Editing",
  "Script Writing",
] as const;

export type EvidenceType =
  | "github_pr"
  | "document_slide"
  | "bug_report"
  | "video_demo"
  | "offline_research"
  | "unsuccessful_experiment"
  | "debugging_session"
  | "mentoring_unblocking"
  | "shared_problem_solving";

export const EVIDENCE_TYPE_META: Record<
  EvidenceType,
  {
    label: string;
    shortLabel: string;
    isInvisibleWork: boolean;
    description: string;
  }
> = {
  github_pr: {
    label: "GitHub PR / Commit",
    shortLabel: "GitHub PR",
    isInvisibleWork: false,
    description: "Code commit, pull request, or repository branch link",
  },
  document_slide: {
    label: "Document / Slide Deck",
    shortLabel: "Doc / Slides",
    isInvisibleWork: false,
    description: "Design spec, report, literature review, or presentation deck",
  },
  bug_report: {
    label: "Bug Report / Test Case",
    shortLabel: "Bug / Test",
    isInvisibleWork: false,
    description: "QA test run, issue reproduction, or edge-case validation",
  },
  video_demo: {
    label: "Video / Demo Link",
    shortLabel: "Video / Demo",
    isInvisibleWork: false,
    description: "Walkthrough recording, prototype demo, or hardware clip",
  },
  offline_research: {
    label: "Offline / Research Note",
    shortLabel: "Research Note",
    isInvisibleWork: true,
    description: "Paper synthesis, whiteboard design, or offline experiment notes",
  },
  unsuccessful_experiment: {
    label: "Unsuccessful Experiment",
    shortLabel: "Failed Experiment",
    isInvisibleWork: true,
    description: "Dead-end approach or benchmark that prevented wasted effort",
  },
  debugging_session: {
    label: "Debugging Session",
    shortLabel: "Debugging",
    isInvisibleWork: true,
    description: "Root-cause investigation, log tracing, or environment fix",
  },
  mentoring_unblocking: {
    label: "Mentoring / Unblocking",
    shortLabel: "Mentoring",
    isInvisibleWork: true,
    description: "Helping teammates resolve blockers or understand architecture",
  },
  shared_problem_solving: {
    label: "Shared Problem-Solving",
    shortLabel: "Pair Session",
    isInvisibleWork: true,
    description: "Joint troubleshooting, design review, or collaborative sprint",
  },
};

export interface Project {
  id: string;
  name: string;
  description: string;
  teamSize: number;
  domains: string[];
  studentInviteCode: string;
  teacherShareCode: string;
  createdBy: string;
  createdAt: string;
}

export interface ProjectMember {
  projectId: string;
  userId: string;
  userName: string;
  userEmail: string;
  domains: string[];
  joinedAt: string;
}

export interface PeerConfirmation {
  id: string;
  contributionId: string;
  userId: string;
  userName: string;
  status: "confirm" | "flag";
  note?: string | null;
  createdAt: string;
}

export interface CoContributorRef {
  userId: string;
  userName: string;
}

export interface Contribution {
  id: string;
  projectId: string;
  authorId: string;
  authorName: string;
  title: string;
  description: string;
  domain: string;
  evidenceType: EvidenceType;
  evidenceUrl?: string | null;
  isInvisibleWork: boolean;
  coContributors: CoContributorRef[];
  aiClassification?: {
    suggestedDomain: string;
    suggestedEvidenceType: EvidenceType;
    confidence: number;
    rationale: string;
    provider: "gemini" | "deterministic";
  } | null;
  confirmations: PeerConfirmation[];
  createdAt: string;
}

export type RedZoneType = "overload" | "inactivity" | "dropoff";
export type RedZoneSeverity = "high" | "medium";

export interface RedZoneAlert {
  id: string;
  type: RedZoneType;
  severity: RedZoneSeverity;
  title: string;
  description: string;
  affectedMemberId?: string;
  affectedMemberName?: string;
  metricValue?: string;
}

export interface DomainScore {
  domain: string;
  authoredCount: number;
  coContributedCount: number;
  weightedScore: number;
  contributionIds: string[];
}

export interface WeeklyActivityPoint {
  weekKey: string;
  weekLabel: string;
  startDate: string;
  count: number;
}

export interface MemberAnalytics {
  userId: string;
  userName: string;
  userEmail: string;
  assignedDomains: string[];
  authoredCount: number;
  coContributedCount: number;
  invisibleWorkCount: number;
  confirmedCount: number;
  flaggedCount: number;
  sharePercentage: number;
  domainScores: DomainScore[];
  weeklyTimeline: WeeklyActivityPoint[];
  cadenceLabel: "Steady Cadence" | "Last-Minute Spike" | "Early Drop-off" | "Low Activity";
}

export interface ProjectAnalytics {
  totalContributions: number;
  totalInvisibleWork: number;
  totalConfirmed: number;
  totalFlagged: number;
  projectWeeklyTimeline: WeeklyActivityPoint[];
  members: MemberAnalytics[];
  redZones: RedZoneAlert[];
}

export interface StudentPracticeQuestion {
  id: string;
  question: string;
  domain: string;
  focusTopic: string;
  linkedContributionIds: string[];
  prepTip: string;
}

export interface TeacherAuditQuestion {
  id: string;
  targetMemberId: string;
  targetMemberName: string;
  question: string;
  auditFocus: string;
  riskSignal: "red_zone" | "discrepancy" | "flagged_evidence" | "verification" | "invisible_work";
  linkedContributionIds: string[];
  expectedEvidenceHint: string;
}

export interface StudentVivaResponse {
  mode: "student_practice";
  provider: "gemini" | "deterministic";
  generatedAt: string;
  studentId: string;
  studentName: string;
  questions: StudentPracticeQuestion[];
}

export interface TeacherVivaResponse {
  mode: "teacher_audit";
  provider: "gemini" | "deterministic";
  generatedAt: string;
  studentAssessments: {
    memberId: string;
    memberName: string;
    riskSummary: string;
    questions: TeacherAuditQuestion[];
  }[];
}
