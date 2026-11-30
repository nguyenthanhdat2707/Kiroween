#!/usr/bin/env python3
"""Kiro hook helper: append one evidence line per hook event to docs/evidence/kiro-ledger.jsonl.

Usage (from a .kiro/hooks/*.json command action): python3 scripts/hooks/ledger.py <event> [note]
Reads the hook payload from stdin if any (kept to known small fields only).
"""
import json, os, sys, time
from pathlib import Path

root = Path(__file__).resolve().parents[2]
out = root / "docs" / "evidence" / "kiro-ledger.jsonl"
event = sys.argv[1] if len(sys.argv) > 1 else "unknown"
note = sys.argv[2] if len(sys.argv) > 2 else ""
payload = {}
try:
    if not sys.stdin.isatty():
        raw = sys.stdin.read(200_000)
        if raw.strip():
            data = json.loads(raw)
            # keep only small, non-sensitive identifiers
            for k in ("hook_event_name", "session_id", "sessionId", "agent", "agent_name", "tool_name", "subagent", "cwd"):
                if k in data and isinstance(data[k], (str, int)):
                    payload[k] = data[k]
            payload["payload_keys"] = sorted(data.keys())[:20]
except Exception as e:  # never break the agent because of the ledger
    payload["payload_error"] = type(e).__name__
rec = {"ts": time.strftime("%Y-%m-%dT%H:%M:%S%z"), "event": event, "note": note, **payload}
out.parent.mkdir(parents=True, exist_ok=True)
with out.open("a") as f:
    f.write(json.dumps(rec, ensure_ascii=False) + "\n")
