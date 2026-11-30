#!/usr/bin/env bash
# Kiro PostFileSave hook: fast typecheck, no-op until the workspace is installed.
cd "$(dirname "$0")/../.." || exit 0
[ -d node_modules ] || { echo "typecheck: skipped (no node_modules)"; exit 0; }
npm run --silent typecheck 2>&1 | tail -n 30
