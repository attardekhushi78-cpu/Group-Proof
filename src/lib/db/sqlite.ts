import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

let dbInstance: DatabaseSync | null = null;

function resolveDbPath(): string {
  const configured = process.env.DATABASE_PATH?.trim();
  if (configured) {
    if (configured === ":memory:") {
      return ":memory:";
    }
    return path.isAbsolute(configured)
      ? configured
      : path.join(process.cwd(), configured);
  }
  return path.join(process.cwd(), "data", "groupproof.db");
}

/**
 * Returns a singleton SQLite database connection with initialized schema.
 * The relational schema mirrors standard PostgreSQL/Supabase tables so migrating
 * to a hosted database requires only implementing the ProjectRepository interface.
 */
export function getDatabase(): DatabaseSync {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveDbPath();
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      team_size INTEGER NOT NULL DEFAULT 4,
      domains_json TEXT NOT NULL,
      student_invite_code TEXT NOT NULL UNIQUE,
      teacher_share_code TEXT NOT NULL UNIQUE,
      created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS project_members (
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      domains_json TEXT NOT NULL DEFAULT '[]',
      joined_at TEXT NOT NULL,
      PRIMARY KEY (project_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS teacher_projects (
      teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      added_at TEXT NOT NULL,
      PRIMARY KEY (teacher_id, project_id)
    );

    CREATE TABLE IF NOT EXISTS contributions (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      domain TEXT NOT NULL,
      evidence_type TEXT NOT NULL,
      evidence_url TEXT,
      is_invisible_work INTEGER NOT NULL DEFAULT 0,
      ai_classification_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contribution_co_contributors (
      contribution_id TEXT NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (contribution_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS peer_confirmations (
      id TEXT PRIMARY KEY,
      contribution_id TEXT NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK (status IN ('confirm', 'flag')),
      note TEXT,
      created_at TEXT NOT NULL,
      UNIQUE (contribution_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_contributions_project_created
      ON contributions(project_id, created_at DESC);

    CREATE INDEX IF NOT EXISTS idx_project_members_user
      ON project_members(user_id);

    CREATE INDEX IF NOT EXISTS idx_teacher_projects_teacher
      ON teacher_projects(teacher_id);
  `);

  dbInstance = db;
  return db;
}

/**
 * Allows tests to reset the database singleton (e.g. when pointing DATABASE_PATH to :memory: or a temp file).
 */
export function resetDatabaseForTests(): void {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore close errors during test teardown
    }
    dbInstance = null;
  }
}
