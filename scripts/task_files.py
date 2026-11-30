#!/usr/bin/env python3
"""Print the working-tree files (changed or untracked) that belong to one sub-task's Owns: (for scoped commits)."""
import sys, importlib.util
spec = importlib.util.spec_from_file_location("gs", "scripts/gate_scope.py"); gs = importlib.util.module_from_spec(spec); spec.loader.exec_module(gs)
t = gs.parse_tasks(open(gs.TASKS).read()).get(sys.argv[1])
if not t: sys.exit(f"no task {sys.argv[1]}")
for f in gs.changed_files(None):
    if gs.owned(f, t["owns"]): print(f)
