#!/usr/bin/env python3
"""Codex baseline for the Whyline spike.

One fresh non-interactive `codex exec` session per case, read-only sandbox,
cwd = isolated copy of the app (ground truth is not reachable from it).
"""
import re
import subprocess
import time
from pathlib import Path

SP = Path("/tmp/claude-1000/-home-tdat-Documents-Learn-Infrastructure-Hackathon-Kiroqeen/b4da7940-4b7f-4799-be7e-92bbcf680a1c/scratchpad")
W = Path("/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/whyline")
APP = SP / "wl-app"
OUT = SP / "wl-run"

with open(OUT / "timing.txt", "w") as log:
    for n in range(1, 8):
        p = (W / "baseline" / "prompts" / f"case-{n}.md").read_text()
        p = p.replace("{{APP_DIR}}", str(APP))
        p = re.sub(r"\(default: `[^`]*`\)", "", p)
        t0 = time.time()
        r = subprocess.run(
            ["codex", "exec", "-m", "gpt-6.2-sol", "-c", "model_reasoning_effort=medium",
             "--sandbox", "read-only", "--skip-git-repo-check", "-C", str(APP), p],
            capture_output=True, text=True, timeout=900)
        dt = time.time() - t0
        (OUT / f"raw-case-{n}.txt").write_text(r.stdout + "\n--- STDERR ---\n" + r.stderr)
        log.write(f"case-{n} exit {r.returncode} secs {dt:.1f}\n")
        log.flush()
    log.write("DONE\n")
