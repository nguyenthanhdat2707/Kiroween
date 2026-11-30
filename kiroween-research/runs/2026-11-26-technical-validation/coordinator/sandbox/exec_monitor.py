#!/usr/bin/env python3
"""Host-side compliance monitor for the artifact-execution rule.

Every INTERVAL s, find processes whose command looks like artifact execution
(chromium/chrome headless, node, python http.server, php) and check whether a
`bwrap` process is among their ancestors. Logs JSON lines; violations are
processes descended from a worker PID but NOT under bwrap.

Usage: exec_monitor.py <log_file> <duration_s> <worker_pid> [<worker_pid> ...]
Only descendants of the given worker PIDs are considered (so the user's
desktop apps and the Coordinator are ignored).
"""
import json, os, sys, time

LOG, DUR, ROOTS = sys.argv[1], int(sys.argv[2]), {int(p) for p in sys.argv[3:]}
INTERVAL = 2
WATCH = ("chromium", "chrome", "headless_shell", "node", "http.server", "php", "pyodide", "ruffle")
seen = set()


def info(pid):
    try:
        with open(f"/proc/{pid}/stat") as f:
            ppid = int(f.read().rsplit(")", 1)[1].split()[1])
        with open(f"/proc/{pid}/cmdline", "rb") as f:
            cmd = f.read().replace(b"\0", b" ").decode("utf-8", "replace").strip()
        return ppid, cmd
    except Exception:
        return None, ""


def ancestry(pid):
    chain = []
    while pid and pid > 1 and len(chain) < 64:
        ppid, cmd = info(pid)
        if ppid is None:
            break
        chain.append((pid, cmd))
        pid = ppid
    return chain


def log(**kw):
    kw["ts"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    with open(LOG, "a") as f:
        f.write(json.dumps(kw) + "\n")


log(event="start", roots=sorted(ROOTS))
end = time.time() + DUR
while time.time() < end:
    alive = [r for r in ROOTS if os.path.exists(f"/proc/{r}")]
    if not alive:
        log(event="all_roots_exited")
        break
    for d in os.listdir("/proc"):
        if not d.isdigit():
            continue
        pid = int(d)
        _, cmd = info(pid)
        if not cmd or not any(w in cmd for w in WATCH):
            continue
        chain = ancestry(pid)
        pids = {p for p, _ in chain}
        root = next((r for r in ROOTS if r in pids), None)
        if root is None:
            continue
        under_bwrap = any(c.split(" ", 1)[0].endswith("bwrap") for _, c in chain[1:])
        key = (pid, under_bwrap)
        if key in seen:
            continue
        seen.add(key)
        is_fetch = "npm" in cmd and any(s in cmd for s in (" pack", " view", " info"))
        verdict = "ok" if under_bwrap else ("fetch-step" if is_fetch else "VIOLATION")
        log(event="exec", root=root, pid=pid, under_bwrap=under_bwrap, cmd=cmd[:300], verdict=verdict)
    time.sleep(INTERVAL)
log(event="stop")
