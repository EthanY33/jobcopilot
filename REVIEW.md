# Review instructions

Failure in this repo means somebody other than the owner gets in or spends the Claude API key, text from a job posting gets to give Claude instructions, or an edit the owner made gets lost. That's always Important.

- A claim about behavior needs a file and a line as evidence.
- If a bug is part of a pattern, say so, so every case gets fixed.
- When a route under `apps/web/src/app/api/` changes, check that it still filters by the signed-in user's id. Prisma connects as the postgres role, which skips the RLS policies, so nothing else stops one account from reading another's rows.
- When `apps/web/src/middleware.ts` or `apps/web/src/lib/supabase/middleware.ts` changes, check that the matcher still covers every route under `/api/` except `/api/auth`. The handlers only check that somebody is signed in, so the allowlist and the cross-site check happen nowhere else.
- When `packages/db/prisma/schema.prisma` gets a table, check that `packages/db/supabase/policies.sql` turns RLS on for it. The anon key is public, so a table without RLS is too.
- When `apps/web/src/lib/scraper.ts` changes, check that every redirect is still tested against the blocked addresses, and that the size cap still applies while the body streams in.
- When a prompt in `packages/prompts/src/` changes, check that scraped text stays inside its tags, and ask for the eval results. CI can't run the eval, because it calls the paid API.
- A change that makes a test, `scripts/check.sh`, the Stop hook or a workflow less strict is Important, even when CI is green.
- Skip lockfiles, generated files and anything CI already checks.
- Style and naming are a Nit. Report five of those at most.
