#!/bin/bash
# Starts the app on :3000 with test data only: a local Postgres, a stand-in for
# Supabase Auth, and the app's own mock route in place of Claude. Run it again
# to start over with a fresh database. stop.sh stops it.
cd "$(dirname "$0")/../../.." || exit 1
. .claude/skills/verify/env.sh
bash .claude/skills/verify/stop.sh
set -e

service postgresql start > /dev/null
su postgres -c "psql -q -v ON_ERROR_STOP=1" <<'SQL'
set client_min_messages = warning;
drop database if exists jobcopilot_verify with (force);
drop role if exists jobcopilot;
create role jobcopilot login password 'test';
create database jobcopilot_verify owner jobcopilot;
do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
grant anon, authenticated to jobcopilot;
SQL

# What a Supabase project has before the schema is pushed.
psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 <<'SQL'
create schema auth;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create function auth.role() returns text language sql stable as
  $$ select current_user::text $$;
grant usage on schema auth to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
SQL
(cd packages/db && pnpm exec prisma db push --skip-generate > /dev/null)
psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -c "set client_min_messages = warning" -f packages/db/supabase/policies.sql

# The trigger in policies.sql adds the matching rows to public.users and profiles.
psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 <<'SQL'
insert into auth.users (id, email) values ('00000000-0000-4000-8000-000000000001', 'e2e@jobcopilot.test');
insert into job_postings (id, source_url, source_ats, company, title, location) values
  ('00000000-0000-4000-8000-0000000000a1', 'https://example.com/a', 'manual', 'Acme', 'Frontend Engineer', 'Remote'),
  ('00000000-0000-4000-8000-0000000000a2', 'https://example.com/b', 'lever', 'Globex', 'Data Engineer', 'New York, NY');
insert into applications (id, user_id, job_posting_id, status) values
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a1', 'wishlist'),
  ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-0000000000a2', 'applied');
SQL

node .claude/skills/verify/supabase-auth.mjs > /tmp/jobcopilot-auth.log 2>&1 &
(cd apps/web && exec pnpm exec next dev --port 3000) > /tmp/jobcopilot-dev.log 2>&1 &
for _ in $(seq 60); do curl -sf -o /dev/null http://localhost:3000/login && break; sleep 1; done
curl -sf -o /dev/null http://localhost:3000/login || { tail -n 30 /tmp/jobcopilot-dev.log; exit 1; }
echo "The app is on http://localhost:3000. Its log is /tmp/jobcopilot-dev.log."
