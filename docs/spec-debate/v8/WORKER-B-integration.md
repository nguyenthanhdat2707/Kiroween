# Worker B — Tô màu tool, voice colour/width feedback, voice coverage (agy, gemini-4-hydrogen-high)
Read first: AGENTS.md, docs/INTERACTION-FROZEN.md, docs/spec-debate/v8/PROPOSAL-fill-tool.md, and the engine contract in
apps/web/src/draw/fill/engine.ts + raster.ts (Worker A is implementing the bodies at the same time; code against the signatures, do
NOT edit those two files).
You OWN (edit only these): apps/web/src/model/index.ts, model/voiceIntent.ts, model/guide.ts, core/session.ts, draw/model/*.ts,
draw/render/index.ts, layout/index.ts, app.ts, ui/overlay.ts, ui/screens.ts, ui/wordsCard.ts, storage/project.ts.
NEVER create or edit tests (Kiro does). No new dependency. Interaction other than what the proposal lists stays as it is.
Tasks, in order:
1. Fill tool: add DrawTool 'Fill' + a `Fill` DrawOperation (spans, colour, canvas w/h). Mirror the EraseShape plumbing (grep EraseShape:
   model/index.ts, draw/model/operations.ts, core/session.ts, layout/index.ts, app.ts, ui/screens.ts, ui/overlay.ts, model/guide.ts).
   New toolbar control id 'control:tool:Fill' labelled "Tô màu" next to Tẩy hình; icon in the existing icon set style. On click in the
   canvas while armed: build the barrier via rasterBarrier(ops, w, h, draw) using the renderer's own drawing, call floodFill, and on ok
   append the Fill op to history (undo/redo work); on !ok show the message from the proposal. The 4 s "click again to fill the whole
   area" confirm belongs to session state (no timers in the model: store the pending point + time, check on the next click).
2. Render: Fill ops are painted first (paintSpans) then all other ops; PNG export and project save/open (storage/project.ts schema,
   keep old files loading) include fills. An operation list with Fill ops must not break assist.ts, history, bounds or erase logic.
3. closeEndpoints at pen-up inside the existing "Tự chỉnh hình" path (draw/model/assist.ts counts as yours too): closePx = clamp(14 + width/2, 14, 24).
4. Voice: 'tô màu', 'đổ màu' -> Fill tool (+ English 'fill', 'paint bucket'); 'xanh' -> blue; keep 'xanh lá' green. Audit EVERY control in the
   top and bottom rows against voiceIntent tables; add missing phrases (e.g. di chuyển, đường, tròn, chữ nhật, xuất ảnh/lưu ảnh, khóa/mở khóa already exist?).
   Put the audit table (control -> phrase) in docs/spec-debate/v8/VOICE-COVERAGE.md. Stop is mouse-only by rule: leave it.
5. Cursor/brush feedback: overlay draws the cursor ring and dot in the CURRENT ink colour, radius from stroke width (clamped 8-26 px) and
   a bucket glyph in Fill. Keep contrast on the light canvas (add a thin white halo). The shape previews already use ink colour: confirm.
6. Update docs/INTERACTION-FROZEN.md with one row for Tô màu.
Done when: `npm run typecheck` passes from the repo root, `cd apps/web && npx vitest run` shows no new failures versus baseline (1816 pass /
1 skipped; fewer is NOT ok), and `npm run build` passes. Run the full vitest at most 2 times. If the baseline tests break because you
changed an exported shape, report which test and why instead of editing the test.
Finish with `orca orchestration worker_done` and a short summary: files changed, what you could not do.
