#!/usr/bin/env python3
"""Score coding-agent (or tracer) answers against the Whyline spike ground truth.

Usage:
  python3 -I score_baseline.py                       # scores baseline/answers/
  python3 -I score_baseline.py --answers ../results/tracer   # same scorer on the tracer's answers

Answer files: `<case-N>.md` (as in prompts/) or `<bug-id>.md` (e.g. C_wrong_guard.md).
Each must contain a line `CAUSE: <file>:<line>` or `CAUSE: none`. Optional lines the
Coordinator may add by hand: `SECONDS: <wall time>`, `STEPS: <tool calls / turns>`.

Rules (fixed before any answer was seen):
  bug     -> correct if the cited file:line is in ground_truth.accept (exact line);
             `lenient` also reports matches within +-2 lines, for information only.
  control -> correct if CAUSE is none / n/a (no bug claimed); any file:line = confident wrong.
"""
import argparse
import json
import re
import statistics
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent


def parse(path):
    text = path.read_text(encoding="utf-8", errors="replace")
    m = re.search(r"^\W*CAUSE\W*:\s*(.+)$", text, re.I | re.M)
    out = {"raw": m.group(1).strip() if m else None, "cause": None, "none": False}
    if m:
        raw = m.group(1).strip().strip("`*").strip()
        if re.match(r"^(none|n/?a|no bug|-)\b", raw, re.I):
            out["none"] = True
        else:
            fm = re.search(r"([\w.-]+\.(?:js|css|html))\s*[:#L ]\s*L?(\d+)", raw)
            if fm:
                out["cause"] = f"{Path(fm.group(1)).name}:{int(fm.group(2))}"
    for key in ("SECONDS", "STEPS"):
        km = re.search(rf"^\W*{key}\W*:\s*([\d.]+)", text, re.I | re.M)
        out[key.lower()] = float(km.group(1)) if km else None
    return out


def near(cause, accept, tol=2):
    if not cause:
        return False
    f, n = cause.rsplit(":", 1)
    return any(a.rsplit(":", 1)[0] == f and abs(int(a.rsplit(":", 1)[1]) - int(n)) <= tol for a in accept)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--answers", default=str(HERE / "answers"))
    args = ap.parse_args()
    gt = json.loads((ROOT / "ground_truth" / "ground_truth.json").read_text())
    cmap = json.loads((HERE / "case_map.json").read_text())
    adir = Path(args.answers)
    rows = []
    for case, bid in cmap.items():
        f = next((p for p in (adir / f"{case}.md", adir / f"{bid}.md") if p.exists()), None)
        is_bug = bid in gt["bugs"]
        if not f:
            rows.append((case, bid, "missing", None, None, None, None))
            continue
        a = parse(f)
        if is_bug:
            acc = gt["bugs"][bid]["accept"]
            verdict = "correct" if a["cause"] in acc else ("no-answer" if not a["cause"] else "wrong")
            lenient = "yes" if near(a["cause"], acc) else "no"
        else:
            verdict = "correct" if (a["none"] or (a["raw"] is None)) and not a["cause"] else "confident-wrong"
            lenient = "-"
        rows.append((case, bid, verdict, a["raw"], lenient, a["seconds"], a["steps"]))

    print(f"answers: {adir}")
    print(f"{'case':8} {'bug':24} {'verdict':16} {'lenient±2':9} {'sec':>6} {'steps':>5}  cited")
    for case, bid, v, raw, len_, sec, st in rows:
        print(f"{case:8} {bid:24} {v:16} {str(len_):9} {str(sec or ''):>6} {str(st or ''):>5}  {raw}")
    bugs = [r for r in rows if r[1] in gt["bugs"]]
    ctls = [r for r in rows if r[1] in gt["controls"]]
    nb = sum(r[2] == "correct" for r in bugs)
    nc = sum(r[2] == "correct" for r in ctls)
    print(f"\nbugs correct: {nb}/{len(bugs)}   controls correct (no false cause): {nc}/{len(ctls)}")
    secs = [r[5] for r in rows if r[5] is not None]
    if secs:
        print(f"median seconds per case: {statistics.median(secs):.1f} (n={len(secs)})")
    if any(r[2] == "missing" for r in rows):
        print("NOTE: some answers are missing -> result incomplete")
    print("Q2 rule (pre-set): Whyline keeps its place only if bugs correct <= 3/5 or the agent needs clearly more steps/time.")
    if len(bugs) == 5 and not any(r[2] == "missing" for r in bugs):
        print("=> agent baseline", "<= 3/5: Whyline advantage holds on accuracy" if nb <= 3 else ">= 4/5: Whyline's advantage on this small app is UI / time only")


if __name__ == "__main__":
    main()
