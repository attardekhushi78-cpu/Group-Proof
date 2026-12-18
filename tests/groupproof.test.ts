import assert from "node:assert/strict";
import { after, beforeEach, describe, it } from "node:test";
import { resetDatabaseForTests } from "../src/lib/db/sqlite";
import { repository } from "../src/lib/db/repository";
import { ensureDemoSeeded, resetSeedFlagForTests } from "../src/lib/db/seed";
import { evaluateRedZones } from "../src/lib/domain/redzone";
import { computeProjectAnalytics } from "../src/lib/domain/analytics";
import {
  deterministicClassifyContribution,
  generateStudentPracticeViva,
  generateTeacherAuditViva,
} from "../src/lib/ai/gemini";

process.env.DATABASE_PATH = ":memory:";

describe("GroupProof core domain, persistence, and role separation", () => {
  beforeEach(() => {
    resetDatabaseForTests();
    resetSeedFlagForTests();
  });

  after(() => {
    resetDatabaseForTests();
  });

  it("seeds the demo project with 4 students, 1 non-member teacher, and Red Zone alerts", () => {
    ensureDemoSeeded();

    const project = repository.getProjectByStudentInviteCode("GP-4829");
    assert.ok(project, "Demo project should be reachable via GP-4829");
    assert.equal(project.teacherShareCode, "TCH-9012");

    const members = repository.listProjectMembers(project.id);
    assert.equal(members.length, 4, "Teacher must NOT be counted as a student member");

    const contributions = repository.listContributions(project.id);
    assert.equal(contributions.length, 16);

    const analytics = computeProjectAnalytics(project, members, contributions);
    const alertTypes = new Set(analytics.redZones.map((rz) => rz.type));
    assert.ok(alertTypes.has("overload"), "Aarav >60% should trigger Overload Warning");
    assert.ok(alertTypes.has("dropoff"), "Rohan 0 recent logs should trigger Drop-off Warning");
  });

  it("detects 2-week inactivity Red Zone when project has zero activity for 14+ days", () => {
    const aarav = repository.upsertUserSession({
      name: "Aarav",
      email: "a@test.edu",
      role: "student",
    });
    const riya = repository.upsertUserSession({
      name: "Riya",
      email: "r@test.edu",
      role: "student",
    });

    const project = repository.createProject({
      name: "Stalled Robotics Project",
      description: "Testing 2-week inactivity warning detection",
      teamSize: 2,
      domains: ["Coding", "Hardware"],
      createdBy: aarav.id,
    });
    repository.joinProjectAsStudent(project.id, riya.id, ["Hardware"]);

    const twentyDaysAgo = new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString();
    repository.createContribution({
      projectId: project.id,
      authorId: aarav.id,
      title: "Initial motor driver wiring",
      description: "Wired H-bridge to controller pins",
      domain: "Hardware",
      evidenceType: "offline_research",
      createdAt: twentyDaysAgo,
    });

    const alerts = evaluateRedZones({
      project,
      members: repository.listProjectMembers(project.id),
      contributions: repository.listContributions(project.id),
    });

    assert.ok(
      alerts.some((a) => a.type === "inactivity"),
      "Should trigger Inactivity Warning after 14+ silent days"
    );
  });

  it("tracks shared credit for co-contributors and peer confirm/flag reviews", () => {
    const s1 = repository.upsertUserSession({
      name: "Student One",
      email: "s1@test.edu",
      role: "student",
    });
    const s2 = repository.upsertUserSession({
      name: "Student Two",
      email: "s2@test.edu",
      role: "student",
    });
    const project = repository.createProject({
      name: "Shared Credit Project",
      description: "Verifying mentor shout-out and peer confirmation persistence",
      teamSize: 2,
      domains: ["Coding", "Testing"],
      createdBy: s1.id,
    });
    repository.joinProjectAsStudent(project.id, s2.id, ["Testing"]);

    const contrib = repository.createContribution({
      projectId: project.id,
      authorId: s1.id,
      title: "Debugging Session: Fixed async test flake",
      description: "Paired with Student Two to isolate race condition",
      domain: "Testing",
      evidenceType: "debugging_session",
      coContributorIds: [s2.id],
    });

    assert.equal(contrib.isInvisibleWork, true);
    assert.equal(contrib.coContributors.length, 1);

    const reviews = repository.upsertPeerConfirmation({
      contributionId: contrib.id,
      userId: s2.id,
      status: "confirm",
    });
    assert.equal(reviews.length, 1);
    assert.equal(reviews[0].status, "confirm");

    const analytics = computeProjectAnalytics(
      project,
      repository.listProjectMembers(project.id),
      repository.listContributions(project.id)
    );
    const s2Stats = analytics.members.find((m) => m.userId === s2.id)!;
    assert.equal(s2Stats.coContributedCount, 1);
    assert.equal(s2Stats.invisibleWorkCount, 1);
    const testingScore = s2Stats.domainScores.find((d) => d.domain === "Testing")!;
    assert.equal(testingScore.weightedScore, 0.5);
    assert.deepEqual(testingScore.contributionIds, [contrib.id]);
  });

  it("classifies invisible work deterministically and keeps Student Practice Viva strictly scoped", async () => {
    const classified = deterministicClassifyContribution({
      title: "Unsuccessful Experiment: Redis cluster failover",
      description: "Approach failed under split-brain test and was reverted",
      availableDomains: ["Coding", "Research", "Testing"],
    });
    assert.equal(classified.suggestedEvidenceType, "unsuccessful_experiment");

    ensureDemoSeeded();
    const project = repository.getProjectByStudentInviteCode("GP-4829")!;
    const members = repository.listProjectMembers(project.id);
    const contributions = repository.listContributions(project.id);
    const riya = members.find((m) => m.userName.includes("Riya"))!;

    const riyaOwn = contributions.filter(
      (c) =>
        c.authorId === riya.userId ||
        c.coContributors.some((cc) => cc.userId === riya.userId)
    );
    const riyaPractice = await generateStudentPracticeViva({
      project,
      student: riya,
      studentContributions: riyaOwn,
    });

    assert.equal(riyaPractice.mode, "student_practice");
    assert.ok(riyaPractice.questions.length > 0);
    const riyaAllowedIds = new Set(riyaOwn.map((c) => c.id));
    for (const q of riyaPractice.questions) {
      for (const linkedId of q.linkedContributionIds) {
        assert.ok(
          riyaAllowedIds.has(linkedId),
          "Student practice viva must only reference student's own contributions"
        );
      }
    }

    const analytics = computeProjectAnalytics(project, members, contributions);
    const teacherAudit = await generateTeacherAuditViva({
      project,
      members,
      contributions,
      analytics,
    });
    assert.equal(teacherAudit.mode, "teacher_audit");
    assert.equal(teacherAudit.studentAssessments.length, 4);
  });
});
