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
