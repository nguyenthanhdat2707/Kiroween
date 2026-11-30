#!/usr/bin/env python3
"""Task scoping for scripts/gate.sh.

Reads .kiro/specs/vocal-joystick/tasks.md and, for one sub-task id (e.g. "3.2"):
  * expands its `Owns:` globs (brace sets and ** supported),
  * finds its kind ([impl]/[test]) and its `Paired:` test sub-task,
  * lists changed files (git diff HEAD + untracked) and flags any outside Owns,
  * lists existing test files owned by the paired task.
Prints one JSON object. Exit code 0 always; gate.sh decides the verdict.
"""
import fnmatch, json, re, subprocess, sys, glob, os

TASKS = ".kiro/specs/vocal-joystick/tasks.md"
GENERATED_OK = ("docs/evidence/", "package-lock.json")  # gate/review outputs may change in any task


def expand_braces(p):
    m = re.search(r"\{([^{}]*)\}", p)
    if not m:
        return [p]
    out = []
    for alt in m.group(1).split(","):
        out += expand_braces(p[:m.start()] + alt + p[m.end():])
    return out


def parse_tasks(text):
    tasks, cur = {}, None
    for line in text.splitlines():
        m = re.match(r"\s*- \[[ xX~-]\]\*?\s+(\d+(?:\.\d+)?)\.?\s+(.*)", line)
        if m:
            cur = m.group(1)
            title = m.group(2)
            kind = "test" if "[test]" in title else ("impl" if "[impl]" in title else None)
            tasks[cur] = {"id": cur, "title": title.strip(), "kind": kind, "owns": [], "paired": None}
            continue
        if cur is None:
            continue
        o = re.match(r"\s*- Owns:\s*(.*)", line)
        if o:
            for g in re.findall(r"`([^`]+)`", o.group(1)):
                tasks[cur]["owns"] += expand_braces(g)
        pm = re.search(r"Paired:\s*(\d+\.\d+)", line)
        if pm:
            tasks[cur]["paired"] = pm.group(1)
        pw = re.search(r"pairs with task (\d+)", tasks[cur]["title"])
        if pw and not tasks[cur]["paired"]:
            tasks[cur]["paired_impl"] = pw.group(1)
    return tasks


def owned(path, patterns):
    for p in patterns:
        if p.endswith("/") and path.startswith(p):
            return True
        if fnmatch.fnmatch(path, p) or fnmatch.fnmatch(path, p.replace("/**", "/*")) or path == p:
            return True
        if p.endswith("/**") and path.startswith(p[:-3] + "/"):
            return True
    return False


def changed_files(base):
    # With --base: judge only the committed range base..HEAD (parallel workers may have
    # uncommitted files of other tasks in the same tree). Without: working tree + untracked.
    if base:
        out = subprocess.run(["git", "diff", "--name-only", base, os.environ.get("GATE_HEAD", "HEAD")], capture_output=True, text=True).stdout
        return sorted(set(out.split()))
    files = set(subprocess.run(["git", "diff", "--name-only", "HEAD"], capture_output=True, text=True).stdout.split())
    files |= set(subprocess.run(["git", "ls-files", "--others", "--exclude-standard"], capture_output=True, text=True).stdout.split())
    return sorted(files)


def main():
    task_id = sys.argv[1]
    base = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else None
    restrict = sys.argv[3].split(",") if len(sys.argv) > 3 and sys.argv[3] else None
    tasks = parse_tasks(open(TASKS).read())
    t = tasks.get(task_id)
    if not t or not t["owns"]:
        print(json.dumps({"task": task_id, "error": "task not found or has no Owns: line (use a sub-task id such as 3.2)"}))
        return
    files = changed_files(base)
    if restrict:  # only judge files under these roots (product code), ignore unrelated research/doc edits
        files = [f for f in files if any(f.startswith(r) for r in restrict)]
    outside = [f for f in files if not owned(f, t["owns"]) and not f.startswith(GENERATED_OK)]
    paired = tasks.get(t["paired"]) if t["paired"] else None
    paired_tests = []
    if paired:
        for p in paired["owns"]:
            pat = p.rstrip("/") + ("/**/*" if p.endswith("/") or p.endswith("**") else "")
            paired_tests += [f for f in glob.glob(pat.replace("/**/*", "/**/*"), recursive=True)
                             if os.path.isfile(f) and re.search(r"\.(test|spec)\.(ts|js|mjs)$", f)]
    touches_web = any(f.startswith(("apps/web/", "apps/web/e2e/")) for f in files) or any(p.startswith("apps/web") for p in t["owns"])
    print(json.dumps({
        "task": task_id, "title": t["title"], "kind": t["kind"], "owns": t["owns"],
        "paired": t["paired"], "paired_test_files": sorted(set(paired_tests)),
        "changed": files, "outside_owns": outside, "touches_web": touches_web,
    }))


if __name__ == "__main__":
    main()
