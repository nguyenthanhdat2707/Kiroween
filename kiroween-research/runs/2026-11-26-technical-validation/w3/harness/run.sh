#!/bin/sh
# usage (host): run.sh <name> <url-path> <timeout_s>
RUN=/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-technical-validation
exec $RUN/coordinator/sandbox/run-isolated.sh $RUN/scratch/w3/run python3 -I harness/drive.py "$1" "http://127.0.0.1:8765/$2" "$3"
