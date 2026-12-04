Task POC-fix3: make eyes and voice work in the Excalidraw PoC (owner goal for today: stable PoC on Excalidraw
with eye clicks and voice).

Read: DECISION-poc.md (owner decision 2026-12-04: voice ON in Excalidraw mode), diag-eye-voice.md (root causes,
file:line), README.md of the PoC. Same rules as task-poc-agy.md, with this extension of allowed edits: hosted-mode-only
changes in apps/web/src/app.ts, apps/web/src/audio/asrVosk.ts and apps/web/src/audio/mic.ts (e.g. an optional
base-URL option passed only by hosted mode), apps/web/src/core/excalidrawPort.ts, and everything under
docs/experiments/excalidraw-ext/poc/. The default app (no `?host=excalidraw`) must behave exactly as before.
No test or harness edits, no deps, no commit, no credentials.

Do:
1. Fix every eye cause in diag-eye-voice.md so that in hosted mode: centring / eye check run after auto-start
   (head + eyes only, no click), the right-eye hold bar arms and a full hold produces PLACE on the canvas, the left
   eye produces Back/Undo, both eyes lock, dwell fallback works.
2. Voice ON by default in hosted mode (remove the `&voice=1` gate or default it to on; keep `&voice=0` to disable):
   mic requested in the iframe (`allow="camera; microphone"`), Vosk + worklet URLs resolve under /app/, extension
   CSP allows what Vosk needs (prefer bundling the worker as a file over `blob:`; if `blob:` worker-src is truly
   required, justify it in the README), AudioContext starts without a gesture in the extension iframe or report
   exactly why not.
3. Show the user, inside the app overlay, whether camera, eyes and mic are live (existing status UI only).
4. Verify with Playwright (fake camera + fake mic WAV: the repo has fake-mic WAV fixtures used by e2e; use
   `--use-file-for-fake-audio-capture=<wav>`): mic track live in the iframe, Vosk model loaded, no console errors,
   and re-run check-poc.mjs a–f (at most 2 attempts each). Eye gestures cannot be faked without a face fixture:
   prove the eye path by unit-level reasoning + logs (eye check starts, hold bar state) and say clearly what the
   owner must test by hand.
5. Rebuild extension/app (build.mjs), update README (install + reload steps, what works, what the owner must test,
   and for anything that cannot work: the exact reason).
Time box ~45 minutes. worker_done with per-item pass/fail and reasons.

Coordinator notes on diag-eye-voice.md (apply them):
- E2: in hosted mode skip the automatic 15 s eye check (eyeProfile stays null → default swap, right eye = click),
  delay auto-centre until the face is stable and the room dialog is closed, never latch dwellOn from an auto-check.
- E1/E3/V4: add a one-time setup page opened by worker.js `onInstalled` that requests camera AND microphone on the
  extension origin (the helper clicks Allow once). The iframe may switch to `pointer-events:auto` only while the app
  is stopped/erroring or Settings is open, and must return to `none` otherwise (paste gate, criterion e).
- V3: prefer extracting Vosk's blob worker to a real file at build time in poc/extension/build.mjs (do not edit
  apps/web/public/vendor/vosk/vosk.js; SHA256SUMS guards it). If impossible, use an MV3 sandbox page and explain.
- V5: in hosted mode the camera start must not wait for the mic; if AudioContext stays suspended, report it in the
  status text and README with the exact reason.
