import type {
  Contribution,
  EvidenceType,
  PeerConfirmation,
  Project,
  ProjectMember,
  User,
  UserRole,
} from "@/types/domain";
import { EVIDENCE_TYPE_META } from "@/types/domain";
import { generateId, generateNumericInviteCode } from "@/lib/domain/codes";
import { getDatabase } from "./sqlite";

export interface CreateProjectInput {
  name: string;
  description: string;
  teamSize: number;
  domains: string[];
  createdBy: string;
  creatorDomains?: string[];
}

export interface CreateContributionInput {
  projectId: string;
  authorId: string;
  title: string;
  description: string;
  domain: string;
  evidenceType: EvidenceType;
  evidenceUrl?: string | null;
  coContributorIds?: string[];
  aiClassification?: Contribution["aiClassification"];
  createdAt?: string;
}

export interface ProjectWithRoleAccess {
  project: Project;
  members: ProjectMember[];
  contributions: Contribution[];
}

/**
 * Abstracted repository contract.
 * Implement this interface against Supabase/PostgreSQL to migrate off SQLite.
 */
export interface GroupProofRepository {
  upsertUserSession(input: { name: string; email: string; role: UserRole }): User;
  getUserById(id: string): User | null;
  listUsers(role?: UserRole): User[];

  createProject(input: CreateProjectInput): Project;
  getProjectById(projectId: string): Project | null;
  getProjectByStudentInviteCode(code: string): Project | null;
  getProjectByTeacherShareCode(code: string): Project | null;

  listProjectsForStudent(userId: string): (Project & { memberCount: number; contributionCount: number })[];
  listProjectsForTeacher(teacherId: string): (Project & { memberCount: number; contributionCount: number })[];

  isStudentMember(projectId: string, userId: string): boolean;
  isTeacherLinked(projectId: string, teacherId: string): boolean;

  joinProjectAsStudent(projectId: string, userId: string, domains?: string[]): ProjectMember;
  linkProjectToTeacher(projectId: string, teacherId: string): void;
  updateMemberDomains(projectId: string, userId: string, domains: string[]): ProjectMember | null;

  listProjectMembers(projectId: string): ProjectMember[];
  listContributions(projectId: string): Contribution[];
  getContributionById(contributionId: string): Contribution | null;
  createContribution(input: CreateContributionInput): Contribution;
  upsertPeerConfirmation(input: {
    contributionId: string;
    userId: string;
    status: "confirm" | "flag";
    note?: string | null;
  }): PeerConfirmation[];
  removePeerConfirmation(contributionId: string, userId: string): PeerConfirmation[];
}

type UserRow = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
};

type ProjectRow = {
  id: string;
  name: string;
  description: string;
  team_size: number;
  domains_json: string;
  student_invite_code: string;
  teacher_share_code: string;
  created_by: string;
  created_at: string;
};

function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
  };
}

function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    teamSize: row.team_size,
    domains: JSON.parse(row.domains_json) as string[],
    studentInviteCode: row.student_invite_code,
    teacherShareCode: row.teacher_share_code,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export class SqliteGroupProofRepository implements GroupProofRepository {
  private uniqueInviteCode(prefix: "GP" | "TCH"): string {
    const db = getDatabase();
    const column = prefix === "GP" ? "student_invite_code" : "teacher_share_code";
    for (let attempt = 0; attempt < 20; attempt++) {
      const candidate = generateNumericInviteCode(prefix);
      const existing = db
        .prepare(`SELECT id FROM projects WHERE ${column} = ?`)
        .get(candidate);
      if (!existing) {
        return candidate;
      }
    }
    return `${prefix}-${Date.now().toString().slice(-4)}`;
  }

  upsertUserSession(input: { name: string; email: string; role: UserRole }): User {
    const db = getDatabase();
    const normalizedEmail = input.email.trim().toLowerCase();
    const trimmedName = input.name.trim();

    const existing = db
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(normalizedEmail) as UserRow | undefined;

    if (existing) {
      db.prepare("UPDATE users SET name = ?, role = ? WHERE id = ?").run(
        trimmedName || existing.name,
        input.role,
        existing.id
      );
      const updated = db
        .prepare("SELECT * FROM users WHERE id = ?")
        .get(existing.id) as UserRow;
      return mapUser(updated);
    }

    const user: User = {
      id: generateId("usr"),
      name: trimmedName,
      email: normalizedEmail,
      role: input.role,
      createdAt: new Date().toISOString(),
    };

    db.prepare(
      "INSERT INTO users (id, name, email, role, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(user.id, user.name, user.email, user.role, user.createdAt);

    return user;
  }

  getUserById(id: string): User | null {
    const db = getDatabase();
    const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
    return row ? mapUser(row) : null;
  }

  listUsers(role?: UserRole): User[] {
    const db = getDatabase();
    const rows = (
      role
        ? db.prepare("SELECT * FROM users WHERE role = ? ORDER BY created_at ASC").all(role)
        : db.prepare("SELECT * FROM users ORDER BY created_at ASC").all()
    ) as UserRow[];
    return rows.map(mapUser);
  }

  createProject(input: CreateProjectInput): Project {
    const db = getDatabase();
    const now = new Date().toISOString();
    const cleanDomains = Array.from(
      new Set(input.domains.map((d) => d.trim()).filter(Boolean))
    );

    const project: Project = {
      id: generateId("prj"),
      name: input.name.trim(),
      description: input.description.trim(),
      teamSize: Math.max(1, Math.min(20, Number(input.teamSize) || 4)),
      domains: cleanDomains.length > 0 ? cleanDomains : ["Coding", "Research", "Documentation", "Testing"],
      studentInviteCode: this.uniqueInviteCode("GP"),
      teacherShareCode: this.uniqueInviteCode("TCH"),
      createdBy: input.createdBy,
      createdAt: now,
    };

    db.prepare(
      `INSERT INTO projects (
        id, name, description, team_size, domains_json,
        student_invite_code, teacher_share_code, created_by, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      project.id,
      project.name,
      project.description,
      project.teamSize,
      JSON.stringify(project.domains),
      project.studentInviteCode,
      project.teacherShareCode,
      project.createdBy,
      project.createdAt
    );

    const creatorDomains =
      input.creatorDomains && input.creatorDomains.length > 0
        ? input.creatorDomains
        : project.domains.slice(0, 2);

    this.joinProjectAsStudent(project.id, input.createdBy, creatorDomains);
    return project;
  }

  getProjectById(projectId: string): Project | null {
    const db = getDatabase();
    const row = db
      .prepare("SELECT * FROM projects WHERE id = ?")
      .get(projectId) as ProjectRow | undefined;
    return row ? mapProject(row) : null;
  }

  getProjectByStudentInviteCode(code: string): Project | null {
    const db = getDatabase();
    const row = db
      .prepare("SELECT * FROM projects WHERE UPPER(student_invite_code) = UPPER(?)")
      .get(code.trim()) as ProjectRow | undefined;
    return row ? mapProject(row) : null;
  }

  getProjectByTeacherShareCode(code: string): Project | null {
    const db = getDatabase();
    const row = db
      .prepare("SELECT * FROM projects WHERE UPPER(teacher_share_code) = UPPER(?)")
      .get(code.trim()) as ProjectRow | undefined;
    return row ? mapProject(row) : null;
  }

  listProjectsForStudent(
    userId: string
  ): (Project & { memberCount: number; contributionCount: number })[] {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT p.*,
          (SELECT COUNT(*) FROM project_members pm2 WHERE pm2.project_id = p.id) AS member_count,
          (SELECT COUNT(*) FROM contributions c WHERE c.project_id = p.id) AS contribution_count
         FROM projects p
         INNER JOIN project_members pm ON pm.project_id = p.id
         WHERE pm.user_id = ?
         ORDER BY p.created_at DESC`
      )
      .all(userId) as (ProjectRow & { member_count: number; contribution_count: number })[];

    return rows.map((r) => ({
      ...mapProject(r),
      memberCount: Number(r.member_count),
      contributionCount: Number(r.contribution_count),
    }));
  }

  listProjectsForTeacher(
    teacherId: string
  ): (Project & { memberCount: number; contributionCount: number })[] {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT p.*,
          (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id) AS member_count,
          (SELECT COUNT(*) FROM contributions c WHERE c.project_id = p.id) AS contribution_count
         FROM projects p
         INNER JOIN teacher_projects tp ON tp.project_id = p.id
         WHERE tp.teacher_id = ?
         ORDER BY tp.added_at DESC`
      )
      .all(teacherId) as (ProjectRow & { member_count: number; contribution_count: number })[];

    return rows.map((r) => ({
      ...mapProject(r),
      memberCount: Number(r.member_count),
      contributionCount: Number(r.contribution_count),
    }));
  }

  isStudentMember(projectId: string, userId: string): boolean {
    const db = getDatabase();
    const row = db
      .prepare("SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?")
      .get(projectId, userId);
    return Boolean(row);
  }

  isTeacherLinked(projectId: string, teacherId: string): boolean {
    const db = getDatabase();
    const row = db
      .prepare("SELECT 1 FROM teacher_projects WHERE project_id = ? AND teacher_id = ?")
      .get(projectId, teacherId);
    return Boolean(row);
  }

  joinProjectAsStudent(
    projectId: string,
    userId: string,
    domains: string[] = []
  ): ProjectMember {
    const db = getDatabase();
    const existing = db
      .prepare(
        `SELECT pm.project_id, pm.user_id, pm.domains_json, pm.joined_at,
                u.name AS user_name, u.email AS user_email
         FROM project_members pm
         INNER JOIN users u ON u.id = pm.user_id
         WHERE pm.project_id = ? AND pm.user_id = ?`
      )
      .get(projectId, userId) as
      | {
          project_id: string;
          user_id: string;
          domains_json: string;
          joined_at: string;
          user_name: string;
          user_email: string;
        }
      | undefined;

    if (existing) {
      return {
        projectId: existing.project_id,
        userId: existing.user_id,
        userName: existing.user_name,
        userEmail: existing.user_email,
        domains: JSON.parse(existing.domains_json) as string[],
        joinedAt: existing.joined_at,
      };
    }

    const joinedAt = new Date().toISOString();
    const cleanDomains = Array.from(new Set(domains.map((d) => d.trim()).filter(Boolean)));
    db.prepare(
      `INSERT INTO project_members (project_id, user_id, domains_json, joined_at)
       VALUES (?, ?, ?, ?)`
    ).run(projectId, userId, JSON.stringify(cleanDomains), joinedAt);

    const user = this.getUserById(userId);
    return {
      projectId,
      userId,
      userName: user?.name ?? "Student",
      userEmail: user?.email ?? "",
      domains: cleanDomains,
      joinedAt,
    };
  }

  linkProjectToTeacher(projectId: string, teacherId: string): void {
    const db = getDatabase();
    const existing = this.isTeacherLinked(projectId, teacherId);
    if (!existing) {
      db.prepare(
        "INSERT INTO teacher_projects (teacher_id, project_id, added_at) VALUES (?, ?, ?)"
      ).run(teacherId, projectId, new Date().toISOString());
    }
  }

  updateMemberDomains(
    projectId: string,
    userId: string,
    domains: string[]
  ): ProjectMember | null {
    const db = getDatabase();
    const cleanDomains = Array.from(new Set(domains.map((d) => d.trim()).filter(Boolean)));
    const result = db
      .prepare(
        "UPDATE project_members SET domains_json = ? WHERE project_id = ? AND user_id = ?"
      )
      .run(JSON.stringify(cleanDomains), projectId, userId);

    if (result.changes === 0) return null;
    const members = this.listProjectMembers(projectId);
    return members.find((m) => m.userId === userId) ?? null;
  }

  listProjectMembers(projectId: string): ProjectMember[] {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT pm.project_id, pm.user_id, pm.domains_json, pm.joined_at,
                u.name AS user_name, u.email AS user_email
         FROM project_members pm
         INNER JOIN users u ON u.id = pm.user_id
         WHERE pm.project_id = ?
         ORDER BY pm.joined_at ASC`
      )
      .all(projectId) as {
      project_id: string;
      user_id: string;
      domains_json: string;
      joined_at: string;
      user_name: string;
      user_email: string;
    }[];

    return rows.map((r) => ({
      projectId: r.project_id,
      userId: r.user_id,
      userName: r.user_name,
      userEmail: r.user_email,
      domains: JSON.parse(r.domains_json) as string[],
      joinedAt: r.joined_at,
    }));
  }

  private hydrateContributions(
    rows: {
      id: string;
      project_id: string;
      author_id: string;
      author_name: string;
      title: string;
      description: string;
      domain: string;
      evidence_type: EvidenceType;
      evidence_url: string | null;
      is_invisible_work: number;
      ai_classification_json: string | null;
      created_at: string;
    }[]
  ): Contribution[] {
    if (rows.length === 0) return [];
    const db = getDatabase();
    const ids = rows.map((r) => r.id);
    const placeholders = ids.map(() => "?").join(", ");

    const coRows = db
      .prepare(
        `SELECT cc.contribution_id, cc.user_id, u.name AS user_name
         FROM contribution_co_contributors cc
         INNER JOIN users u ON u.id = cc.user_id
         WHERE cc.contribution_id IN (${placeholders})`
      )
      .all(...ids) as {
      contribution_id: string;
      user_id: string;
      user_name: string;
    }[];

    const reviewRows = db
      .prepare(
        `SELECT pr.id, pr.contribution_id, pr.user_id, u.name AS user_name,
                pr.status, pr.note, pr.created_at
         FROM peer_confirmations pr
         INNER JOIN users u ON u.id = pr.user_id
         WHERE pr.contribution_id IN (${placeholders})
         ORDER BY pr.created_at ASC`
      )
      .all(...ids) as {
      id: string;
      contribution_id: string;
      user_id: string;
      user_name: string;
      status: "confirm" | "flag";
      note: string | null;
      created_at: string;
    }[];

    const coByContrib = new Map<string, { userId: string; userName: string }[]>();
    for (const row of coRows) {
      const list = coByContrib.get(row.contribution_id) ?? [];
      list.push({ userId: row.user_id, userName: row.user_name });
      coByContrib.set(row.contribution_id, list);
    }

    const reviewsByContrib = new Map<string, PeerConfirmation[]>();
    for (const row of reviewRows) {
      const list = reviewsByContrib.get(row.contribution_id) ?? [];
      list.push({
        id: row.id,
        contributionId: row.contribution_id,
        userId: row.user_id,
        userName: row.user_name,
        status: row.status,
        note: row.note,
        createdAt: row.created_at,
      });
      reviewsByContrib.set(row.contribution_id, list);
    }

    return rows.map((r) => ({
      id: r.id,
      projectId: r.project_id,
      authorId: r.author_id,
      authorName: r.author_name,
      title: r.title,
      description: r.description,
      domain: r.domain,
      evidenceType: r.evidence_type,
      evidenceUrl: r.evidence_url,
      isInvisibleWork: Boolean(r.is_invisible_work),
      coContributors: coByContrib.get(r.id) ?? [],
      aiClassification: r.ai_classification_json
        ? (JSON.parse(r.ai_classification_json) as Contribution["aiClassification"])
        : null,
      confirmations: reviewsByContrib.get(r.id) ?? [],
      createdAt: r.created_at,
    }));
  }

  listContributions(projectId: string): Contribution[] {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT c.*, u.name AS author_name
         FROM contributions c
         INNER JOIN users u ON u.id = c.author_id
         WHERE c.project_id = ?
         ORDER BY c.created_at DESC`
      )
      .all(projectId) as {
      id: string;
      project_id: string;
      author_id: string;
      author_name: string;
      title: string;
      description: string;
      domain: string;
      evidence_type: EvidenceType;
      evidence_url: string | null;
      is_invisible_work: number;
      ai_classification_json: string | null;
      created_at: string;
    }[];

    return this.hydrateContributions(rows);
  }

  getContributionById(contributionId: string): Contribution | null {
    const db = getDatabase();
    const rows = db
      .prepare(
        `SELECT c.*, u.name AS author_name
         FROM contributions c
         INNER JOIN users u ON u.id = c.author_id
         WHERE c.id = ?`
      )
      .all(contributionId) as {
      id: string;
      project_id: string;
      author_id: string;
      author_name: string;
      title: string;
      description: string;
      domain: string;
      evidence_type: EvidenceType;
      evidence_url: string | null;
      is_invisible_work: number;
      ai_classification_json: string | null;
      created_at: string;
    }[];

    return this.hydrateContributions(rows)[0] ?? null;
  }

  createContribution(input: CreateContributionInput): Contribution {
    const db = getDatabase();
    const id = generateId("ctr");
    const createdAt = input.createdAt ?? new Date().toISOString();
    const meta = EVIDENCE_TYPE_META[input.evidenceType];
    const isInvisibleWork = meta ? meta.isInvisibleWork : false;

    db.prepare(
      `INSERT INTO contributions (
        id, project_id, author_id, title, description, domain,
        evidence_type, evidence_url, is_invisible_work, ai_classification_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.projectId,
      input.authorId,
      input.title.trim(),
      input.description.trim(),
      input.domain.trim(),
      input.evidenceType,
      input.evidenceUrl?.trim() || null,
      isInvisibleWork ? 1 : 0,
      input.aiClassification ? JSON.stringify(input.aiClassification) : null,
      createdAt
    );

    const uniqueCoContributors = Array.from(
      new Set((input.coContributorIds ?? []).filter((uid) => uid && uid !== input.authorId))
    );

    for (const coId of uniqueCoContributors) {
      db.prepare(
        "INSERT OR IGNORE INTO contribution_co_contributors (contribution_id, user_id) VALUES (?, ?)"
      ).run(id, coId);
    }

    return this.getContributionById(id)!;
  }

  upsertPeerConfirmation(input: {
    contributionId: string;
    userId: string;
    status: "confirm" | "flag";
    note?: string | null;
  }): PeerConfirmation[] {
    const db = getDatabase();
    const now = new Date().toISOString();
    const existing = db
      .prepare(
        "SELECT id FROM peer_confirmations WHERE contribution_id = ? AND user_id = ?"
      )
      .get(input.contributionId, input.userId) as { id: string } | undefined;

    if (existing) {
      db.prepare(
        "UPDATE peer_confirmations SET status = ?, note = ?, created_at = ? WHERE id = ?"
      ).run(input.status, input.note?.trim() || null, now, existing.id);
    } else {
      db.prepare(
        `INSERT INTO peer_confirmations (id, contribution_id, user_id, status, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        generateId("rev"),
        input.contributionId,
        input.userId,
        input.status,
        input.note?.trim() || null,
        now
      );
    }

    const updated = this.getContributionById(input.contributionId);
    return updated?.confirmations ?? [];
  }

  removePeerConfirmation(contributionId: string, userId: string): PeerConfirmation[] {
    const db = getDatabase();
    db.prepare(
      "DELETE FROM peer_confirmations WHERE contribution_id = ? AND user_id = ?"
    ).run(contributionId, userId);

    const updated = this.getContributionById(contributionId);
    return updated?.confirmations ?? [];
  }
}

export const repository = new SqliteGroupProofRepository();
