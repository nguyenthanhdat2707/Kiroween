#!/usr/bin/env bash
# Self-host the Words-mode ASR (interaction v3, proposal-v3 A4): vosk-browser 0.0.8 (Apache-2.0) and the
# Vietnamese model vosk-model-small-vn-0.4 (Apache-2.0) into apps/web/public/vendor/vosk/ (git-ignored, ~34 MB).
# Run once before `npm run dev` / `npm run build`. The app only fetches these files from its own origin.
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
OUT="$ROOT/apps/web/public/vendor/vosk"
MODEL=vosk-model-small-vn-0.4
URL="https://alphacephei.com/vosk/models/$MODEL.zip"
SIZE=33656337           # bytes of the zip on 2026-11-30
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"
# Deterministic archive so its SHA-256 can live in public/vendor/SHA256SUMS (ADR-013 build check).
pack() {
  tar --sort=name --mtime='2026-01-01 00:00Z' --owner=0 --group=0 --numeric-owner --mode='u=rwX,go=rX' \
    -cf - "$MODEL" | gzip -n -9 > "$OUT/$MODEL.tgz"
}

if [ ! -f "$OUT/vosk.js" ]; then
  (cd "$TMP" && npm pack vosk-browser@0.0.8 --silent >/dev/null && tar xzf vosk-browser-0.0.8.tgz)
  cp "$TMP/package/dist/vosk.js" "$OUT/vosk.js"
fi
# CSP: remove the worker's only `new Function` (scripts/patch-vosk.py). Idempotent.
python3 -I "$ROOT/scripts/patch-vosk.py" "$OUT/vosk.js"

if [ ! -f "$OUT/$MODEL.tgz" ] && [ -n "${VOSK_ZIP:-}" ]; then
  # Reuse an already downloaded zip (VOSK_ZIP=/path/to/vosk-model-small-vn-0.4.zip).
  [ "$(stat -c %s "$VOSK_ZIP")" = "$SIZE" ] || { echo "VOSK_ZIP has the wrong size"; exit 1; }
  cp "$VOSK_ZIP" "$TMP/model.zip"
  (cd "$TMP" && unzip -q model.zip && pack)
fi
if [ ! -f "$OUT/$MODEL.tgz" ]; then
  # The server is slow per connection: fetch 8 byte ranges in parallel.
  P=8; PART=$(( (SIZE + P - 1) / P ))
  for i in $(seq 0 $((P - 1))); do
    s=$((i * PART)); e=$((s + PART - 1)); [ $e -ge $SIZE ] && e=$((SIZE - 1))
    curl -sS --retry 3 -r "$s-$e" -o "$TMP/part$i" "$URL" &
  done
  wait
  for i in $(seq 0 $((P - 1))); do cat "$TMP/part$i"; done > "$TMP/model.zip"
  (cd "$TMP" && unzip -q model.zip && pack)
fi
ls -la "$OUT"
(cd "$ROOT/apps/web/public/vendor" && sha256sum --check --ignore-missing SHA256SUMS | grep vosk)
