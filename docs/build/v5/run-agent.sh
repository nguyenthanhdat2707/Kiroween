#!/usr/bin/env bash
# Runs one v5 test/review agent in an Orca tab and saves its stdout; writes docs/build/v5/done-<name> with the exit code.
set -u
cd /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen
NAME=$1; D=docs/build/v5; OUT=$D/out-$NAME.md; rm -f "$D/done-$NAME"
echo "== $NAME · $(date +%T) =="
case $NAME in
  t1) P="$(cat docs/build/prompts/v5-tests-update.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  t2) P="$(cat docs/build/prompts/v5-tests-new.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  t3) P="$(cat docs/build/prompts/v5-tests-fix.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  verify) P="$(cat docs/build/prompts/v5-codex-verify.md)"
      timeout 20m codex exec --sandbox read-only -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  codex) P="$(cat docs/build/prompts/v5-codex-review.md)"
      timeout 20m codex exec --sandbox read-only -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  agy) P="$(cat docs/build/prompts/v5-agy-flows.md)"
      timeout 20m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --mode plan --dangerously-skip-permissions --print-timeout 20m ;;
esac 2>$D/err-$NAME.log | tee "$OUT"
RC=${PIPESTATUS[0]}
[ -s "$OUT.final" ] && mv "$OUT.final" "$OUT"
echo "$RC" > "$D/done-$NAME"
echo "== $NAME done · $(date +%T) · exit $RC =="
