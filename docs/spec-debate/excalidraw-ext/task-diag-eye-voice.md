STOP the fork study (owner: no fork for now). Do not finish r3-fork.md; leave whatever you wrote.

New task DIAG-eye-voice (read-only diagnosis, no edits to app/extension code):
The owner used the extension PoC with a real webcam on excalidraw.com: eye clicks and voice do NOT work in
Excalidraw mode (`?host=excalidraw`, app inside a chrome-extension:// iframe with pointer-events:none).
Find the root causes by reading apps/web/src/app.ts (search `hosted`, `voiceEnabled`, `eyeCheck`, `eyesWanted`,
`eyeProfile`, `dwellOn`, auto-start), apps/web/src/core/excalidrawPort.ts, apps/web/src/calibration/eyeCheck.ts,
apps/web/src/audio/asrVosk.ts, mic.ts, docs/experiments/excalidraw-ext/poc/extension/{manifest.json,content.js,
build.mjs} and the built extension/app/index.html.
1. Eye: trace how a right-eye hold becomes a PLACE in the default app vs hosted mode. Does hosted auto-start skip
   calibration / the eye check / centring so eyeProfile stays null, eyesWanted false, or the hold bar never arms?
   Does `hostEventAllowed` or the hitTest on PLACE reject canvas clicks? Is the eye-side swap default wrong without
   the eye check? Any condition on `m.screen === 'Voice Studio'` or `availability` that hosted mode never reaches?
2. Voice: list everything blocking it: ENABLE flag (`&voice=1` default off), root-relative Vosk/worklet URLs under
   /app/, mic permission in the iframe (`allow="camera; microphone"`?), extension CSP for Vosk's blob Worker /
   wasm, AudioContext autoplay in an extension iframe.
3. For each cause: file:line, evidence tag (read-in-source / assumed), and the minimal fix that changes ONLY
   hosted mode (default app unchanged). Owner intends to enable voice in collab (pending explicit confirmation).
Write docs/spec-debate/excalidraw-ext/diag-eye-voice.md (≤ 60 lines). No commit, no credential paths, no printing
env vars. ~15 minutes. worker_done.
