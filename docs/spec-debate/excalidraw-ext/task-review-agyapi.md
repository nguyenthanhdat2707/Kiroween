Task REVIEW-agyapi: read-only review of the Excalidraw live-collab PoC while another agent finishes it.

Read docs/spec-debate/excalidraw-ext/DECISION-poc.md and task-poc-agy.md (what the builder is doing now).
Another Antigravity worker is EDITING these files in parallel; you must NOT edit any of them:
apps/web/src/app.ts, apps/web/src/host/*, apps/web/src/core/excalidrawPort.ts, docs/experiments/excalidraw-ext/poc/*.

Review (read only) docs/experiments/excalidraw-ext/poc/extension/content.js, manifest.json, worker.js and
apps/web/src/host/excalidrawPort.ts (or core/excalidrawPort.ts if it already moved) against the measured primitives
in r2-codex.md / r2-agy.md and DECISION-poc.md. Look for:
1. Geometry bugs in DrawOperation → Excalidraw element conversion: line points relative to x/y, ellipse from
   centre + radius (x/y = top-left, width = height = 2r), rectangle from two corners in any drag direction
   (negative width/height), freedraw points relative to the first point, 1/zoom scaling of sizes, points and
   strokeWidth, freedraw width 0.5×, batch centre placement on the pointer.
2. Security: message origin/source validation, schema validation of every field before it reaches the paste,
   no eval/innerHTML from messages, web_accessible_resources scope.
3. Paste gate: overlay/iframe excluded from elementFromPoint at the paste point; focus inside `.excalidraw`.
4. Hands-free: any step that still needs a click or keyboard from the user.
5. Privacy: nothing audio-derived (audio, MFCC, transcripts, voice models) crosses postMessage/runtime messaging.

Write docs/spec-debate/excalidraw-ext/review-agyapi.md (≤ 70 lines, English): findings ordered by severity, each
with file:line, the problem, and a concrete fix. Mark claims read-in-source / assumed. No code edits, no commit,
no credential paths, no printing env vars. ~15 minutes. Finish with worker_done.
