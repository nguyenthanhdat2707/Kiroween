## Recommendation
Use a **"say it or point at it"** multimodal model built around a **4-word, 2-minute core** (`hình …` / `vẽ tự do`, `màu …`, `xong` / `chốt`, `hoàn tác`) backed by a compact visible palette and wired toolbar targets (`≥ 70 px`). Keep head = pointer (absolute ±22° yaw, no blink triggers), voice = primary command, and put **active ink colour + stroke width directly on the cursor** so users never turn their neck or look away to check state. Prioritise error recovery (`hoàn tác`, `hủy`, object-level `"xóa hình"`), mid-stroke pause + curve smoothing for freehand, 3 width presets, and a translucent highlighter; cut eyedropper, fill bucket, spray, shape auto-correction, and shape move/resize.

## Answers

### 1. Colour
- **Choice:** **Both** — keep the 8 voice commands (`màu đỏ/cam/vàng/xanh lá/xanh dương/tím/đen/hồng`) AND wire an always-accessible **8-swatch visual strip** (point + `"chốt"`, ≥70 px targets with Vietnamese labels on hover). Keep **8 presets** (no more). Show **current colour** directly on the cursor's **centre dot + thin outer halo** (keeping the phase ring/dash tag distinct for WCAG 1.4.1) and as an active outline on the swatch strip.
- **Why:** Speech eliminates neck trips across the screen for frequent colour switches, while visible swatches prevent recall failures (e.g., forgetting `"xanh lá"` vs `"xanh dương"` when `"xanh"` is rejected as `ambiguous`). Cursor-embedded ink feedback avoids saccades away from the drawing point.
- **Rejected:** Voice-only (high memory load on first use); eyedropper (high neck-aiming cost on 3 px strokes for 8 known colours); >12 colours (ASR grammar confusion and sub-70 px buttons).
- **Risk:** Adding 8 swatches permanently shrinks canvas height by ~76 px on 1366×768 unless collapsed behind the Menu button or placed in a slim side rail.

### 2. Brush types
- **Choice:** **3 tools** — **Pen** (solid opaque stroke, `"bút vẽ"`), **Highlighter** (wide translucent stroke ~20 px at 0.35 alpha, `"bút nhớ"`), and **Shape Eraser** (point + `"chốt"` deletes the topmost shape under cursor, `"tẩy"` / `"xóa hình"`). Choose by voice or 3 visible buttons. **Cut** marker (covered by Pen + thick width), fill bucket, and spray.
- **Why:** Pen + Highlighter let a novice shade a card in seconds without tedious head-scribbling; Shape Eraser fixes non-LIFO errors without undoing good strokes. Fill bucket breaks on open freehand paths in vector `DrawOperation[]`, and spray encourages tiring neck-wiggling.
- **Rejected:** Pixel/bitmap eraser (breaks vector undo/redo in `history.ts`); separate Marker brush (redundant with Width presets); Fill bucket & Spray (high algorithmic/undo complexity for 3.5 days).
- **Risk:** Highlighter requires per-operation `alpha` in `render/index.ts`; Shape Eraser needs generous ~16 px hit-test padding so thin lines aren't painful to target with the head.

### 3. Width
- **Choice:** **3 presets** — **Mảnh (3 px)**, **Vừa (8 px)**, **To (18 px)** via `"nét nhỏ"`, `"nét vừa"`, `"nét to"` or 3 buttons, with **live preview at the cursor** by scaling the cursor centre dot to `widthPx` (capped and white-outlined for contrast; shrinking back to 3 px when hovering toolbar controls).
- **Why:** Two presets (`3, 8 px`) lack bold fill/outline range, while spoken numbers (`"nét năm"`) introduce ASR `bad-number` rejections and `px`/`cm` confusion. Live cursor dot sizing prevents wrong-width surprises before committing.
- **Rejected:** 2 presets (too narrow for a card); spoken numbers (extra grammar ambiguity and latency); 4+ presets (hard to distinguish visually and verbally).
- **Risk:** An 18 px dot can obscure exact endpoint alignment when precision-placing a corner; mitigate with a hollow hairline cross inside the width dot.

### 4. Freehand with the head
- **Choice:** (a) **Smoothing:** spatial decimation (`≥ 4 px` chord distance) + quadratic midpoint curve interpolation on render/commit (fixing raw 30 fps `lineTo` polygons). (b) **Pen down/up:** `"vẽ tự do"` (pen down) → `"xong"` (pen up), plus **mid-stroke pause/resume** (`"tạm dừng"` / `"vẽ tiếp"`, or `"giữ"` / `"thả"`) and a toolbar toggle button. (c) **Shape auto-correction:** **none** (users already have exact spoken shapes).
- **Why:** VoiceDraw (Harada et al., 2007) showed breath pauses and vocal fatigue break single-shot strokes if users cannot pause mid-stroke without lifting the pen; raw head polylines amplify micro-tremor, whereas spatial decimation + midpoint curves smooth jitter without adding pointer lag.
- **Rejected:** Dwell pen-down (Midas Touch while scanning canvas); blink pen-down (eye fatigue + false triggers); auto-straightening freehand (unexpectedly snaps intentional organic curves).
- **Risk:** Mid-stroke pause adds a sub-state where users may forget the pen is armed; require a prominent cursor tag (`TẠM DỪNG — nói "vẽ tiếp" hoặc "xong"`).

### 5. Editing
- **Choice:** Keep **1-operation Undo (`"hoàn tác"`) + Redo (`"làm lại"`)** + wire the existing **History strip** (`statusDock.ts`), and add **Delete shape under cursor** (`"xóa hình"` / Eraser mode) recorded as one undoable operation. **Cut** move/resize of existing shapes.
- **Why:** Strict LIFO undo punishes novices who spot an early mistake after drawing 3 later shapes. Delete-under-cursor resolves non-LIFO errors in one step and stays reversible via Undo. Move/resize demands sub-70 px handles and sustained neck dragging.
- **Rejected:** Sub-stroke partial undo (unpredictable split boundaries); Move/resize handles (severe neck strain and high implementation risk in 3.5 days); pixel eraser.
- **Risk:** Overlapping shapes make deletion ambiguous; mitigate by lighting up the single topmost candidate with the existing dashed red `removalPreview` on hover before `"chốt"` / `"xóa hình"`.

### 6. Minimal memory load
- **Choice:** **"Say it or point at it"** — every essential command has both a short phrase and a ≥70 px on-screen button showing its spoken hint, and trim `wordsCard.ts` help to a **4-word Quick Start** (`hình …` / `vẽ tự do`, `màu …`, `xong` / `chốt`, `hoàn tác`).
- **2-minute novice target:** With **4 core words**, a first-time user can draw a card (background circle, square/pumpkin, freehand detail, 2–3 colours, undo a slip, export PNG) within 2 minutes.
- **Rejected:** Voice-only (fails on recall errors like `"xanh"` or `"nét dày"`); on-screen-only (forces constant neck travel to top toolbar for every colour/width/undo action).
- **Risk:** Extra on-screen targets crowd 1366×768; keep secondary actions (`History`, `Export`, `Recentre`) in the top bar and group Colour/Brush/Width behind one toggleable `"Bảng màu & nét"` (`Menu`) rail.

### 7. Blink / mouth
- **Choice:** **Do NOT use eye blinks (`eyeBlinkLeft/Right`)**; keep `jawOpen` **off by default in Words mode** and reserved exclusively for `Voice_Rest` mode (`Switch to Voice-Rest` in `statusDock.ts`). If used in `Voice_Rest`, keep existing thresholds (`MOUTH_OPEN_S_ON: 0.20`, `JAW_MIN_MS: 250`, `JAW_MAX_MS: 600`, `TALK_TOGGLES: 3` block).
- **Why:** Spontaneous blinks (10–20/min) cause frequent false triggers; intentional long blinks cause rapid ocular fatigue and break under eyeglasses (Jacob, 1991; Majaranta & Räihä, 2002). Speech triggers `jawOpen` continuously, risking double-fires when Vosk fast-path already executes in 150–350 ms.
- **Rejected:** Blink-to-click or wink pen-up/down (high false-positive rate + eye strain); simultaneous mouth confirm in Words mode (speaking triggers mouth open).
- **Risk:** Users experiencing vocal fatigue mid-session need a silent escape hatch — wiring `statusDock`'s `Switch to Voice-Rest` button solves this without polluting Words mode.

### 8. Order of work for the deadline (3.5 days; 6 ranked items + cuts)
1. **Wire `onAction` + Menu/Palette targets (6–8 h):** Pass `onAction` in `app.ts`, render `Menu` cells (8 colours, 3 widths, shapes/freehand/eraser) in `layout`/`screens.ts` so both clicking and `"chốt"` work, and enable `statusDock` (`Undo`/`Redo`/`Voice-Rest`).
2. **Active colour + width cursor preview (2–3 h):** Render current `ink.colour` and `widthPx` on the cursor in `overlay.ts` (keeping phase ring/tag accessible).
3. **Freehand curve smoothing + mid-stroke pause (4–5 h):** Add ≥4 px point decimation + quadratic midpoint smoothing in `render/index.ts`, plus `"tạm dừng"` / `"vẽ tiếp"` (and `"giữ"` compatibility) during `Free`.
4. **3rd width (`18 px` / `"nét vừa"`) + Highlighter (`"bút nhớ"`) (3–4 h):** Extend `state.ts`, `voiceIntent.ts`, and `DrawOperation` alpha support.
5. **Object-level `"xóa hình"` / Eraser + hover preview (4–5 h):** Add topmost-hit deletion using existing `removalPreview` highlight and undoable history entry.
6. **2-minute Quick Start & real-browser smoke (4 h):** Simplify `wordsCard.ts` help to the 4 core words, align `Pumpkin` default vs `"màu cam"`, run Playwright + real mic/camera card test.
- **Cut:** Eyedropper, fill bucket, spray, freehand shape auto-correction, move/resize shapes, numeric spoken widths (`"nét năm"`), and blink triggers.

## Evidence
- **Day-2 buttons & overlays unwired:** `confirmed-from-code` ([app.ts:103-120](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L103-L120) omits `onAction`; [screens.ts:371,470,532](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L470) disables `extraButtons` and `dock` without `onAction`; `overlay.kind === 'Menu'` has no DOM renderer).
- **Current colours, widths, and cursor feedback:** `confirmed-from-code` ([state.ts:14-26,44](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/state.ts#L14-L44) defines 8 colours defaulting to `Pumpkin` and 2 widths `[3, 8]`; [overlay.ts:260-282](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/overlay.ts#L260-L282) paints cursor only in phase colours `#2563EB`/`#15803D`/`#C2410C`, hiding active ink colour and width).
- **Raw freehand rendering & parser rules:** `confirmed-from-code` ([render/index.ts:29-32](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/render/index.ts#L29-L32) draws unsmoothed `lineTo` segments; [voiceIntent.ts:46-76,234](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L46-L76) defines closed shapes, `"màu "` prefix, `"xanh"` ambiguity; [spoken.ts:66-67,117](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L66-L67) sets 150/350 ms fast-path and 100 ms pointer latch lead).
- **Existing thresholds & blendshapes:** `confirmed-from-code` ([landmarker.ts:18](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/camera/landmarker.ts#L18) enables blendshapes; [constants.ts:89-93,114,150-177,196](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-dsp/src/constants.ts#L150-L177) sets `YAW_RANGE_DEG: 22`, `NECK_WARN_DEG: 12`, `MIN_TARGET_PX: 70`, `JAW_MIN_MS: 250`, `JAW_MAX_MS: 600`, `TALK_TOGGLES: 3`).
- **Midas Touch, moving never draws, visible palette & stamping:** `literature` (Hornof & Cavender, CHI 2005 — *EyeDraw*; Jacob, ACM TOIS 1991).
- **Vocal fatigue, mid-stroke breath pauses, and cursor state in voice drawing:** `literature` (Harada, Wobbrock, & Landay, ASSETS 2007 — *VoiceDraw*; Harada et al., CHI 2009 — *Vocal Joystick*).
- **Head-tracking neck strain, micro-tremor smoothing, large targets & visual toolbars:** `literature` (Betke, Gips, & Fleming, IEEE TNSRE 2002 — *Camera Mouse*; Casiez, Roussel, & Vogel, CHI 2012 — *1€ Filter*).
- **Blink false-positives/ocular fatigue & complementary speech+pointing:** `literature` (Majaranta & Räihä, ETRA 2002; Oviatt, CACM 1999).
- **2-minute novice completion with 4 words & 3.5-day effort estimates:** `inference` (based on current codebase readiness and complexity of each change).

## Disagreements to watch
- **Audio/ASR seat** may argue against adding new Vietnamese phrases (`"nét vừa"`, `"bút nhớ"`, `"xóa hình"`, `"tạm dừng"`) to `VOICE_VOCABULARY` to avoid acoustic confusion in Vosk's grammar. Counter: keep `"say it or point at it"` so toolbar buttons guarantee reliability even if a phrase is dropped or misheard.
- **Vision/CV seat** may propose blink/wink pen-down (`eyeBlinkLeft/Right`) for instant zero-latency freehand toggling. Counter: 10–20/min involuntary blinks + glasses glare + eye fatigue will break freehand trust faster than 150–350 ms voice latency.
- **Architecture/Scope seat** may want to cut Highlighter and `"xóa hình"` completely to freeze features now. Counter: wiring `onAction` + cursor ink feedback + freehand smoothing are non-negotiable P0 usability fixes; Highlighter and `"xóa hình"` can be items #4–5 and dropped only if #1–3 slip.
