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

if [ ! -f "$OUT/vosk.js" ]; then
  (cd "$TMP" && npm pack vosk-browser@0.0.8 --silent >/dev/null && tar xzf vosk-browser-0.0.8.tgz)
  cp "$TMP/package/dist/vosk.js" "$OUT/vosk.js"
fi

if [ ! -f "$OUT/$MODEL.tar.gz" ]; then
  # The server is slow per connection: fetch 8 byte ranges in parallel.
  P=8; PART=$(( (SIZE + P - 1) / P ))
  for i in $(seq 0 $((P - 1))); do
    s=$((i * PART)); e=$((s + PART - 1)); [ $e -ge $SIZE ] && e=$((SIZE - 1))
    curl -sS --retry 3 -r "$s-$e" -o "$TMP/part$i" "$URL" &
  done
  wait
  for i in $(seq 0 $((P - 1))); do cat "$TMP/part$i"; done > "$TMP/model.zip"
  (cd "$TMP" && unzip -q model.zip && tar czf "$OUT/$MODEL.tar.gz" "$MODEL")
fi
ls -la "$OUT"
