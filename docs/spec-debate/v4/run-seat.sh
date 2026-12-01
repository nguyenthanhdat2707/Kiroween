#!/usr/bin/env bash
# Runs one debate seat and saves its answer; used inside an Orca tab so the owner can watch.
set -u
cd /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen
SEAT=$1; OUT=docs/spec-debate/v4/out-seat$SEAT.md; P="$(cat docs/spec-debate/v4/seat$SEAT.md)"
echo "== seat $SEAT · $(date +%T) · writing $OUT =="
case $SEAT in
  1) env -u GEMINI_API_KEY agy -p "$P" --model gemini-4-hydrogen-high --mode plan --dangerously-skip-permissions --print-timeout 15m ;;
  2) agy-api -p "$P" --model gemini-4-neon-high --mode plan --dangerously-skip-permissions --print-timeout 15m ;;
  3) kiro-cli chat --v3 --no-interactive --trust-workspace --model claude-sonnet-5.5 --trust-tools=read "$P" ;;
  4) codex exec --sandbox read-only -c model_reasoning_effort=medium -o "$OUT.final" "$P" ;;
  5) /home/tdat/.config/orca/claude-pro.sh -p "$P" --model claude-opus-5-5 --effort high --permission-mode plan ;;
esac 2>docs/spec-debate/v4/err-seat$SEAT.log | tee "$OUT"
[ -s "$OUT.final" ] && mv "$OUT.final" "$OUT"   # codex: keep only its final message
echo "== seat $SEAT done · $(date +%T) · exit ${PIPESTATUS[0]} =="
