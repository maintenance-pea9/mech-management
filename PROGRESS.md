# Mech Management Progress

## Phase 0 — Setup

Status: Completed
Completed on: 2026-05-25
Branch: `codex/phase-0-setup`
GitHub remote: `https://github.com/maintenance-pea9/mech-management.git`

### Scope Completed

- Scaffolded Next.js 14 App Router with React 18 and TypeScript strict.
- Added Tailwind CSS and shadcn/ui baseline configuration.
- Added Prisma 7 baseline configuration and an empty PostgreSQL schema shell for Phase 0 only.
- Updated auth-related setup to match the current spec: Supabase Auth packages are installed and no NextAuth package/config is present.
- Added `.env.example` with Supabase Auth and database placeholders.
- Preserved the existing spec, migration mapping documents, and source CSV files.

### Verification

- `npx.cmd prisma db push` — passed; database already in sync with the Phase 0 schema.
- `npm.cmd run lint` — passed with no ESLint warnings or errors.
- `npm.cmd run build` — passed; Next.js production build completed.
- `npx.cmd prisma validate` — passed; Prisma schema is valid.
- GitHub push — pushed `codex/phase-0-setup` to origin.

### Notes

- `.env.local` is ignored and not committed.
- `DIRECT_URL` uses the Supavisor session pooler on port `5432` because the local environment could not resolve/connect to the direct Supabase host; `DATABASE_URL` uses the transaction pooler on port `6543`.
- Phase 1 should begin with the full Prisma schema and Supabase Auth foundation from the updated `CLAUDE.md`.

## Phase 1 — Schema + Supabase Auth Foundation

Status: Completed
Completed on: 2026-05-25
Branch: `codex/phase-1-auth-foundation`
Supabase project: `gdvnictmoldknaqsinju`

### Scope Completed

- Replaced the Phase 0 schema shell with the full Phase 1 Prisma schema from `CLAUDE.md`, including Users, Jobs, Procurement, FieldTrips, document tables, audit logs, enums, and supporting FK indexes.
- Added RLS SQL for all Phase 1 business tables: default-deny for business tables and authenticated self-read on `public."User"` where `auth.uid() = "authUserId"`.
- Added a Prisma seed script that reads `database from google sheet (use with appsheet)/Account - Account.csv`, creates/uses Supabase Auth users via the Admin API, and upserts `public."User"` profiles.
- Added Supabase SSR browser/server/admin clients, lazy Prisma runtime client with `@prisma/adapter-pg`, and `getSessionUser()` that validates Supabase Auth claims then joins `public."User"`.
- Added `/login` with email-or-employee-ID login, password visibility toggle, loading state, wrong-password inline error, and dev-only demo account autofill.
- Added protected `/dashboard`, root redirect to `/dashboard`, logout action, and middleware that redirects unauthenticated dashboard requests to `/login`.

### Verification

- `npm.cmd run lint` — passed with no ESLint warnings or errors.
- `npm.cmd test` — passed; 1 Vitest file, 3 tests.
- `npm.cmd run build` — passed; Next.js production build completed.
- `npx.cmd prisma validate` — passed; Prisma schema is valid.
- `npx.cmd prisma db push` — passed; database already in sync with Prisma schema.
- `npx.cmd prisma db seed` — passed; read 56 CSV users, created 0 new Auth users on rerun, upserted 56 profiles.
- Supabase SQL checks — `public."User"` count 56, linked `auth.users` count 56, matching auth email count 56, active profile count 56.
- RLS SQL checks — RLS enabled on `User`, `Job`, `ProcurementItem`, `FieldTrip`, `DocTemplate`, `GeneratedDoc`, and `AuditLog`; `User` has authenticated self-read policy.
- Browser verification with Playwright — unauthenticated `/dashboard` redirects to `/login?next=%2Fdashboard`; wrong password shows inline error; login succeeds by email and by employee ID.
- Direct Supabase Auth verification — email and employee-ID login succeeded for ADMIN, SUPERVISOR, and TECHNICIAN seeded accounts.

### Notes

- `.env.local` remains ignored and uncommitted. `NEXT_PUBLIC_SUPABASE_URL` was corrected locally to the project base URL without `/rest/v1/`.
- Local Node commands that call Supabase HTTPS APIs required `NODE_OPTIONS=--use-system-ca` because this Windows environment uses a system CA not loaded by Node by default.
- Seeded Supabase Auth users use the CSV passwords; the current Account CSV uses `test1234`, so a forced password-change/reset policy is required before production use.
- Supabase advisors still report `RLS Enabled No Policy` on non-User business tables; this is intentional Phase 1 default-deny behavior. They also report Auth leaked-password protection disabled, which must be enabled in the Supabase Dashboard.
- The app exposes no signup route. Hosted Supabase self-signup settings still need Dashboard confirmation because the available tools do not expose an Auth settings mutation.
- Do not start Phase 2 until this branch is reviewed/merged.

## Phase 2 — Design System + Layout

Status: Completed
Completed on: 2026-05-25
Branch: `codex/phase-2-design-system-layout`

### Scope Completed

- Added PEA-oriented design tokens in Tailwind and global CSS, plus Thai-friendly app typography with IBM Plex Sans Thai.
- Added Thai formatter helpers for dates, currency, baht text, and aging buckets, with focused Vitest coverage.
- Added enum label/option helpers for roles, departments, statuses, stages, procurement status, and document types.
- Added shadcn/ui primitives used by the shell: card, badge, separator, sheet, avatar, skeleton, and input.
- Built the protected app shell with a collapsible desktop sidebar, mobile drawer, topbar search, account summary, and logout action.
- Added reusable Phase 2 UI components: `StatusBadge`, `StageBadge`, `AgingCell`, `MetricCard`, `PageHeader`, `EmptyState`, and route placeholders.
- Added dashboard mock content and protected placeholder routes for tasks, approvals, documents, history, and settings. No Phase 3 RBAC/API enforcement or CRUD work was started.

### Verification

- `npm.cmd run lint` — passed with no ESLint warnings or errors.
- `npm.cmd test` — passed; 3 Vitest files, 9 tests.
- `npm.cmd run build` — passed; Next.js production build completed.
- `npx.cmd prisma validate` — passed; Prisma schema is valid.
- Playwright browser verification — passed; seeded ADMIN login by employee ID succeeded, desktop sidebar navigation reached 7 protected routes, mobile drawer navigation reached `/tasks`, the drawer closed after navigation, and console errors were 0.
- Visual verification — desktop dashboard and mobile tasks screenshots were inspected; layout and Thai text rendered correctly.

### Notes

- Local Node commands that call HTTPS resources still require `NODE_OPTIONS=--use-system-ca` in this Windows environment.
- Browser verification used a freshly restarted dev server after production build, because `next build` rewrites `.next` while a dev server is running.
- Phase 2 intentionally keeps real work data empty/zero-state only. Jobs CRUD, RBAC API enforcement, approvals, documents, storage, and migrations remain for later phases.

## Phase 3 — RBAC + Access Layer

Status: Completed
Completed on: 2026-05-25
Branch: `codex/phase-3-rbac-access-layer`

### Scope Completed

- Added `src/lib/access.ts` as the centralized RBAC source for job scope, job editing, registration, approval, vehicle-field editing, protected-path checks, and app-route protection.
- Added role and department unit coverage for ADMIN, SUPERVISOR, technicians in work departments, and technicians in PJS/KBC.
- Updated server auth helpers to revalidate Supabase sessions with `auth.getUser()` before loading `public.User`.
- Added direct page guards for `/tasks/new` and `/approvals`, plus a protected `/forbidden` page for role-denied navigation.
- Expanded middleware protection to all current app routes and added role-aware redirects to `/forbidden?from=<path>`.
- Updated the sidebar to use the same `access.canAccessPath()` policy as route enforcement, keeping UI visibility aligned with server access.

### Verification

- `npm.cmd run lint` — passed with no ESLint warnings or errors.
- `npm.cmd test` — passed; 4 Vitest files, 14 tests.
- `npm.cmd run build` — passed; Next.js production build completed.
- `npx.cmd prisma validate` — passed; Prisma schema is valid.
- Playwright browser verification — passed; ADMIN can open `/tasks/new` and is redirected from `/approvals` to `/forbidden`; SUPERVISOR can open `/approvals` and is redirected from `/tasks/new`; TECHNICIAN can open `/dashboard` and `/tasks` and is redirected from `/tasks/new` and `/approvals`.
- Sidebar verification — passed; role-restricted links are visible only for the allowed role.
- Browser console verification — passed; console errors were 0.

### Notes

- No Prisma schema change or database migration was required for Phase 3.
- Local HTTPS commands still require `NODE_OPTIONS=--use-system-ca`.
- Phase 3 validates department scope through `access.jobScope()` tests; real scoped Jobs listing/API behavior begins in Phase 4.
