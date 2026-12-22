# Test values only. Source this before any command that touches the app or the
# database. They win over a real .env, so nothing here reaches the real project.
export DATABASE_URL=postgresql://jobcopilot:test@127.0.0.1:5432/jobcopilot_verify
export DIRECT_URL=$DATABASE_URL
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
export NEXT_PUBLIC_SUPABASE_ANON_KEY=test SUPABASE_SERVICE_ROLE_KEY=test
export AUTH_ALLOWED_EMAILS=e2e@jobcopilot.test E2E_PASSWORD=local-test-only
export ANTHROPIC_API_KEY=test ANTHROPIC_BASE_URL=http://localhost:3000/api/test-mock/anthropic-mock
export NEXT_TELEMETRY_DISABLED=1
