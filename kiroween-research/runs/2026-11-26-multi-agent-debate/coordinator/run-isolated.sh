#!/usr/bin/env bash
# Artifact execution boundary (separate from agent runtime). REQUIRED for every
# execution of downloaded/historical content: SWF, Ruffle, php-wasm, Pyodide,
# downloaded JS/Wasm, or any third-party package code.
#
# Usage: run-isolated.sh <work_dir> <command> [args...]
#   <work_dir> is the ONLY writable host path (mounted at the same path) and
#   the cwd. Everything else: /usr and /etc read-only; /home, /tmp, /run, /var
#   empty tmpfs (no host HOME, no credentials, no D-Bus/Wayland/docker.sock).
#   No network: a fresh network namespace with loopback only (local HTTP
#   servers on 127.0.0.1 inside the sandbox work; nothing reaches the host or
#   the internet). All namespaces unshared, all capabilities dropped, env cleared.
#
# Chromium must be run with --no-sandbox inside (its own sandbox cannot nest
# here), so this wrapper is the only boundary for browser-executed content.
set -euo pipefail
WD="$(cd "${1:?work_dir}" && pwd)"; shift
[ $# -ge 1 ] || { echo "usage: run-isolated.sh <work_dir> <cmd> [args]" >&2; exit 2; }
case "$WD" in /home/tdat|/home/tdat/|/|/home|/tmp) echo "refusing broad work_dir $WD" >&2; exit 2;; esac
exec bwrap \
  --unshare-all --hostname isolated --die-with-parent --cap-drop ALL \
  --ro-bind /usr /usr --symlink usr/bin /bin --symlink usr/bin /sbin \
  --symlink usr/lib /lib --symlink usr/lib64 /lib64 \
  --ro-bind /etc /etc \
  --proc /proc --dev /dev --tmpfs /tmp --tmpfs /run --tmpfs /var --tmpfs /home \
  --dir /tmp/h \
  --bind "$WD" "$WD" --chdir "$WD" \
  --clearenv --setenv HOME /tmp/h --setenv PATH /usr/bin --setenv LANG C.UTF-8 \
  "$@"
