#!/bin/sh
# usage (host): run.sh <result-name> <url-path> <timeout_s>   -- E5 work dir
RUN=/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-technical-validation
exec $RUN/coordinator/sandbox/run-isolated.sh $RUN/scratch/w3/e5run python3 -I harness/drive.py "$1" "http://127.0.0.1:8765/$2" "$3"
