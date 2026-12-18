import { getDatabase } from "./sqlite";
import { repository } from "./repository";

let seededThisProcess = false;

function daysAgoIso(days: number, hourOffset = 10): string {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  d.setUTCHours(hourOffset, 15, 0, 0);
  return d.toISOString();
}

/**
 * Idempotently seeds the demo project ("Semester Mini-Project") on first launch
 * so every feature (multi-domain breakdown, invisible work, shared credit,
 * peer confirmations/flags, Red Zone warnings, and role-separated viva)
 * works immediately out of the box.
 */
export function ensureDemoSeeded(): void {
  if (seededThisProcess) return;
  const db = getDatabase();

  const existingProjects = db
    .prepare("SELECT COUNT(*) AS count FROM projects")
    .get() as { count: number };

  if (existingProjects.count > 0) {
    seededThisProcess = true;
    return;
  }

  // Create 4 student demo users + 1 teacher demo user
  const aarav = repository.upsertUserSession({
    name: "Aarav Mehta",
    email: "aarav@college.edu",
    role: "student",
  });
  const riya = repository.upsertUserSession({
    name: "Riya Nair",
    email: "riya@college.edu",
    role: "student",
  });
  const kabir = repository.upsertUserSession({
    name: "Kabir Sharma",
    email: "kabir@college.edu",
    role: "student",
  });
  const rohan = repository.upsertUserSession({
    name: "Rohan Kulkarni",
    email: "rohan@college.edu",
    role: "student",
  });
  const prof = repository.upsertUserSession({
    name: "Prof. Ananya Deshmukh",
    email: "deshmukh@college.edu",
    role: "teacher",
  });

  const projectId = "prj_semester_mini_demo";
  const now = daysAgoIso(28, 9);

  db.prepare(
    `INSERT INTO projects (
      id, name, description, team_size, domains_json,
      student_invite_code, teacher_share_code, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    projectId,
    "Semester Mini-Project — Smart Campus Energy Monitor",
    "Full-stack IoT & web analytics portal tracking classroom energy consumption, anomaly alerts, and automated lab power schedules.",
    4,
    JSON.stringify([
      "Coding",
      "Research",
      "Documentation",
      "Testing",
      "Video Editing",
      "Presentation",
    ]),
    "GP-4829",
    "TCH-9012",
    aarav.id,
    now
  );

  repository.joinProjectAsStudent(projectId, aarav.id, [
    "Coding",
    "Testing",
    "Presentation",
  ]);
  repository.joinProjectAsStudent(projectId, riya.id, [
    "Research",
    "Documentation",
  ]);
  repository.joinProjectAsStudent(projectId, kabir.id, [
    "Testing",
    "Video Editing",
    "Coding",
  ]);
  repository.joinProjectAsStudent(projectId, rohan.id, [
    "Research",
    "Testing",
  ]);

  // Teacher linked via share code (never counted as a student member)
  repository.linkProjectToTeacher(projectId, prof.id);

  // Seed 16 realistic contributions across 4 weeks:
  // Aarav: 10/16 (62.5%) -> triggers Overload Warning (> 60%)
  // Rohan: 2 entries in weeks 1-2, 0 in last 2 weeks -> triggers Drop-off Warning
  const c1 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Scaffolded Next.js API & SQLite telemetry store",
    description:
      "Designed normalized schema for sensor readings, device registries, and alert thresholds with clean repository abstraction.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/1",
    coContributorIds: [kabir.id],
    createdAt: daysAgoIso(26, 11),
  });

  const c2 = repository.createContribution({
    projectId,
    authorId: rohan.id,
    title: "Benchmarked MQTT vs WebSocket telemetry payload overhead",
    description:
      "Compared packet overhead and battery draw on ESP32 nodes over 500 simulated sensor bursts.",
    domain: "Research",
    evidenceType: "offline_research",
    coContributorIds: [riya.id],
    createdAt: daysAgoIso(25, 14),
  });

  const c3 = repository.createContribution({
    projectId,
    authorId: riya.id,
    title: "Literature review on campus microgrid anomaly detection",
    description:
      "Synthesized 6 IEEE papers on rolling z-score thresholding vs seasonal baselines for lecture hall HVAC loads.",
    domain: "Research",
    evidenceType: "offline_research",
    evidenceUrl: "https://docs.google.com/document/d/campus-energy-lit-review",
    createdAt: daysAgoIso(23, 16),
  });

  const c4 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Implemented threshold alerting & cron ingestion worker",
    description:
      "Built rolling 15-minute kilowatt spike detector and persisted alert audit history.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/4",
    createdAt: daysAgoIso(21, 15),
  });

  const c5 = repository.createContribution({
    projectId,
    authorId: rohan.id,
    title: "Drafted initial hardware load-test checklist",
    description:
      "Outlined multimeter calibration steps and relay cut-off safety checks for the lab prototype.",
    domain: "Testing",
    evidenceType: "document_slide",
    evidenceUrl: "https://docs.google.com/document/d/hw-load-test-draft",
    createdAt: daysAgoIso(19, 13),
  });

  const c6 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Unsuccessful Experiment: WebRTC P2P sensor dashboard sync",
    description:
      "Tested browser-to-browser WebRTC data channels to bypass polling; abandoned due to campus NAT traversal drops and documented findings.",
    domain: "Coding",
    evidenceType: "unsuccessful_experiment",
    coContributorIds: [rohan.id],
    createdAt: daysAgoIso(17, 18),
  });

  const c7 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Built REST polling fallback with exponential backoff",
    description:
      "Replaced failed WebRTC sync with resilient HTTP polling and ETag caching for live room status.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/9",
    createdAt: daysAgoIso(13, 12),
  });

  const c8 = repository.createContribution({
    projectId,
    authorId: riya.id,
    title: "Authored SRS, ERD & API contract documentation",
    description:
      "Completed full system architecture diagram, entity relationships, and endpoint payloads for midterm review.",
    domain: "Documentation",
    evidenceType: "document_slide",
    evidenceUrl: "https://docs.google.com/document/d/energy-monitor-srs-v2",
    coContributorIds: [aarav.id],
    createdAt: daysAgoIso(11, 17),
  });

  const c9 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Debugging Session: Resolved SQLite lock contention on batch writes",
    description:
      "Traced SQLITE_BUSY errors under concurrent sensor bursts; enabled WAL mode and batched inserts inside transactions.",
    domain: "Testing",
    evidenceType: "debugging_session",
    coContributorIds: [kabir.id],
    createdAt: daysAgoIso(9, 20),
  });

  const c10 = repository.createContribution({
    projectId,
    authorId: kabir.id,
    title: "Mentoring & Pair-Debugging: Unblocked chart hydration & test fixtures",
    description:
      "Walked teammates through deterministic timestamp fixtures and fixed SSR mismatch on SVG charts.",
    domain: "Testing",
    evidenceType: "mentoring_unblocking",
    coContributorIds: [aarav.id],
    createdAt: daysAgoIso(8, 19),
  });

  const c11 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Implemented role-based lab schedule overrides",
    description:
      "Added automated evening shutdown schedules and manual lab-in-charge override controls.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/14",
    createdAt: daysAgoIso(6, 14),
  });

  const c12 = repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Created end-to-end API regression test suite",
    description:
      "Added 18 automated test cases covering ingestion validation, alert triggers, and schedule conflicts.",
    domain: "Testing",
    evidenceType: "bug_report",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/16",
    createdAt: daysAgoIso(4, 16),
  });

  const c13 = repository.createContribution({
    projectId,
    authorId: kabir.id,
    title: "Recorded & edited 3-minute live prototype walkthrough video",
    description:
      "Captured live classroom sensor spike simulation, dashboard alerts, and narrated architecture highlights.",
    domain: "Video Editing",
    evidenceType: "video_demo",
    evidenceUrl: "https://youtu.be/demo-campus-energy-walkthrough",
    createdAt: daysAgoIso(3, 15),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Shared Problem-Solving: Tuned anomaly z-score window with Riya",
    description:
      "Paired on calibrating false-positive rates during morning projector startup surges.",
    domain: "Coding",
    evidenceType: "shared_problem_solving",
    coContributorIds: [riya.id],
    createdAt: daysAgoIso(2, 18),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Finalized midterm defense slide deck & architecture figures",
    description:
      "Compiled system block diagram, live metrics screenshots, and Q&A appendix slides.",
    domain: "Presentation",
    evidenceType: "document_slide",
    evidenceUrl: "https://docs.google.com/presentation/d/energy-monitor-viva",
    createdAt: daysAgoIso(1, 21),
  });

  repository.createContribution({
    projectId,
    authorId: aarav.id,
    title: "Optimized aggregate query indexes for 30-day trend view",
    description:
      "Added composite index on `(room_id, recorded_at)` cutting dashboard load time from 380ms to 24ms.",
    domain: "Coding",
    evidenceType: "github_pr",
    evidenceUrl: "https://github.com/wce-team/energy-monitor/pull/19",
    createdAt: daysAgoIso(0, 10),
  });

  // Peer confirmations & 1 constructive flag on Rohan's incomplete test plan
  repository.upsertPeerConfirmation({
    contributionId: c1.id,
    userId: riya.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c1.id,
    userId: kabir.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c2.id,
    userId: riya.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c3.id,
    userId: aarav.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c4.id,
    userId: riya.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c5.id,
    userId: aarav.id,
    status: "flag",
    note: "Checklist uploaded, but calibration readings & test logs are still missing.",
  });
  repository.upsertPeerConfirmation({
    contributionId: c6.id,
    userId: kabir.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c8.id,
    userId: aarav.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c8.id,
    userId: kabir.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c9.id,
    userId: riya.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c10.id,
    userId: aarav.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c13.id,
    userId: aarav.id,
    status: "confirm",
  });
  repository.upsertPeerConfirmation({
    contributionId: c13.id,
    userId: riya.id,
    status: "confirm",
  });

  seededThisProcess = true;
}

export function resetSeedFlagForTests(): void {
  seededThisProcess = false;
}
