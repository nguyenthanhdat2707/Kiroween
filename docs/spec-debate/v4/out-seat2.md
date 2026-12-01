I'll start by reading the v4 debate brief (`docs/spec-debate/v4/BRIEF.md`) and the steering documents in `.kiro/steering/` to understand the exact scope, rules, and project context for seat (2) — drawing-tool design.
Reading the current implementation files (`voiceIntent.ts`, `draw/model/state.ts`, `core/commandTable.ts`, `ui/overlay.ts`, `ui/wordsCard.ts`, and `app.ts`) to gather exact code evidence.
Checking `screens.ts`, `draw/render/index.ts`, `draw/model/operations.ts`, `core/session.ts`, and `TOM-TAT-DEBATE-V3.md` to verify current rendering, freehand stroke handling, menu UI wiring, and v3 debate decisions.
Inspecting `ui/toolbar.ts`, `ui/statusDock.ts`, `layout/index.ts`, `draw/model/voiceShapes.ts`, and `model/index.ts` to verify existing Day-2 menu/layout structures and operation types.
Checking `apps/web/src/audio/spoken.ts` and `apps/web/src/camera/index.ts` to verify speech fast-path timings and available camera blendshapes.
Reading `apps/web/src/camera/sample.ts` and `packages/vj-vision/src/index.ts` to verify head-tracking filter details and extracted blendshapes.
Checking `packages/vj-vision/src/head.ts` to verify the current pointer filter and settle layer parameters.
Checking `apps/web/src/core/history.ts` to verify undo/redo storage and history granularity.
## Recommendation

Adopt a **vector-first, dual-path ("say it or point at it") toolkit** modeled on EyeDraw's low-fatigue structured drawing, Tux Paint's flat named presets, and Procreate's stroke smoothing and on-cursor preview—while cutting raster-only tools that punish head pointing. Keep every action executable by **either** a Vietnamese voice phrase **or** pointing + `"chốt"` on a big-target on-screen Menu/strip that displays the exact spoken phrase on each button. Give the user **10 named colours**, **3 widths** (`3 / 8 / 20 px`), **2 brushes** (Pen, Highlighter) + a **Shape Fill toggle**, **smoothed freehand** with speech-tail trimming and `"giữ"`/`"thả"` mid-stroke pause, and **Undo + `"xóa hình"`** (delete shape under cursor) instead of a scrubbing pixel eraser.

## Answers

### Q1. Colour
- **Choice:** **Both** voice (`"màu <tên>"`) and an on-screen swatch grid (point + `"chốt"`). Expand from 8 to **10 presets** (current 8 + `trắng` white + `nâu` brown). Show current colour in **two places**: the cursor's inner tip dot (with high-contrast halo for white/yellow) and an active-ink chip in the status band.
- **Why:** MS Paint and Tux Paint show that visible named swatches eliminate recall load; EyeDraw shows hands-free users rely on rapid colour shifts to build recognizable pictures. Adding white (highlights/eyes/ghosts) and brown (stems/trees/hair) unlocks greeting/Halloween card illustration for +2 distinct words already typed in `voiceIntent.ts`. Voice remains faster mid-canvas without neck travel.
- **Rejected:** Voice-only (high recall friction, e.g., `"xanh lá"` vs `"xanh dương"`); eyedropper (aiming head at a 3 px stroke to pick from 10 presets is poor ROI); RGB/HSV picker (unusable hands-free).
- **Risk:** `"trắng"` vs `"thẳng"` ASR confusion—mitigated because colours require the `"màu "` prefix.

### Q2. Brush types
- **Choice:** **Pen** (solid opaque, default), **Highlighter** (`globalAlpha = 0.35`, wide stroke for shading over outlines without hiding them), plus a **Fill toggle** (`"tô màu"` / `"viền"`) for Circle/Square/Rect. Chosen by voice (`"bút vẽ"`, `"bút tô"`, `"tô màu"`) or Menu buttons.
- **Why:** In MS Paint, Marker is redundant once Pen has a thick width preset (`20 px`). Procreate's huge brush library causes selection paralysis hands-free. EyeDraw proves solid filled shapes + freehand outlines deliver the highest visual richness per learned concept: a `filled: boolean` flag on `DrawOperation` gives ~80% of Flood Fill's expressive power inside the existing vector replay renderer with zero pixel-leak bugs.
- **Rejected:** Separate Marker (redundant with thick Pen); Flood Fill bucket (needs raster bitmap, leaks on open head strokes, breaks vector undo); Spray (noisy gimmick); Pixel Eraser brush (exhausting neck scrubbing, replaced by Q5).
- **Risk:** MS Paint users look for an eraser tool—label `"xóa hình"` with an eraser icon in the Menu so the mental model transfers.

### Q3. Width
- **Choice:** **3 discrete presets**—`3 px` (`"nét nhỏ"`/`"nét mảnh"`), `8 px` (`"nét vừa"`), `20 px` (`"nét to"`/`"nét dày"`)—plus a **live diameter preview** at the cursor center (`globalAlpha = 0.55` dot of radius `widthPx/2` around a `1.5 px` aiming pip).
- **Why:** Current `[3, 8]` lacks a bold stroke for filling/accenting on a `1366×768` canvas. MS Paint (4 fixed lines) and Tux Paint (discrete dot sizes) outperform Procreate's continuous size slider under coarse head pointing (Fitts's Law). Three natural Vietnamese tiers preserve existing commands, add only 1 word (`vừa`), and keep Menu targets ≥ 56 px.
- **Rejected:** 2 presets (no bold blocking stroke); 4+ presets (awkward Vietnamese phrasing); spoken px numbers (`"nét năm"` collides with shape dimensions and requires knowing px scale); continuous slider (high head-aim error).
- **Risk:** A `20 px` solid dot can obscure fine placement—translucent fill + crisp center pip prevents occlusion.

### Q4. Freehand with the head
- **Choice:** Keep One Euro + adaptive settle; add **quadratic midpoint Bezier smoothing**, raise point spacing from `2 px` to **`5 px`**, and **trim stroke points recorded after `onsetMs - LATCH_LEAD_MS`** when `"xong"` fires. Keep voice pen-down/up (`"vẽ tự do"` → `"xong"` / `"hủy"`). Support mid-stroke pause via existing **`"giữ"` / `"thả"`** (freeze stroke tip while resting/repositioning neck, resume seamlessly). **No automatic shape snapping.**
- **Why:** Raw `lineTo` at 2 px captures head tremor as jagged kinks; Procreate's StreamLine/midpoint smoothing turns shaky trajectories into clean curves at zero user-learning cost. Because Vosk's fast path fires ~400 ms after speech onset (`PARTIAL_LAG_MS + FAST_QUIET_MS`), untrimmed strokes end with a speech-nod hook. Procreate's QuickShape ("hold still to snap") directly collides with head-tracking settle pauses and is redundant with Ghostbrush's exact spoken shapes.
- **Rejected:** Blink/mouth pen toggle (false triggers, see Q7); dwell pen-down (Midas touch on rest); automatic shape auto-correction (collides with adaptive settle and surprises deliberate curves).
- **Risk:** Trimming requires timestamped points `{ x, y, tMs }` during `Preview` (stripped to `Point[]` on commit); verify fast-path `onsetMs` accuracy with owner `T-asr` logs.

### Q5. Editing
- **Choice:** Keep **1-operation Undo/Redo** (`"hoàn tác"`, `"làm lại"`) + History back-to-mark, and add **`"xóa hình"`** (delete topmost operation intersecting latched cursor within `14 px` tolerance, undoable as one history step). Highlight the hovered/targeted shape with the existing red dashed box. Cut pixel eraser and move/resize.
- **Why:** Undo covers immediate mistakes (~80%); `"xóa hình"` fixes an earlier shape without losing later work, costing 1 phrase and ~40 lines of geometry hit-testing on the existing vector `operations[]`. EyeDraw favors object-level deletion/undo because pixel-scrubbing with head/eye tracking causes rapid neck/eye fatigue. Move/resize demands a Select mode + drag handles + exit mode—poor drawing power per learned gesture when `"xóa hình"` + redrawing a sized shape takes one utterance.
- **Rejected:** Raster brush eraser (neck fatigue, breaks operation-replay canvas); move/resize handles (high mode/target complexity for tiny deadline ROI).
- **Risk:** Single-word `"xóa"` risks Vosk chatter false positives—enforce two-word `"xóa hình"` (or `"xóa nét"` alias) per the anti-chatter rule, and keep deletion 1-step undoable.

### Q6. Minimal memory load
- **Choice:** **"Say it or point at it"** parity. Wire the Day-2 Menu overlay as a big-target grid (10 colours, 3 widths, Pen/Highlighter/Fill/Shapes/Delete) with the Vietnamese spoken phrase printed on every tile, plus a compact status-band chip showing active colour/width/tool.
- **Words a new user must learn for a simple card:** **1 word minimum** (`"chốt"` to operate every on-screen button + two-point shapes), or **4 core words** for fluent voice-first drawing (`"chốt"`, `"vẽ tự do"`, `"xong"`, `"hoàn tác"`), while colours/shapes/widths are read right off the tiles ("knowledge in the world").
- **Why:** Voice-only forces memorization of exact grammar strings; on-screen-only forces constant neck travel to the toolbar. Tux Paint's labeled tiles + MS Paint's persistent status + VoiceDraw's short commands combine zero-memorization onboarding with low-fatigue speed.
- **Rejected:** Voice-only (high recall load, hidden state); on-screen-only (loses sized-shape superpower and adds neck strain).
- **Risk:** Floating panels (`wordsCard`, `statusDock`, Menu) can crowd `1366×768`—collapse `wordsCard`'s prose examples behind `<details>` once Menu shows live hints.

### Q7. Blink / mouth
- **Choice:** **No eye blinks.** Keep mouth open-close (`jawOpen`) strictly confined to opt-in **`Voice_Rest`** mode—never active concurrently with Words mode.
- **Why:** Spontaneous blinks occur 10–20/min, increase under screen strain, and degrade with glasses/lighting; deliberate long blinks (`≥ 400 ms`) are slower and more fatiguing than the existing `150 ms` single-word fast path. Active `jawOpen` during Vietnamese speech triggers on open vowels. Keeping `Voice` and `Voice_Rest` mutually exclusive already gives fatigued speakers a silent fallback without cross-talk.
- **Rejected:** Long-blink / double-blink pen toggle (fatigue, glasses failure, calibration burden); concurrent mouth confirm in Words mode (speech false positives).
- **Risk:** Users wanting silent freehand must switch to `Voice_Rest`—wiring `onAction` makes the existing `Switch to Voice-Rest` dock button functional.

### Q8. Order of work for the deadline (ranked, ~22 h total)
1. **Cursor colour+width preview + status-band active-ink chip + 3 widths (`3/8/20`) + 2 colours (`trắng`, `nâu`)** — **3 h** (fixes zero-visibility of active ink).
2. **Freehand smoothing (quadratic midpoints, `5 px` spacing) + `"xong"` speech-tail trim + `"giữ"`/`"thả"` mid-stroke pause** — **4 h** (makes head freehand usable).
3. **Wire `onAction` in `app.ts` + Menu overlay DOM (swatches, widths, tools, voice labels) + add Menu/extras to `layout.targets`** — **5 h** (unlocks dual-path parity, Redo, History, Voice-Rest).
4. **Filled-shape toggle (`"tô màu"`/`"viền"`) + Highlighter brush (`"bút tô"`)** — **3 h** (highest artwork quality jump per LOC).
5. **Delete shape under cursor (`"xóa hình"`) + undoable delete + red dashed preview** — **3.5 h** (targeted editing without scrubbing).
6. **Real-browser card drawing test + tune smoothing/fast-path thresholds (`T-head`/`T-asr`) + E2E smoke** — **3.5 h**.
- **Cut:** Pixel eraser brush, Flood Fill bucket, eyedropper, RGB picker, texture/spray brushes, move/resize handles, QuickShape auto-snap, eye blinks.

## Evidence
- **confirmed-from-code:** Pure vector operation replay, raw `lineTo` freehand, no `fill()`/`globalAlpha` ([draw/render/index.ts:27-78](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/render/index.ts#L27-L78)); 8 preset colours and `[3, 8]` widths ([draw/model/state.ts:14-26](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/state.ts#L14-L26)).
- **confirmed-from-code:** `white`/`brown`/`grey` already in `ColourName` type; `màu ` prefix and full-phrase anti-chatter rule ([model/voiceIntent.ts:7-8,43-76](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L43-L76)).
- **confirmed-from-code:** Cursor dot hardcoded `r = 3` in mode colour (hides active ink); `bbox()` and red dashed `removalPreview` already built ([ui/overlay.ts:144-183,260-282](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/overlay.ts#L260-L282)).
- **confirmed-from-code:** Freehand samples ≥ `2 px` without timestamps and `"xong"` commits untrimmed `ph.points` ([core/session.ts:410-465](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts#L410-L465)); fast path lags `PARTIAL_LAG_MS = 250` + `FAST_QUIET_MS = 150` ([audio/spoken.ts:66-82](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L66-L82)).
- **confirmed-from-code:** Menu cells (`tool`/`colour`/`width`) already handled in `commandTable.ts:55-95` and `session.ts:235-270`, but `app.ts:103-120` omits `onAction`, leaving Day-2 buttons disabled (`screens.ts:470`) and Menu unrendered; `Voice` vs `Voice_Rest` mutually exclusive ([core/commandTable.ts:111-115](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/commandTable.ts#L111-L115)); adaptive settle freezes slow pose ([packages/vj-vision/src/head.ts:97-136](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/head.ts#L97-L136)).
- **literature:** EyeDraw object/shape + clutch separation reduces hands-free drawing fatigue (Hornof & Cavender, CHI 2005); VoiceDraw discrete attribute switching + pen control (Harada, Wobbrock & Landay, ASSETS 2007); spontaneous blink rate 10–20/min (Doughty, 2001); knowledge in the world vs head (Norman, 2013); v3 blink rejection ([TOM-TAT-DEBATE-V3.md:30](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/spec-debate/TOM-TAT-DEBATE-V3.md#L30)).
- **inference:** Effort estimates (22 h total), `5 px` freehand spacing, `14 px` delete hit-test tolerance, and `globalAlpha = 0.35` highlighter opacity require real-user tuning on the owner's browser.

## Disagreements to watch
- **Architecture/scope seat** may argue to cut Highlighter or `"xóa hình"` (items 4–5) to protect schedule and grammar size; if time slips, drop Highlighter first, keep Fill toggle (highest visual payoff for 10 LOC) and cursor ink preview.
- **HCI/accessibility seat** may prefer an always-visible colour/tool strip over a toggleable Menu overlay to save 1 activation step—valid if canvas shrinkage (~64 px) is acceptable, but Menu overlay is already modeled in `commandTable.ts` and avoids shrinking the `1366×768` canvas.
- **ASR/parser seat** may push back on adding `"tô màu"`, `"bút tô"`, `"xóa hình"`, `"nét vừa"`, `"trắng"`, `"nâu"` before measuring real-voice WER with `T-asr`; all new commands should be gated by the existing chatter regression test before merge.
