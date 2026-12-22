---
name: verify
description: Check a jobcopilot change by running the app with a test database and a stand-in for Supabase Auth, signing in, and looking at the pages. Use after changing anything in apps/web or packages/, before committing.
---

`bash scripts/check.sh` runs lint, types, tests and the build. This is the other half: sign in to the running app and use the part that changed. Run check.sh first, because it installs the dependencies.

No Supabase project and no API key. Postgres is the one installed in the session. `supabase-auth.mjs` next to this file answers in place of Supabase Auth, and the app's own mock route answers in place of Claude, always with the same text. It needs root and a local Postgres, which a cloud session has.

## Start it

```bash
bash .claude/skills/verify/start.sh
```

It builds a fresh database with the schema, the RLS policies, one user and two applications, and ends with the address of the app. Run it again to start over.

## Look at a page

```bash
. .claude/skills/verify/env.sh
node .claude/skills/verify/open.mjs /tracker
```

This signs in through the login page with "Continue with Google", opens the path, prints the text on it and any browser error, and saves `/tmp/jobcopilot.png`. Read the screenshot. The tracker shows Frontend Engineer at Acme under Wishlist and Data Engineer at Globex under Applied. The first run is slow, because the dev server compiles each page when it's first opened. That can also print one "Failed to fetch RSC payload", which means nothing.

The other pages are `/dashboard`, `/variants`, `/profile` and `/applications/00000000-0000-4000-8000-0000000000b1`. For a change you have to click or type to see, copy `open.mjs` to a file next to it and add the steps.

## Use the API

Adding a posting goes through the scraper and the extraction prompt:

```bash
. .claude/skills/verify/env.sh
api() { curl -sS -b /tmp/jar -c /tmp/jar -H 'content-type: application/json' "http://localhost:3000$1" "${@:2}"; }
api /api/test-mock/sign-in -d "{\"email\":\"$AUTH_ALLOWED_EMAILS\",\"password\":\"$E2E_PASSWORD\"}"; echo
api /api/postings/extract -d '{"url":"http://localhost:3000/api/test-mock/google-fixture"}'; echo
api /api/applications | jq -r '.[] | "\(.status)  \(.jobPosting.title)"'
```

The last command lists three applications now, with the new YouTube one first.

## Try something that should fail

```bash
. .claude/skills/verify/env.sh
node .claude/skills/verify/open.mjs /dashboard github
status() { curl -s -o /dev/null -w "%{http_code}\n" "$@"; }
curl -s -o /dev/null -c /tmp/jar -H 'content-type: application/json' http://localhost:3000/api/test-mock/sign-in -d "{\"email\":\"$AUTH_ALLOWED_EMAILS\",\"password\":\"$E2E_PASSWORD\"}"
status http://localhost:3000/api/applications
status http://localhost:3000/api/applications -b /tmp/jar -X POST -H 'origin: https://evil.example'
status http://localhost:3000/api/postings/extract -b /tmp/jar -H 'content-type: application/json' -d '{"url":"http://169.254.169.254/latest/meta-data/"}'
grep "scrape failed" /tmp/jobcopilot-dev.log | tail -n 1
```

"Continue with GitHub" is somebody who isn't in `AUTH_ALLOWED_EMAILS`, so it ends on `/login?error=not_allowed` with "This account is not allowed to sign in." The three requests print 401 (signed out), 403 (sent from another site) and 422 (an internal address), and the app's log names the address it refused.

If you changed the schema or `policies.sql`, check the policies too. The app never sees them, because Prisma connects as the owner of the tables:

```bash
. .claude/skills/verify/env.sh
psql "$DATABASE_URL" -At <<'SQL'
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000001';
select 'owner sees', count(*) from applications;
set request.jwt.claim.sub = '00000000-0000-4000-8000-000000000002';
select 'stranger sees', count(*) from applications;
insert into job_postings (id, source_url, source_ats, company, title) values (gen_random_uuid(), 'https://x.example', 'manual', 'x', 'x');
SQL
```

The owner sees their applications, the stranger sees 0, and the insert is denied.

## Run the Playwright suite

```bash
. .claude/skills/verify/env.sh
bash .claude/skills/verify/stop.sh app
cd apps/web && pnpm exec playwright test --workers=1 > /tmp/e2e.log 2>&1
grep -E "\[(setup|chromium)\]|passed|failed" /tmp/e2e.log
```

It takes about a minute, and `/tmp/e2e.log` has the details. It starts its own server on :3100, so the one on :3000 has to stop first: both write to `apps/web/.next`. One worker, because the tests share one account.

On master two of the nine fail, both on color contrast: the marketing page's footer and the empty columns in `/tracker`. The rest have to pass.

## Stop it

```bash
bash .claude/skills/verify/stop.sh
```

Do this before you finish. `check.sh` builds into the same `.next`, which can break a dev server that's still running.

Show the commands you ran with their output, plus the screenshot of any page your change affects.
