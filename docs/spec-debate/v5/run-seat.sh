#!/usr/bin/env bash
# Runs one debate v5 seat and saves its answer; used inside an Orca tab so the owner can watch.
set -u
cd /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen
D=docs/spec-debate/v5; SEAT=$1; OUT=$D/out-seat$SEAT.md; P="$(cat $D/seat${SEAT%c}.md)"
rm -f "$D/done-seat$SEAT"
echo "== seat $SEAT · $(date +%T) · writing $OUT =="
case $SEAT in
  1) timeout 15m env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --mode plan --dangerously-skip-permissions --print-timeout 15m ;;
  2) timeout 15m kiro-cli chat --v3 --no-interactive --trust-workspace --model claude-opus-5.5 --trust-tools=read "$P" ;;
  3) timeout 15m kiro-cli chat --v3 --no-interactive --trust-workspace --model claude-sonnet-5.5 --trust-tools=read "$P" ;;
  4) timeout 15m codex exec --sandbox read-only -c model_reasoning_effort=medium -o "$OUT.final" "$P" ;;
  4c) timeout 15m /home/tdat/.config/orca/claude-pro.sh -p "$P" --model claude-sonnet-5-5 --permission-mode plan ;;
  5) timeout 20m /home/tdat/.config/orca/claude-pro.sh -p "$P" --model claude-opus-5-5 --effort high --allowedTools Read Grep Glob ;;
esac 2>$D/err-seat$SEAT.log | tee "$OUT"
RC=${PIPESTATUS[0]}
[ -s "$OUT.final" ] && mv "$OUT.final" "$OUT"   # codex: keep only its final message
echo "$RC" > "$D/done-seat$SEAT"
echo "== seat $SEAT done · $(date +%T) · exit $RC =="
