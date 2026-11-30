# Prototype notes (Phase C, W1.2, 2026-11-29)

Run: `cd docs/clarification/product && python3 -m http.server 8000 --bind 127.0.0.1`, then open `http://127.0.0.1:8000/prototypes/`.
Static HTML/CSS/JS, no dependencies, no build, no network requests, no microphone. Shared code: `shared/vj-sim.js` (input simulator, dwell detector, HUD binding, calibration runner). Styles: `../design-system/tokens.css` + `components.css`.

## Simulated input (same on all pages, labelled "SIMULATED INPUT" on screen)

| Key | Simulates |
|---|---|
| hold `1` / `2` / `3` / `4` | voicing "ee" ↑ / "ah" ↓ / "oo" ← / "er" → |
| `Shift` held | louder: +7 dB above Release_Level instead of +2.8 dB |
| two digit keys held | ambiguous sound: posteriors split ~45/45 → Confidence below 0.6 (C1/C2: motion gate closes; C3 BLEND: diagonal glide) |
| hold `0` | audio stall: no frames; after 500 ms velocity → 0 and the stall alert shows |
| no key | silence (−4 dB): Voice_Gate closes at ≤ 0 dB (hysteresis, Gate_Margin 2 dB) |

Values are prototype defaults taken from the spec vocabulary (Gate_Margin 2 dB, Speed_Range 6 dB, Confidence_Threshold 0.6, Dwell 600 ms, Stall 500 ms). They are **not** tuned values (HYPOTHESIS).

## What each prototype demonstrates

| Prototype | Screens | Journey covered end to end | Hands-free undo / stop / mode switch |
|---|---|---|---|
| `voicedraw-fitts/` (C1) | Calibrate & Check → Voice Studio → Fitts Benchmark | Start Mic (only pointer gesture) → auto-stepping calibration (2 s silence, 4 sounds, 20 voiced frames or 2.5 s cap, one auto-retry, fail with reason) → separability check (Re-record / Continue anyway + LOW SEPARABILITY flag) → draw by voice (pen down only in Draw mode **and** voice gate open, so silence lifts the pen) → Freeze 3 s with countdown → Undo / undoable Clear → Export PNG (local download) → 12-trial dwell Fitts block with live bits/s (ID = log2(D/W+1); MT includes dwell) and the CHI 2009 disclaimer text | Undo, Clear, Draw/Move toggle, Recalibrate, Next screen, Stop Mic — all dwell targets |
| `vocaldeck/` (C2) | Setup & Calibration → Workbench → Pin Review | Calibrate → dwell Pan mode → voice pans an inline "Haunted Manor wiring" SVG under a fixed reticle; two-zone loudness (≤ 3 dB Crawl 60–150 px/s, louder Fast Pan 480 px/s); Fine Gear halves speed; Zoom ±; Drop Pin at the reticle; mini-map → Pin Review with annotated canvas preview, jump-to-pin dwell targets, PNG download | Pan→Cursor by **2 s silence (stillness ring on the reticle)**; Cursor→Pan, Undo Pin, Back, Recalibrate, Stop Mic by dwell |
| `vocalhaunt/` (C3) | Calibrate & Glide Check → Haunted Escape → Summary | Calibrate → 360° glide compass needle from posterior blending (`vx = p_er − p_oo`, `vy = p_ah − p_ee`) → steer the lantern past 2 patrolling ghosts (contact → respawn at last SAFE alcove), walls count bumps, Shift = dash → EXIT → summary (time, bumps, catches, diagonal-glide share, mean confidence) | Pause by **steering into a SAFE alcove and staying silent 0.6 s**; the pause overlay has ≥ 96 px dwell tiles: Resume, BLEND/CARDINAL toggle, Restart level (undo the run), Recalibrate, Stop Mic |

## What is faked

- **All audio.** No `getUserMedia`, AudioWorklet, MFCC or Gaussian. Energy and posteriors are synthetic curves driven by keys, smoothed (40 ms energy, 80 ms posterior time constants) with small jitter.
- **Calibration** stores nothing and trains nothing. "Voiced frames" are counted at 100 frames/s while the gate is open, so each sound step finishes in ~0.2 s of holding a key. That is the spec's 20-frame rule taken literally (HYPOTHESIS: the real step will feel slower).
- **Separability** is fake: it reports LOW (0.31) only when the same key was used for two sounds, otherwise a fixed pseudo-distance (1.4–2.2).
- **Fitts**: one 12-trial block, 3 target widths (72/96/110 px), alternating sides. No error trials (with dwell selection a miss cannot happen; the error-rate field from the concept wireframe is omitted).
- **C2 document** is a generated inline SVG, not a user-loaded file; the loaders (`FileReader`, drag-drop, video scrub) are not built.
- **C3** has one level, simple sine-path ghosts and axis-separated wall collision. The BLEND motion gate uses the top-two posterior mass ≥ 0.75 (my choice; the concept does not define a gate for blending). Opposite sounds (ee+ah) cancel to zero instead of jittering.

## Known gaps

| Gap | Impact |
|---|---|
| C3 **Voice Theremin** screen not built (P1 in the concept; needs Web Audio + headphone gate) | The third wireframe screen was replaced by the run summary |
| C2 local file loading, PDF, media scrubbing | Out of scope for a clickable prototype |
| C1 "Re-record" re-runs the whole calibration, not only the closest sound | The spec flow re-records one sound |
| No 1366×768 / zoom-200 % pass; layouts collapse to one column under 1100 px but were only checked at 1440×1000 | Possible overflow on the demo laptop (UNKNOWN) |
| No screen-reader run (NVDA/Orca); only structure (`role=status`, `role=alert`, labelled sections, `aria-pressed`) | UNKNOWN real announcement quality |
| Dwell targets are real `<button>`s, so mouse clicks also activate them (pointer fallback) | Intended; it makes demo recovery easy |

## Findings the prototypes surfaced (for the owner / spec debate)

1. **Midas touch is real at 600 ms with spec-R8.1 dwell.** In the first headless run the driver moved the cursor in short bursts (with pauses between key events). The cursor dwelt on targets it was only crossing: in C2 it landed on Zoom+ on its way to Pan mode (doc already at `scale(1.4)` before the Zoom check). With continuous key holds the same journey passed. A real voice with pauses for breath behaves like the burst driver. Mitigations to debate: dwell counts only while the voice gate is closed ("silence dwell"); travel lanes kept clear of targets; a larger dwell for destructive targets (MEASURED in this session, headless; not with a human).
2. **Mode-exit traps.** Leaving C2 Pan mode needs a non-target action, because the cursor is hidden. I used a 2 s silence ring. If the cursor came back where it was (on the Pan button), it would re-trigger Pan after 600 ms, so it comes back at the reticle. The same pattern applies to C3 pause.
3. **Draw-mode travel strokes (C1).** Steering from the canvas to the dock in Draw mode draws a line to the canvas edge. Users will need Move before every trip to the dock, or Undo after it. This is a known VoiceDraw property and costs extra dwells.
4. The C3 diagonal needs two classes held at once. A real vowel glide passes through intermediate formants that may not split ~50/50 between two calibrated classes (UNKNOWN; this is the concept's main untested risk).

## Verification done (2026-11-29, this session)

| Check | Method | Result |
|---|---|---|
| All 4 pages load, assets 200, no console errors/exceptions | `python3 -m http.server --bind 127.0.0.1` + `chromium --headless=new --dump-dom` with `--enable-logging=stderr`. Found and fixed one TypeError in `vocalhaunt/app.js` (trail drawn before first run) and favicon 404s (`<link rel="icon" href="data:,">`) | PASS after fixes. Only unrelated Chromium `mime.cache` system log lines remain |
| End-to-end journeys driven by simulated keys | Node 26 script over the Chrome DevTools Protocol (no Playwright): keyDown/keyUp events, steering the cursor onto targets and holding still for dwell | 27/27 checks PASS, 0 console errors. C1: calibrate, studio by dwell, Draw toggle, stroke drawn, Undo by dwell, Freeze, stall alert on/off, Fitts by dwell, 2 trials (0.66 bits/s), Stop Mic by dwell. C2: calibrate, workbench, Pan mode, voice pans doc, 2 s silence returns cursor, Zoom 140 %, pin, review list + preview, Stop Mic. C3: calibrate, glide 1+4 points up-right, game by dwell, alcove silence pause, Resume by dwell, game clock runs |
| Network | http.server log shows only same-origin requests to the prototype files | No external requests |
| Contrast | Python WCAG ratio script over all token pairs (table in `DESIGN-SYSTEM.md` §4) | All text ≥ 6.1:1, borders ≥ 3.05:1 |
