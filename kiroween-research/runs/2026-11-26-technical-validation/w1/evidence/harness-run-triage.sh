#!/bin/sh
# Runs inside run-isolated.sh: local HTTP server + headless chromium + CDP triage.
OUT=$1; SIMS=$2; DUR=$3
python3 -I -m http.server 8765 --bind 127.0.0.1 >"$OUT/server.log" 2>&1 &
chromium --headless=new --no-sandbox --disable-gpu --use-angle=swiftshader --enable-unsafe-swiftshader --disable-dev-shm-usage \
  --user-data-dir=/tmp/h/chrome --no-first-run --remote-debugging-port=9222 --remote-allow-origins=* \
  --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows \
  about:blank >"$OUT/chrome.log" 2>&1 &
sleep 2
node triage.mjs "$OUT" "$SIMS" "$DUR"
echo triage_rc=$?
echo "--- in-sandbox net check:"; python3 -I -c "import socket;socket.create_connection(('93.184.215.14',443),3)" 2>&1 | tail -1
