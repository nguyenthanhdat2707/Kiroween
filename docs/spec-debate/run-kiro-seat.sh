#!/usr/bin/env bash
# usage: run-kiro-seat.sh <seat-letter> <agent> <round>
cd /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen || exit 1
S=$1; A=$2; R=$3; L=docs/evidence/raw/spec/seat-$S-round$R
if [ "$R" = 1 ]; then P="Do Round 1 only, as seat ${S^^}: read docs/spec-debate/RULES.md and docs/spec-debate/seat-$S/TASK.md, then write docs/spec-debate/seat-$S/round1.md. Do not read other seats' folders."
else P="Do Round 2 only, as seat ${S^^}: read docs/spec-debate/RULES.md, your docs/spec-debate/seat-$S/round1.md and all other docs/spec-debate/seat-*/round1.md, then write docs/spec-debate/seat-$S/round2.md."; fi
echo "== seat $S / $A / round $R $(date +%T) =="
kiro-cli chat --v3 --no-interactive --trust-workspace --agent "$A" --trust-tools=read,write,web "$P" > "$L.txt" 2> "$L.err"
echo "SEAT_${S}_R${R}_EXIT $? $(date +%T)" | tee -a docs/evidence/raw/spec/debate.status
