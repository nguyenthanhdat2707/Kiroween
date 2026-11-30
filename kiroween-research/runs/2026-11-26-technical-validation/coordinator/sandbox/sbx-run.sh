#!/usr/bin/env bash
# Run a whole agent runtime (claude | agy) inside an externally enforced bwrap sandbox.
#
# Env inputs:
#   SBX_NAME     worker name (state dir key)                         [required]
#   SBX_RUNTIME  claude | agy                                         [required]
#   SBX_WS       host dir mounted read-write at the same path         [required]
#   SBX_RO       colon-separated host paths mounted read-only         [optional]
#   SBX_ALLOW    allowlist file for the egress proxy (default: allow-$SBX_RUNTIME.txt)
#   SBX_PASSENV  space-separated env var names copied into the sandbox [optional]
# Args: the command to run inside (e.g. claude -p "..."; agy --model ...).
#
# Boundary: user/pid/ipc/uts/cgroup/net namespaces unshared, all caps dropped,
# env cleared, no /run (no D-Bus, Wayland, docker.sock, ydotool, keyring), no host
# /tmp, no host HOME. Network = only a host-side allowlist proxy via a UNIX socket.
set -euo pipefail

: "${SBX_NAME:?}" "${SBX_RUNTIME:?}" "${SBX_WS:?}"
HERE="$(cd "$(dirname "$0")" && pwd)"
RUN="$(cd "$HERE/../.." && pwd)"
STATE="$RUN/scratch/sbx/$SBX_NAME"
SHOME="$STATE/home"
H=/home/tdat                       # same path inside, so tools resolve normally
ALLOW="${SBX_ALLOW:-$HERE/allow-$SBX_RUNTIME.txt}"
SOCK="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}/sbx-$SBX_NAME.sock"   # AF_UNIX path limit is 108 bytes
mkdir -p "$SHOME" "$STATE"
chmod 700 "$STATE" "$SHOME"

# --- host-side egress proxy (dies with this script) ---
python3 -I "$HERE/allowlist_proxy.py" "$SOCK" "$ALLOW" "$STATE/egress.jsonl" &
PROXY_PID=$!
trap 'kill $PROXY_PID 2>/dev/null || true' EXIT
for _ in $(seq 1 50); do [ -S "$SOCK" ] && break; sleep 0.1; done

# --- runtime-specific minimum auth + binaries ---
EXTRA=()
case "$SBX_RUNTIME" in
  claude)
    mkdir -p "$SHOME/.claude"
    # Access token only: no refresh token enters the sandbox.
    python3 -I - "$H/.claude/.credentials.json" "$SHOME/.claude/.credentials.json" <<'PY'
import json, os, sys
d = json.load(open(sys.argv[1]))
o = d["claudeAiOauth"]
o.pop("refreshToken", None); o.pop("refreshTokenExpiresAt", None)
fd = os.open(sys.argv[2], os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
os.write(fd, json.dumps({"claudeAiOauth": o}).encode()); os.close(fd)
PY
    [ -f "$SHOME/.claude.json" ] || echo '{"hasCompletedOnboarding":true,"theme":"dark","bypassPermissionsModeAccepted":true}' > "$SHOME/.claude.json"
    CLAUDE_BIN="$(readlink -f "$H/.local/bin/claude")"
    EXTRA+=(--ro-bind "$CLAUDE_BIN" "$H/.local/bin/claude")
    EXTRA+=(--setenv DISABLE_AUTOUPDATER 1 --setenv CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC 1)
    ;;
  agy)
    EXTRA+=(--ro-bind "$H/.local/bin/agy" "$H/.local/bin/agy")
    for d in bin builtin; do
      [ -e "$H/.gemini/antigravity-cli/$d" ] && EXTRA+=(--ro-bind "$H/.gemini/antigravity-cli/$d" "$H/.gemini/antigravity-cli/$d")
    done
    ;;
  *) echo "unknown runtime" >&2; exit 2;;
esac

# --- read-only context paths ---
if [ -n "${SBX_RO:-}" ]; then
  IFS=: read -r -a ROS <<< "$SBX_RO"
  for p in "${ROS[@]}"; do EXTRA+=(--ro-bind "$p" "$p"); done
fi

# --- explicitly passed env ---
for v in ${SBX_PASSENV:-}; do
  [ -n "${!v:-}" ] && EXTRA+=(--setenv "$v" "${!v}")
done

exec bwrap \
  --unshare-all --hostname sbx --die-with-parent --cap-drop ALL \
  --ro-bind /usr /usr --symlink usr/bin /bin --symlink usr/bin /sbin \
  --symlink usr/lib /lib --symlink usr/lib64 /lib64 \
  --ro-bind /etc /etc \
  --proc /proc --dev /dev --tmpfs /tmp --tmpfs /run --tmpfs /var \
  --dir /run/sbx --bind "$SOCK" /run/sbx/proxy.sock \
  --tmpfs /home --bind "$SHOME" "$H" \
  --bind "$SBX_WS" "$SBX_WS" \
  "${EXTRA[@]}" \
  --chdir "$SBX_WS" \
  --clearenv \
  --setenv HOME "$H" --setenv USER tdat --setenv PATH "$H/.local/bin:/usr/bin" \
  --setenv TERM "${TERM:-xterm-256color}" --setenv LANG "${LANG:-C.UTF-8}" \
  --setenv HTTPS_PROXY http://127.0.0.1:3128 --setenv HTTP_PROXY http://127.0.0.1:3128 \
  --setenv https_proxy http://127.0.0.1:3128 --setenv http_proxy http://127.0.0.1:3128 \
  --setenv NO_PROXY localhost,127.0.0.1 \
  /usr/bin/sh -c 'socat TCP-LISTEN:3128,bind=127.0.0.1,fork,reuseaddr UNIX-CONNECT:/run/sbx/proxy.sock 2>/dev/null & sleep 0.2; exec "$@"' sbx "$@"
