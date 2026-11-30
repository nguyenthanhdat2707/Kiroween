#!/usr/bin/env bash
# Kiro SubagentStop hook (fires when spec-task-execution finishes a task): run unit/property tests
# and record the result in the evidence ledger. Never blocks; the authoritative gate is scripts/gate.sh.
cd "$(dirname "$0")/../.." || exit 0
payload=$(cat)
if [ -d node_modules ]; then
  if npm test --silent >/tmp/vj-subagent-test.$$ 2>&1; then res=tests-pass; else res=tests-fail; fi
  tail -n 20 /tmp/vj-subagent-test.$$; rm -f /tmp/vj-subagent-test.$$
else
  res=tests-skipped-no-install
fi
printf '%s' "$payload" | python3 scripts/hooks/ledger.py SubagentStop "$res"
