#!/usr/bin/env bash
# Self-host the Words-mode ASR (interaction v3, proposal-v3 A4): vosk-browser 0.0.8 (Apache-2.0), the
# Vietnamese model vosk-model-small-vn-0.4 (Apache-2.0, ~34 MB), and the English model
# vosk-model-small-en-us-0.15 (Apache-2.0, ~40 MB) into apps/web/public/vendor/vosk/ (git-ignored).
# Run once before `npm run dev` / `npm run build`. The app only fetches these files from its own origin.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
OUT="$ROOT/apps/web/public/vendor/vosk"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"
# Deterministic archive so its SHA-256 can live in public/vendor/SHA256SUMS (ADR-013 build check).
pack() {
  local dir="$1" model="$2"
  tar --sort=name --mtime='2026-01-01 00:00Z' --owner=0 --group=0 --numeric-owner --mode='u=rwX,go=rX' \
    -C "$dir" -cf - "$model" | gzip -n -9 > "$OUT/$model.tgz"
}

fetch_model() {
  local model="$1" size="$2" override_zip="${3:-}"
  local url="https://alphacephei.com/vosk/models/$model.zip"
  local work="$TMP/$model"
  mkdir -p "$work"
  if [ ! -f "$OUT/$model.tgz" ] && [ -n "$override_zip" ]; then
    [ "$(stat -c %s "$override_zip")" = "$size" ] || { echo "$override_zip has the wrong size"; exit 1; }
    cp "$override_zip" "$work/model.zip"
    (cd "$work" && unzip -q model.zip)
    pack "$work" "$model"
  fi
  if [ ! -f "$OUT/$model.tgz" ]; then
    # The server is slow per connection: fetch 8 byte ranges in parallel.
    local p=8
    local part=$(( (size + p - 1) / p ))
    for i in $(seq 0 $((p - 1))); do
      local s=$((i * part))
      local e=$((s + part - 1))
      [ $e -ge "$size" ] && e=$((size - 1))
      curl -sS --retry 3 -r "$s-$e" -o "$work/part$i" "$url" &
    done
    wait
    for i in $(seq 0 $((p - 1))); do cat "$work/part$i"; done > "$work/model.zip"
    [ "$(stat -c %s "$work/model.zip")" = "$size" ] || { echo "Downloaded $model.zip has unexpected size"; exit 1; }
    (cd "$work" && unzip -q model.zip)
    pack "$work" "$model"
  fi
}

if [ ! -f "$OUT/vosk.js" ]; then
  (cd "$TMP" && npm pack vosk-browser@0.0.8 --silent >/dev/null && tar xzf vosk-browser-0.0.8.tgz)
  cp "$TMP/package/dist/vosk.js" "$OUT/vosk.js"
fi
# CSP: remove the worker's only `new Function` (scripts/patch-vosk.py). Idempotent.
python3 -I "$ROOT/scripts/patch-vosk.py" "$OUT/vosk.js"

fetch_model "vosk-model-small-vn-0.4" 33656337 "${VOSK_ZIP:-}"
fetch_model "vosk-model-small-en-us-0.15" 41205931 "${VOSK_EN_ZIP:-}"

ls -la "$OUT"
(cd "$ROOT/apps/web/public/vendor" && sha256sum --check --ignore-missing SHA256SUMS | grep vosk)
