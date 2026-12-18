# GroupProof — Fair Contribution Evidence & Viva Review Platform

**GroupProof** is a full-stack academic group project accountability and viva review platform built with Next.js (App Router), TypeScript, Tailwind CSS, SQLite (`node:sqlite`), and Google Gemini AI (with deterministic fallback).

---

## Quick Start (Local)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **(Optional) Configure Gemini API key:**
   Copy `.env.example` to `.env.local` and set `GEMINI_API_KEY`:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   GEMINI_MODEL=gemini-2.5-flash
   ```
   > If `GEMINI_API_KEY` is left empty, GroupProof automatically uses its deterministic classification and viva question generation engine.

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Run typecheck, tests, and production build:**
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

---

## Demo Readiness (Pre-Seeded Project)

On first launch, GroupProof automatically seeds **`Semester Mini-Project — Smart Campus Energy Monitor`** into `data/groupproof.db`:
- **Student Invite Code:** `GP-4829` (4 members: **Aarav**, **Riya**, **Kabir**, **Rohan**)
- **Teacher Share Code:** `TCH-9012` (linked to **Prof. Ananya Deshmukh** without counting as a student member)
- **Active Features Demonstrated Immediately:**
  - Multi-domain logs across `Coding`, `Research`, `Documentation`, `Testing`, `Video Editing`, and `Presentation`
  - **Invisible Work** entries (`unsuccessful_experiment`, `debugging_session`, `mentoring_unblocking`, `shared_problem_solving`, `offline_research`)
  - **Co-contributor / Mentor shout-outs** sharing credit across members
  - **Peer Confirmations & Flags** (including a flagged test plan for follow-up)
  - **Triggered Red Zone Warnings:** Overload Warning on Aarav (>60% of logged work) and Drop-off Warning on Rohan (0 logs in recent 14 days)

---

## Folder Structure

```text
src/
  types/
    domain.ts                    # Shared TypeScript models, roles, evidence types
  lib/
    auth/
      session.ts                 # Cookie-based session abstraction (plug real auth here)
    db/
      sqlite.ts                  # SQLite connection + normalized relational schema
      repository.ts              # GroupProofRepository interface + SQLite implementation
      seed.ts                    # Idempotent demo project seed
    domain/
      analytics.ts               # Multi-domain scores, shared credit, weekly cadence
      redzone.ts                 # Automated Red Zone Warning Engine (>60%, 2wk silent, drop-off)
      codes.ts                   # GP-XXXX and TCH-XXXX invite code helpers
    ai/
      gemini.ts                  # Gemini API integration + deterministic fallback
  app/
    page.tsx                     # Role-based entry & skeleton session login
    student/page.tsx             # Student Hub (projects, wizard, GP-XXXX join)
    teacher/page.tsx             # Teacher Review Dashboard (TCH-XXXX link, side-by-side view)
    projects/[id]/page.tsx       # Full Project Workspace (role-aware Student/Teacher UI)
    api/
      health/route.ts
      auth/session/route.ts
      projects/route.ts
      projects/join/route.ts
      projects/[id]/route.ts
      projects/[id]/members/domains/route.ts
      projects/[id]/contributions/route.ts
      projects/[id]/contributions/[contributionId]/confirm/route.ts
      projects/[id]/viva/practice/route.ts   # STRICTLY student-scoped self-prep
      projects/[id]/viva/audit/route.ts      # STRICTLY teacher-only audit panel
      ai/classify/route.ts
  components/                    # Modular client components (charts, timeline, feed, viva)
tests/
  groupproof.test.ts             # Unit & integration tests (node --test)
```

---

## Extending GroupProof

### 1. Plugging in Real Authentication
Replace the session cookie lookup in [`src/lib/auth/session.ts`](src/lib/auth/session.ts) (`getCurrentSessionUser()`) and [`src/app/api/auth/session/route.ts`](src/app/api/auth/session/route.ts) with NextAuth, Supabase Auth, or your college SSO provider. All API routes enforce `requireSessionUser("student" | "teacher")` through that single boundary.

### 2. Migrating SQLite to Supabase / PostgreSQL
[`src/lib/db/sqlite.ts`](src/lib/db/sqlite.ts) uses standard relational tables (`users`, `projects`, `project_members`, `teacher_projects`, `contributions`, `contribution_co_contributors`, `peer_confirmations`). Implement the `GroupProofRepository` interface in [`src/lib/db/repository.ts`](src/lib/db/repository.ts) against the Supabase client without changing domain logic or UI components.

### 3. Gemini AI Configuration
All Gemini calls are isolated inside [`src/lib/ai/gemini.ts`](src/lib/ai/gemini.ts). Set `GEMINI_API_KEY` in `.env.local` to enable live semantic classification and LLM-tailored viva prompts while keeping the deterministic fallback intact for offline development.
