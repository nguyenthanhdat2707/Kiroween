# Worker A — fill engine (agy, gemini-4-hydrogen-high)
Read first: AGENTS.md, docs/spec-debate/v8/PROPOSAL-fill-tool.md, apps/web/src/draw/fill/engine.ts, apps/web/src/draw/fill/raster.ts.
You OWN only: apps/web/src/draw/fill/engine.ts and apps/web/src/draw/fill/raster.ts (replace the `not implemented` bodies; keep every
exported signature and the doc comments). Do not edit any other file and NEVER create or edit tests (Kiro writes them later).
Implement:
1. floodFill exactly as its comment says. Use an iterative scanline flood (no recursion). Dilation = square or disc of radius gapPx
   (disc preferred), O(w*h) using a separable/chamfer approach, not O(w*h*r^2) per pixel if avoidable. Grow-back must never enter
   an ORIGINAL barrier pixel. Leak rule: area > leakFraction*w*h AND barrier has any ink AND !allowLarge -> {ok:false, reason:'leak'}.
   Seed outside bounds -> 'out-of-bounds'. Return spans sorted, no overlaps.
2. closeEndpoints exactly as its comment says (pure; do not mutate the input).
3. rasterBarrier: draw `ops` (minus Fill) through the supplied `draw` callback onto an OffscreenCanvas (fall back to
   document.createElement('canvas') when OffscreenCanvas is missing), force a minimum 2 px stroke by also stroking the same path
   with lineWidth >= 2 if the callback cannot do it (simplest: after drawing, dilate any pixel with alpha > 32 by 1 px). Return mask.
4. paintSpans: fillRect per run, integer coordinates, colour as given.
Constraints: TypeScript strict (npm run typecheck must pass for @vj/web), no new dependency, no network, no `any`.
Done when: `cd apps/web && npx tsc -p tsconfig.json --noEmit` passes and a throwaway node script in your scratch dir (NOT in the repo)
shows: a 100x100 box outline with a 4 px gap fills only its inside at gapPx 3; with a 12 px gap returns reason 'leak' when the box is
> 50 % of the canvas, otherwise fills the whole canvas region. Report the numbers. Run vitest at most 2 times and only for files you
changed (you have no test files, so do not run vitest).
Finish with `orca orchestration worker_done` and a 5-line summary.
