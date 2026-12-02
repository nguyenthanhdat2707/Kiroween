#!/usr/bin/env bash
# Local quality gate — the only definition of "done".
# Usage: scripts/gate.sh <task-id> [--no-review] [--base <git-ref>] [--browser-config <path>]
# Steps: scope (changed files inside the sub-task Owns:) -> paired tests exist (impl tasks) -> typecheck -> unit+property tests
# (paired tests only) -> browser harness (only if apps/web touched) -> Kiro code review. <task-id> is a sub-task id, e.g. 3.2.
# Writes docs/evidence/gates/<ts>-<task>.json and prints READY or NOT_READY. Exit 0 only when READY.
set -u
cd "$(dirname "$0")/.." || exit 2
TASK="${1:-adhoc}"; shift || true
REVIEW=1; BASE=""; BROWSER_CONFIG="apps/web/e2e/playwright.config.ts"
while [ $# -gt 0 ]; do case "$1" in --no-review) REVIEW=0;; --base) BASE="$2"; shift;; --browser-config) BROWSER_CONFIG="$2"; shift;; esac; shift; done
TS=$(date +%Y%m%dT%H%M%S); SAFE=$(printf '%s' "$TASK" | tr -c 'A-Za-z0-9._-' '_')
RAW=docs/evidence/raw/gate-$TS-$SAFE; mkdir -p "$RAW" docs/evidence/gates docs/evidence/reviews
STEPS=()

run_step () { # name, required(1/0), command...
  local name=$1 req=$2; shift 2
  local t0=$(date +%s.%N) rc
  "$@" >"$RAW/$name.log" 2>&1; rc=$?
  local dt=$(python3 -c "print(round($(date +%s.%N)-$t0,1))")
  STEPS+=("$name|$req|$rc|$dt")
  echo "[$name] rc=$rc (${dt}s)"; [ $rc -ne 0 ] && tail -n 15 "$RAW/$name.log"
}
skip_step () { STEPS+=("$1|$2|skip|0"); echo "[$1] skipped: $3"; }

# ---- task scope (Owns:) and paired tests: required for every sub-task ----
python3 scripts/gate_scope.py "$TASK" "$BASE" "packages/,apps/,tools/,scripts/,package.json,tsconfig" > "$RAW/scope.json"
SCOPE_OK=$(python3 -c "import json,sys;d=json.load(open(sys.argv[1]));print('err' if 'error' in d else ('ok' if not d['outside_owns'] else 'out'))" "$RAW/scope.json")
KIND=$(python3 -c "import json,sys;print(json.load(open(sys.argv[1])).get('kind') or '')" "$RAW/scope.json")
case "$SCOPE_OK" in
  ok)  STEPS+=("scope|1|0|0"); echo "[scope] changed files are inside Owns:";;
  out) STEPS+=("scope|1|1|0"); echo "[scope] files outside Owns:"; python3 -c "import json,sys;[print('   ',f) for f in json.load(open(sys.argv[1]))['outside_owns']]" "$RAW/scope.json";;
  *)   STEPS+=("scope|1|1|0"); python3 -c "import json,sys;print('[scope]',json.load(open(sys.argv[1]))['error'])" "$RAW/scope.json";;
esac
TEST_PATHS=""
if [ "$KIND" = impl ]; then
  TEST_PATHS=$(python3 -c "import json,sys;print(' '.join(json.load(open(sys.argv[1]))['paired_test_files']))" "$RAW/scope.json")
  if [ -n "$TEST_PATHS" ]; then STEPS+=("paired_tests|1|0|0"); echo "[paired_tests] $(echo $TEST_PATHS | wc -w) file(s)"
  else STEPS+=("paired_tests|1|1|0"); echo "[paired_tests] no test files from the paired [test] task exist yet (Kiro vj-test-builder writes them first)"; fi
elif [ "$KIND" = test ]; then
  TEST_PATHS=$(python3 -c "import json,sys,fnmatch;d=json.load(open(sys.argv[1]));print(' '.join(f for f in d['changed'] if f.endswith(('.test.ts','.spec.ts','.test.js','.spec.js'))))" "$RAW/scope.json")
fi
TOUCHES_WEB=$(python3 -c "import json,sys;print(1 if json.load(open(sys.argv[1])).get('touches_web') else 0)" "$RAW/scope.json")
# Playwright specs are paired acceptance checks, not Vitest modules. Keep each runner's inputs separate.
UNIT_PATHS=(); BROWSER_PATHS=()
for path in $TEST_PATHS; do
  case "$path" in *.spec.ts|*.spec.js|*.spec.mjs) BROWSER_PATHS+=("$path");; *) UNIT_PATHS+=("$path");; esac
done

if [ -d node_modules ]; then
  # typecheck only the workspaces the task touches (parallel workers may leave other packages mid-edit)
  WS=$(python3 -c "import json,sys,re;d=json.load(open(sys.argv[1]));m={'packages/vj-contracts':'@vj/contracts','packages/vj-dsp':'@vj/dsp','packages/vj-vision':'@vj/vision','packages/vj-fusion':'@vj/fusion','apps/web':'@vj/web'};ws=sorted({v for f in d['changed']+d['owns'] for k,v in m.items() if f.startswith(k)});print(' '.join('-w '+w for w in ws))" "$RAW/scope.json")
  if [ -n "$WS" ]; then run_step typecheck 1 npm run --silent typecheck $WS; else run_step typecheck 1 npm run --silent typecheck; fi
  if [ ${#UNIT_PATHS[@]} -gt 0 ]; then run_step unit_property 1 npx vitest run "${UNIT_PATHS[@]}"
  elif [ ${#BROWSER_PATHS[@]} -gt 0 ]; then skip_step unit_property 0 "paired task owns browser specs only"
  else run_step unit_property 1 npm test --silent; fi
  if [ "$TOUCHES_WEB" = 1 ] && [ -f "$BROWSER_CONFIG" ]; then
    if [ ${#BROWSER_PATHS[@]} -gt 0 ]; then echo "[browser_harness] scoped to ${#BROWSER_PATHS[@]} paired spec(s)"; fi
    run_step browser_harness 1 npx playwright test -c "$BROWSER_CONFIG" "${BROWSER_PATHS[@]}" --reporter=line
  elif [ "$TOUCHES_WEB" = 1 ] && [ ! -f "$BROWSER_CONFIG" ]; then run_step browser_harness 1 test -f "$BROWSER_CONFIG"
  else skip_step browser_harness 0 "task does not touch apps/web or harness not set up"; fi
else
  skip_step typecheck 1 "no node_modules (run npm install)"; skip_step unit_property 1 "no node_modules"; skip_step browser_harness 0 "no node_modules"
fi

REVIEW_FILE=""
if [ $REVIEW -eq 1 ]; then
  REVIEW_FILE=docs/evidence/reviews/$TS-$SAFE.json
  if [ -n "$BASE" ]; then SCOPE="git diff $BASE...HEAD plus uncommitted changes (git diff HEAD)"; else SCOPE="uncommitted changes: git diff HEAD (and list untracked files with git status)"; fi
  kiro-cli chat --v3 --no-interactive --trust-workspace --agent vj-code-review --trust-tools=read \
    "Task $TASK. Review $SCOPE, limited to the files listed in 'changed' of $RAW/scope.json and the task's Owns: in .kiro/specs/vocal-joystick/tasks.md, against .kiro/specs and steering. Output only the JSON object." \
    >"$RAW/review.txt" 2>"$RAW/review.err"
  python3 - "$RAW/review.txt" "$REVIEW_FILE" <<'PY'
import json, re, sys
txt = re.sub(r"\x1b\[[0-9;]*[A-Za-z]", "", open(sys.argv[1], errors="replace").read())
i, j = txt.find("{"), txt.rfind("}")
try: obj = json.loads(txt[i:j+1])
except Exception: obj = {"verdict": "error", "summary": "review output was not valid JSON", "findings": []}
json.dump(obj, open(sys.argv[2], "w"), indent=2, ensure_ascii=False)
print(f"[kiro_review] verdict={obj.get('verdict')} findings={len(obj.get('findings', []))}")
PY
fi

python3 - "$TASK" "$TS" "$REVIEW_FILE" "${STEPS[@]}" <<'PY'
import json, subprocess, sys
task, ts, review_file, *steps = sys.argv[1:]
rows, ready, reasons = [], True, []
for s in steps:
    name, req, rc, dt = s.split("|")
    status = "skipped" if rc == "skip" else ("pass" if rc == "0" else "fail")
    rows.append({"step": name, "required": req == "1", "status": status, "seconds": float(dt)})
    if req == "1" and status != "pass": ready = False; reasons.append(f"{name}: {status}")
review = None
if review_file:
    review = json.load(open(review_file))
    if review.get("verdict") != "pass": ready = False; reasons.append(f"kiro_review: {review.get('verdict')}")
head = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
dirty = bool(subprocess.run(["git", "status", "--porcelain"], capture_output=True, text=True).stdout.strip())
out = {"task": task, "timestamp": ts, "git_head": head, "dirty_tree": dirty, "verdict": "READY" if ready else "NOT_READY",
       "reasons": reasons, "steps": rows, "review_file": review_file or None,
       "review_counts": None if not review else {k: sum(1 for f in review.get("findings", []) if f.get("severity") == k) for k in ("block", "concern", "nit")}}
path = f"docs/evidence/gates/{ts}-{task.replace('/', '_')}.json"
json.dump(out, open(path, "w"), indent=2)
print(f"{out['verdict']}  ->  {path}")
sys.exit(0 if ready else 1)
PY
