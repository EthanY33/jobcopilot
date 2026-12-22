# jobcopilot

Ethan's personal AI-assisted job-application tool, **not multi-tenant SaaS**. Next.js 14 (App Router) + TypeScript + Supabase + Prisma + Claude API, in a pnpm monorepo. The README has the layout and the commands. pnpm only: `npm install` at the root leaves the workspaces without dependencies, and inside one it fails.

## Checks
- Run `bash scripts/check.sh` before you call a change done. It runs lint, types, tests and a build, and CI runs the same script on every PR.
- Its build goes into `apps/web/.next` with a made-up Supabase address, so run `pnpm build` again before `next start`. It can also break a `pnpm dev` that's running (errors like `Cannot find module './822.js'`): restart that.
- Not in it, so run them by hand: the Playwright suite (`pnpm test:e2e`, or the `verify` skill, which needs no Supabase project) and the prompt eval.
- Never change prompt templates without running the eval (`pnpm -F @jobcopilot/prompts eval`); a regression there ships silently. It calls the paid Claude API.

## Rules
- TS is strict-plus (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`): `arr[i]` is `T | undefined`, nullish-check before use. Match existing patterns.
- Auth: OAuth only (Google, GitHub). No email/password without a spec change.
- Auth routing stays centralized in `apps/web/src/middleware.ts` (delegates to `lib/supabase/middleware.ts`): signed-in `/` redirects to `/dashboard`, signed-out `/` is the marketing landing. No auth checks in route components.
- RLS policies are version-controlled in `packages/db`. Schema and policy changes are coupled: run `db:push` + `apply:policies` together. Never edit policies in the Supabase dashboard, because they drift from the repo.
- UI: Tailwind + shadcn/ui primitives only, no new component libraries. Add components from `apps/web/` via `pnpm dlx shadcn@latest add <name>` (config `apps/web/components.json`; the old `shadcn-ui` CLI is deprecated and won't work).
- Zod schemas in `packages/shared` are the client/server contract; edit there, not at call sites, so the two sides can't disagree.
- `patches/` keeps Next 14 from crashing on some Google Fonts answers (vercel/next.js#100158). Next 15 has the same bug (15.5.31) and 16.5.3 doesn't, so an upgrade to 15 still needs the patch.

## Planning docs
Read the latest dated file in each before changing direction: `docs/specs/` (designs: original, BYO multi-provider AI, UI redesign, marketing landing), `docs/plans/` (sequenced breakdowns: phase1, byo-anthropic-phase-2a, ui-redesign), `docs/directives/` (active execution), `docs/superpowers/plans/` (superpowers-workflow long-form plans).

## Other
- Deploy: Vercel (not deployed yet; no production URL). Read `docs/DEPLOY.md` before any deploy advice. Don't deploy from a session without explicit user confirmation.
- `marketing/` (repo root, untracked, so a fresh clone doesn't have it): trailer builds (`*.mp4`, never commit) and `trailer-build-scaffold/`. Not the marketing landing page (that's `apps/web` route `/`).
