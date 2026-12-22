#!/bin/bash
# Every check a change has to pass before it can merge. CI runs this on each PR,
# and .claude/hooks/on-stop.sh runs it whenever Claude finishes a turn in a cloud
# session, so keep it fast. Turbo skips a step when nothing it reads has changed.
#
# Left out: the Playwright suite, which needs a database and Supabase Auth (the
# verify skill runs it against stand-ins), and the prompt eval, which calls the
# paid Claude API.
cd "$(dirname "$0")/.." || exit 1
export NO_COLOR=1 NEXT_TELEMETRY_DISABLED=1 TURBO_TELEMETRY_DISABLED=1

# The build prerenders pages that create a Supabase client. It never connects, so
# made-up values do. They win over the ones in a real .env.local.
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_ANON_KEY=test

failed=()
check() {
  echo "== $1"
  "${@:2}" || failed+=("$1")
}
turbo() { pnpm exec turbo run "$1" --continue --output-logs=errors-only --log-prefix=none; }

check "dependencies" pnpm install --frozen-lockfile
check "lint" turbo lint
check "types" turbo typecheck
check "tests" turbo test
check "build" turbo build

echo
if [ ${#failed[@]} -gt 0 ]; then
  echo "FAILED:"
  printf '  %s\n' "${failed[@]}"
  exit 1
fi
echo "All checks passed."
