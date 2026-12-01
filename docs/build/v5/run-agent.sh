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
  t4) P="$(cat docs/build/prompts/v5-tests-fix2.md)"
      timeout 15m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-haiku-5.5 --trust-tools=read,write,shell "$P" ;;
  verify2) P="Read-only verification. Do not edit files, do not run installs or builds. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config, .env files; do not print environment variables. Your previous verification is docs/build/v5/out-verify.md. The fixes are in the latest commit (git show HEAD -- apps/web/src packages/vj-vision/src); decided behaviour docs/spec-debate/v5/DECISION.md (§2 and §7 updated). For your new findings N1-N4 and the partly-fixed Codex #1 and #9 and agy #1, #3, #6: fixed | partly | not fixed | accepted by DECISION (say why), with file:line evidence. Then any NEW defect these changes introduced (block|concern|nit, file:line, trigger, consequence), at most 6. End with a one-paragraph owner-demo verdict."
      timeout 15m codex exec --sandbox read-only -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  t5) P="$(cat docs/build/prompts/v5-tests-guide.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  t6) P="$(cat docs/build/prompts/v5-tests-guide2.md)"
      timeout 10m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-haiku-5.5 --trust-tools=read,write,shell "$P" ;;
  shapes) P="$(cat docs/build/prompts/v5-codex-shapes.md)"
      timeout 45m codex exec --sandbox workspace-write -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  t7) P="$(cat docs/build/prompts/v5-tests-hold.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  t8) P="$(cat docs/build/prompts/v5-tests-shapes.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  rshapes) P="$(cat docs/build/prompts/v5-review-shapes.md)"
      timeout 20m codex exec --sandbox read-only -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  t9) P="$(cat docs/build/prompts/v5-tests-hold2.md)"
      timeout 10m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-haiku-5.5 --trust-tools=read,write,shell "$P" ;;
  aguide) P="$(cat docs/build/prompts/v5-agy-guide.md)"
      timeout 20m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --dangerously-skip-permissions --print-timeout 20m ;;
  agy6a) P="$(cat docs/build/prompts/v6-agy-eyes-eraser.md)"
      timeout 45m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --dangerously-skip-permissions --print-timeout 45m ;;
  t10) P="$(cat docs/build/prompts/v6-tests.md)"
      timeout 25m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  agyrev6) P="$(cat docs/build/prompts/v6-agy-review.md)"
      timeout 20m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --mode plan --dangerously-skip-permissions --print-timeout 20m ;;
  agyvoice) P="$(cat docs/build/prompts/v6-agy-voice.md)"
      timeout 60m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --dangerously-skip-permissions --print-timeout 60m ;;
  t11) P="$(cat docs/build/prompts/v6-tests-voice.md)"
      timeout 30m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  agyrevvoice) P="$(cat docs/build/prompts/v6-agy-review-voice.md)"
      timeout 20m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --mode plan --dangerously-skip-permissions --print-timeout 20m ;;
  agyvfix) P="$(cat docs/build/prompts/v6-agy-voice-fix.md)"
      timeout 50m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --dangerously-skip-permissions --print-timeout 50m ;;
  agyui) P="$(cat docs/build/prompts/v6-agy-ui.md)"
      timeout 50m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --dangerously-skip-permissions --print-timeout 50m ;;
  t12) P="$(cat docs/build/prompts/v6-tests-gate.md)"
      timeout 10m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-haiku-5.5 --trust-tools=read,write,shell "$P" ;;
  agyvver) P="$(cat docs/build/prompts/v6-agy-verify-voice.md)"
      timeout 20m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --mode plan --dangerously-skip-permissions --print-timeout 20m ;;
  agyvfix2) P="$(cat docs/build/prompts/v6-agy-voice-fix2.md)"
      timeout 40m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --dangerously-skip-permissions --print-timeout 40m ;;
  t13) P="$(cat docs/build/prompts/v6-tests-eyes2.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  t14) P="$(cat docs/build/prompts/v6-tests-eyes3.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  cxassist) P="$(cat docs/build/prompts/v6-codex-assist.md)"
      timeout 60m codex exec --sandbox workspace-write -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  cxguide) P="$(cat docs/build/prompts/v6-codex-guide-card.md)"
      timeout 50m codex exec --sandbox workspace-write -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  krev) P="$(cat docs/build/prompts/v6-kiro-review-assist.md)"
      timeout 20m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-code-review --model claude-sonnet-5.5 --trust-tools=read,shell "$P" ;;
  t15) P="$(cat docs/build/prompts/v6-tests-assist.md)"
      timeout 30m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  cxfix) P="$(cat docs/build/prompts/v6-codex-fix-krev.md)"
      timeout 40m codex exec --sandbox workspace-write -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  t16) P="$(cat docs/build/prompts/v6-tests-final.md)"
      timeout 25m kiro-cli chat --no-interactive --trust-workspace --agent-engine v3 --agent vj-test-builder --model claude-sonnet-5.5 --trust-tools=read,write,shell "$P" ;;
  verify) P="$(cat docs/build/prompts/v5-codex-verify.md)"
      timeout 20m codex exec --sandbox read-only -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  codex) P="$(cat docs/build/prompts/v5-codex-review.md)"
      timeout 20m codex exec --sandbox read-only -c model_reasoning_effort=high -o "$OUT.final" "$P" ;;
  agy) P="$(cat docs/build/prompts/v5-agy-flows.md)"
      timeout 20m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --mode plan --dangerously-skip-permissions --print-timeout 20m ;;
esac 2> >(tee "$D/err-$NAME.log" >&2) | tee "$OUT"
RC=${PIPESTATUS[0]}
[ -s "$OUT.final" ] && mv "$OUT.final" "$OUT"
echo "$RC" > "$D/done-$NAME"
echo "== $NAME done · $(date +%T) · exit $RC =="
