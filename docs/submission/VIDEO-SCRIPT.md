# Demo Video Script — Vocal Joystick Web (≤ 2:50)

> **Rule check (`kiroween-research/competition/rules.md`, `judges-brief-2026-11-24.md`):** Public YouTube video **< 3 minutes** (target **2:40–2:50**), recorded on the target laptop running the real working product.
> **Evidence rule (`.kiro/steering/evidence.md`, `final-design.md` §5):** Only cite numbers actually measured on the exact test/take shown. Shots requiring the finished `apps/web` product are tagged **[NEEDS FINISHED PRODUCT]**.

Total planned runtime: **2:45 (165 seconds)** — leaves a 15-second safety buffer under the 3:00 hard cap.

---

## Shot List

### 0:00 – 0:20 (20 s) · Shot 1: The Resurrection Hook & Why Voice-Only Failed
- **Visual:**
  - `0:00–0:08`: Quick split/overlay of the 2005–2011 UW *Vocal Joystick* / *VoiceDraw* papers (Bilmes et al., 2005; Harada et al., 2007/2009) next to a "Windows XP / C++ — no maintained release" card, fading into **Vocal Joystick Web**'s Resurrection header (`"revives the University of Washington Vocal Joystick, Bilmes et al. 2005–2011, in your browser, no install"`).
  - `0:08–0:20`: Cut to a brief graphic/log clip from our live test `H1 v2` (`h1-quiet-2026-11-30T02-31-01-897Z.json`) and `H2` (`h2h3-log-live-...json`): *"99.3% voiced frame accuracy — yet holding vowels made my throat hoarse in ~5 minutes, and dwell clicking caused 10 accidental hits vs 3 intended."*
- **Narration (EN):**
  > "Between 2005 and 2011, UW's Vocal Joystick turned non-speech vocalizations into hands-free mouse and drawing control—then vanished with Windows XP. We brought it back in the browser. On studio recordings, our JS DSP hit 98.6% accuracy. On my own mic, sustained vowels hurt my throat in five minutes, and dwell clicking misfired 10 times out of 13. So we kept the fast vocal tokens—and paired them with head pointing and jaw verification."
- **Source needed:** Existing paper PDFs/screenshots + `H1`/`H2` log stats + **[NEEDS FINISHED PRODUCT]** title screen.

---

### 0:20 – 0:45 (25 s) · Shot 2: Fast On-Device Calibration (`~30 s` / 3 Short Sounds + Pose)
- **Visual:** **[NEEDS FINISHED PRODUCT]**
  - Screen recording + webcam PiP of clicking **Start** (the only pointer/keyboard gesture), showing 2 s silence capture (Noise Floor + Neutral Pose + closed-mouth baseline), followed by teaching 5 short `ah`, `ee`, `oo` bursts (~250 ms each) and 3 comfortable jaw openings (`Voice-Rest` baseline), ending with the Separability check passing.
- **Narration (EN):**
  > "One click starts the mic and camera locally. In under a minute, it learns my room's noise floor, my neutral head pose, and just three tiny sounds—`ah`, `ee`, and `oo`—plus my jaw range. No holding long notes."

---

### 0:45 – 1:30 (45 s) · Shot 3: Live Hands-Free Drawing of a Halloween Card + `ee` Clutch + `oo` Undo
- **Visual:** **[NEEDS FINISHED PRODUCT]**
  - Full-screen canvas (`Voice Studio`, Halloween/Lantern theme) with hands visibly away from mouse/keyboard in webcam PiP.
  - `0:45–1:00` (**Two-point Circle & Line**): Point head to **Circle** on toolbar → short `ah` (note `jawOpen` gate bar + `ah` bar lighting up together). Move head to canvas centre → `ah` places point A (live preview ring follows head, user takes a normal breath) → `ah` places point B → pumpkin body committed.
  - `1:00–1:20` (**Clutch Demo — `ee`**): Aim toward the bottom-right corner/toolbar edge where neck angle gets uncomfortable → say `ee` → cursor freezes in **Held** state with lock icon and anchor marker (preview stays frozen). Turn head comfortably back toward screen centre → say `ee` → brief **Reanchor** ring → cursor resumes from the exact held pixel with zero jump! Place point B to finish a Line.
  - `1:20–1:30` (**Mistake + `oo` Undo**): Intentionally place a stray line → say `oo` → shape disappears cleanly from the two-stack history strip; export **PNG** (`"Saved ..."` banner + resulting Halloween pumpkin card on screen).
- **Narration (EN):**
  > "Moving never draws—only an intentional `ah` fused with jaw opening places a point, latched 100 milliseconds before speech so talking never drags the cursor. Reaching the edge of the screen? Say `ee` to clutch-lock the cursor, relax your head back to center, and say `ee` again to resume with zero jump. Made a mistake? `oo` undoes one full shape. One last click exports the Halloween card as a PNG."

---

### 1:30 – 1:55 (25 s) · Shot 4: Rain/Noise Robustness & Voice-Rest Silent Mode
- **Visual:** **[NEEDS FINISHED PRODUCT]**
  - `1:30–1:43` (**Noise & Speech Rejection**): Play background fan/rain noise or speak a normal sentence (`"Testing while talking out loud"`) while the live "What is heard" card shows the adaptive noise floor, YIN voicing, and room-relative SFM rejection reasons (`unvoiced`, `flat-spectrum`, `too-long`) — **0 accidental strokes or undos**.
  - `1:43–1:55` (**Voice-Rest Silent Mode**): Click/trigger **Voice-Rest** on the Voice-load HUD → silently open and close mouth (`250–600 ms`) to place a final detail on the card without uttering a sound, while speaking aloud is vetoed by the mic.
- **Narration (EN):**
  > "Outside a quiet lab, rain, typing, and normal conversation shouldn't draw. Our layered gate checks raw-PCM energy above an adaptive floor, YIN pitch voicing, room-relative spectral flatness, and jaw motion—ignoring ambient noise and full sentences. And if your throat gets tired, switch to Voice-Rest: a silent mouth open-and-close confirms points while the mic blocks accidental clicks when you talk."

---

### 1:55 – 2:15 (20 s) · Shot 5: Zero-Egress Privacy Proof
- **Visual:** **[NEEDS FINISHED PRODUCT]**
  - Side-by-side view of the live app + Chrome DevTools **Network** tab (filtered to `All` / `Fetch/XHR`) + CSP header (`connect-src 'self' blob:`), showing **0 off-origin requests** during active mic/camera drawing, and clicking **Stop Camera and Mic** so both indicators vanish and hardware tracks stop.
  - Brief flash of `PROVENANCE.md` / `VJ-PATCH` diff showing the patched MediaPipe telemetry logger.
- **Narration (EN):**
  > "Everything runs on-device in static files. We self-hosted MediaPipe and patched out its built-in telemetry logger, enforced by CSP. Open DevTools during live audio and face tracking: zero off-origin network requests, zero uploads—your voice and face never leave memory."

---

### 2:15 – 2:38 (23 s) · Shot 6: How Kiro Built & Verified It
- **Visual:** Real repository screenshots / terminal montage (available now, update gate screenshot once product tasks pass):
  - `.kiro/specs/vocal-joystick/` (`requirements.md` EARS + `design.md` 38 properties + `tasks.md` 14-task wave graph).
  - `.kiro/steering/` & `.kiro/agents/` (`vj-spec-review`, `vj-arch-review`, `vj-code-review`, `vj-test-builder`, `vj-h4-builder`) + `.kiro/hooks/` (`kiro-ledger.jsonl` showing 91 hook events).
  - Flash of `review0.json` / `review-mm.json` / `review-v2.json` (`block` findings that caught real spec/clock/probe bugs) and **[NEEDS FINISHED PRODUCT]** `scripts/gate.sh` returning `READY` with Vitest + Playwright green.
- **Narration (EN):**
  > "We built this with Kiro CLI's spec-driven workflow, 32 custom agents, and lifecycle hooks. Kiro's read-only spec and architecture reviewers caught real blockers—like missing audio receipt timestamps and test-probe leaks—before a single production line was written, while separate test-builder agents and our local gate script enforce paired property tests and Kiro code reviews on every task."

---

### 2:38 – 2:45 (7 s) · Shot 7: Close
- **Visual:** **[NEEDS FINISHED PRODUCT]** Final exported Halloween card PNG alongside the live deployed Vercel URL, GitHub MIT repo badge, and `"Not a medical device — built for Kiroween 2026 (Resurrection)"`.
- **Narration (EN):**
  > "Vocal Joystick Web: accessible, private, and back from 2005—right in your browser."

---

## Production Readiness Checklist for Recording
- **[READY NOW — can prepare B-roll]:** UW papers/dates, `H1`/`H2` failure logs, `PROVENANCE.md` telemetry patch, `.kiro/` spec/agents/hooks/review JSON screenshots.
- **[NEEDS FINISHED PRODUCT — block recording Shots 2–5 & final Shot 6/7 until done]:**
  1. Complete `apps/web` + `packages/*` vertical slice through Menu, Circle, Line, `ah`, `ee` clutch, `oo` undo, Voice-Rest, PNG export, and Light/Dark Lantern UI.
  2. Pass `Owner_Acceptance_Verdict` (`T1–T6`) and `scripts/gate.sh` `READY` verdicts.
  3. Capture live DevTools Network `0 off-origin` run + `docs/evidence/demo/` exported Halloween card PNG on the target laptop.
