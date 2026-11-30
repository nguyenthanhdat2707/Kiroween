# H4 v4 — clutch (lock + re-anchor), rain-proof audio segmentation, personal mouth classifier, live feedback, undo history (Kiro)

ROOT = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen`. Edit only `ROOT/docs/experiments/h4/{app.js,tests.js,voicing.js,index.html,style.css,README.md}` (you may add `mouth.js`, `history.js`). Never modify `vendor/`, `vj-core.js`, `run-h4.cjs`, logs, backups. No network APIs, no new dependencies. Keep the light theme and the Excalidraw-like layout from v3/v3b. Every reused idea gets a credit comment (repo + licence).

## Sources (the design is decided; implement it)
Design round `ROOT/kiroween-research/runs/2026-11-30-clutch-undo/`:
- `cd/findings.md` — **primary spec**: state machine, command resolution table, reducer sketch, undo/history semantics, rain audio pseudocode, constants table "Hằng số cho lượt thử đầu", 9:45 owner test.
- `ga/findings.md` — live feedback UI spec (3-tier listen card, per-class bars, ticker, rejection hints, cursor/anchor overlays, history strip, undo-chain countdown). Apply `ga/challenges.md` fixes that do not conflict with the owner decisions below (no earcons; no 4th sound).
- `km/findings.md` — mouth pipeline: geometric features (landmarks 13/14, 78/308, 81–178, 311–402 / IOD 33–263) + mouth blendshapes → personal nearest-centroid classifier with negative classes and Tokk-style per-class reject (p95 × 1.5), temporal logic; its 5-min test.
- `kc/findings.md` — Tracky Mouse/Gameface re-anchor on resume (no jump), Excalidraw/tldraw two-stack undo, one entry per completed operation, "back to mark".
- `cc/findings.md` (absolute mapping + offset re-anchor, rest checks on raw angles) and `kv/findings.md` (verification; check One Euro beta units — use the unit the formula expects for angles in degrees and say so in README).

## Owner decisions (binding)
1. **`ee` = Khoá / Nhả (lock / release).** Voice vocabulary stays `ah` (confirm / do it here), `ee` (lock/release), `oo` (cancel / undo); silent open-close mouth replaces `ah` in Voice-Rest. **The menu is no longer opened by voice**: it is a fixed toolbar button selected by pointing + `ah` (or mouse). Follow cd's command table.
2. **Clutch:** Tracking → `ee` → **Held** (cursor frozen at the latched point, anchor marker visible, preview kept, head-direction ghost shown with remaining neck margin, warn when offset ≥ 12°) → user turns back to face the screen → `ee` (or `oo`) → **Reanchor** (wait for a stable pose per cd constants) → Tracking continues **from the held point with no jump** (absolute mapping with a new offset; clamp and show the limit before it bites).
3. **Rain-proof audio** (cd "Âm thanh trong mưa"): segmentation follows the voiced run (YIN start/hold + energy start/hold), no force-close in segmentation; SFM veto **relative to the room baseline** with cd's margin/coverage rules; the **teaching step uses the same segmentation and rules** (it currently bypasses them and failed 0/5 in rain).
4. **Show what is heard, independent of whether a command is accepted**: big live class label with confidence, per-class bars for ah/ee/oo, a 3-row ticker of recent recognitions with accept/reject and a Vietnamese actionable reason (e.g. "quá dài — nói ngắn hơn", "không thấy miệng há", "ồn nền cao").
5. **Undo:** one `oo` in Move removes exactly one completed shape (Excalidraw-style two stacks; one entry per completed shape; nothing recorded mid-drag). A **history strip** (bottom-left) shows the last shapes as thumbnails; the shape that the next undo would remove is highlighted on the canvas before removal. **Long undo:** open History (toolbar button) and pick "Về mốc này" to remove everything after a thumbnail in one confirmed batch; **Redo** (button) restores the last undone item or batch. A repeated `oo` within 3 s continues the chain with a visible countdown (ga).
6. **Mouth:** add the personal classifier (km) trained during calibration from short takes of: closed/rest, open (ah-shape), talking, smiling, head down; use it for the jaw gate of `ah` and for Voice-Rest clicks; show its class + confidence in the listen card.
7. Calibration must fit on screen and stay ≤ ~90 s total (quick path ≤ 60 s); each step shows progress and a retry.

## Tests in the page
Add tab **"V4"** implementing cd's 9:45 owner test and km's 5-min mouth test with automatic PASS/FAIL. Keep T1–T6 and R working.

## Done when
README updated (state machine diagram as a table, command table, constants old → new, credits, "Chưa kiểm"). Re-read: no network APIs; `vj-core.js`, vendor unchanged; no page overflow at 1366×768 and 1920×1080.

## Run 2 note (coordinator, 14:52)
Run 1 was interrupted at ~14:45 by the coordinator (it edited `scripts/run-kiro.sh` while the runner was executing — not your fault). Files were partly updated (`app.js`, `tests.js`, `voicing.js`, new `mouth.js`, `history.js`, `icons.js`). **Continue from the current files**: re-read them, compare against this prompt item by item, finish what is missing, fix anything half-done, then update README. Do not restart from the v3b backup.
