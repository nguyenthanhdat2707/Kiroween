#!/usr/bin/env bash
# Run one headless Kiro session as a tracked Orca task, in a visible Orca terminal.
#
# Usage (from the coordinator):
#   [KIRO_TRUST=read,write,shell] scripts/run-kiro-v2.sh launch <run_id> <task_id> <agent|spec> <model> <prompt_file> <output_path> <label>
#     -> opens an Orca tab titled "<label>" that runs this script in "exec" mode and closes when done.
#   scripts/run-kiro.sh exec ... (same arguments; called inside the tab)
#
# <agent|spec>: a custom agent name from .kiro/agents/, or "spec" for Kiro spec mode (default agent, --mode spec).
# What it guarantees:
#   - Orca task goes ready -> completed/failed, always with --run and --from <coordinator> (a plain terminal has no bound Run);
#     every task-update result is logged; a failed update prints TASK_UPDATE_FAILED.
#   - One record per run appended to docs/evidence/runs.jsonl (agent, model, prompt file, output, exit, times).
#   - Raw stdout/stderr in docs/evidence/raw/kiro/<label>-<ts>.{out,err} (git-ignored).
#   - A status line "<label> EXIT <rc>" in docs/evidence/raw/kiro/<label>.status for completion watches.
set -u
ROOT=/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen
ORCA=/home/tdat/.config/orca/linux-orca-cli-shim/orca
# Task updates must come from the Run owner (Orca returns consumer_fenced otherwise).
COORD=${ORCA_COORDINATOR:-term_8e6178c3-ba9a-49ca-a333-8e1fa20acbb4}  # current coordinator tab; launch passes it to the exec tab
MODE=${1:?mode launch|exec}; shift
RUN=${1:?run_id}; TASK=${2:?task_id}; AGENT=${3:?agent|spec}; MODEL=${4:?model}; PROMPT=${5:?prompt file}; OUTPUT=${6:?output path}; LABEL=${7:?label}
cd "$ROOT" || exit 2
[ -f "$PROMPT" ] || { echo "prompt file not found: $PROMPT"; exit 2; }

if [ "$MODE" = launch ]; then
  q() { printf '%q ' "$@"; }
  "$ORCA" terminal create --worktree current --title "$LABEL" \
    --command "ORCA_COORDINATOR=$(q "$COORD") KIRO_TRUST=$(q "${KIRO_TRUST:-read,write,web}") bash $(q scripts/run-kiro-v2.sh exec "$RUN" "$TASK" "$AGENT" "$MODEL" "$PROMPT" "$OUTPUT" "$LABEL"); exit" --json \
    | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d["result"]["terminal"]["handle"] if d.get("ok") else d)'
  exit $?
fi

RAW=docs/evidence/raw/kiro; mkdir -p "$RAW"
TS=$(date +%Y%m%dT%H%M%S); SAFE=$(printf '%s' "$LABEL" | tr -c 'A-Za-z0-9._-' '_')
UPD="$RAW/$SAFE.taskupdate.log"
upd() { # status result
  if "$ORCA" orchestration task-update --run "$RUN" --from "$COORD" --id "$TASK" --status "$1" --result "$2" --json >>"$UPD" 2>&1 \
     && tail -n 1 "$UPD" | grep -q '"ok":true'; then :; else echo "TASK_UPDATE_FAILED ($1)" | tee -a "$UPD"; fi
}

# Orca refuses "dispatched" without a real worker Dispatch, so the task stays "ready" while Kiro runs.
START=$(date -Iseconds)
echo "== $LABEL · Kiro $AGENT · $MODEL · $START =="
echo "   prompt: $PROMPT"
echo "   output: $OUTPUT"
P="Follow the instructions in $PROMPT exactly. Write every file your task lists (its Owns: paths); $OUTPUT is only where the coordinator will look first, it does not limit your scope."
if [ "$AGENT" = spec ]; then
  kiro-cli chat --v3 --no-interactive --trust-workspace --mode spec --model "$MODEL" --trust-tools=read,write "$P" \
    --output-format stream-json >"$RAW/$SAFE-$TS.out" 2>"$RAW/$SAFE-$TS.err"
else
  kiro-cli chat --v3 --no-interactive --trust-workspace --agent "$AGENT" --model "$MODEL" --trust-tools="${KIRO_TRUST:-read,write,web}" "$P" \
    >"$RAW/$SAFE-$TS.out" 2>"$RAW/$SAFE-$TS.err"
fi
RC=$?; END=$(date -Iseconds)
if [ $RC -eq 0 ]; then upd completed "$OUTPUT (exit 0)"; else upd failed "exit $RC; see $RAW/$SAFE-$TS.err"; fi
python3 - "$LABEL" "$AGENT" "$MODEL" "$PROMPT" "$OUTPUT" "$RUN" "$TASK" "$START" "$END" "$RC" <<'PY'
import json, sys, os
k = ["label", "agent", "model", "prompt", "output", "run", "task", "start", "end", "exit"]
rec = dict(zip(k, sys.argv[1:])); rec["exit"] = int(rec["exit"]); rec["tool"] = "kiro-cli"
rec["output_exists"] = os.path.exists(rec["output"])
with open("docs/evidence/runs.jsonl", "a") as f: f.write(json.dumps(rec, ensure_ascii=False) + "\n")
PY
echo "$LABEL EXIT $RC $END" | tee "$RAW/$SAFE.status"
