# Interaction v3 debate — head, voice, mouth, blink

Status: DRAFT for red team (2026-11-30). Owner brief: stabilise head control first; add spoken parameterised
commands in Vietnamese ("hình vuông 4 cm" at the latched cursor); resolve speech-vs-head conflict; one unified
state machine. Deadline 2026-12-05 05:00 (VN).

Evidence labels: **M** measured (file cited), **S** synthetic simulation (estimate), **L** literature, **I** inference.

## 0. What the repo does today (confirmed by reading code)

| Area | Current behaviour | Source |
|---|---|---|
| Head mapping | Absolute: yaw ±22° → stage width, pitch +10/−14° → height. 1280 px stage ⇒ **29 px per degree** of yaw. | `packages/vj-vision/src/head.ts` `project()`, `constants.ts` head |
| Filter | One Euro (minCutoff 0.5 Hz, beta 0.05, dCutoff 1 Hz) then a fixed **4 px leash** (dead band). | `head.ts` `filterAngle`, `leash` |
| Snap | Magnet 24 px to controls / preview point. | R13.5 |
| Speech vs head | Fusion already latches the position at onset − 100 ms and shows it until decision. | `vj-fusion/src/fusion.ts`, R14.6 |
| Clutch / re-anchor / recentre / rest | Exists (Held, Reanchor with offset, Rest on face lost 500 ms / work-zone exit 1 s, Recentre 1 s look-at-centre). | `vj-vision/src/clutch.ts`, R13.6–9 |
| Voice commands | 3 self-recorded sounds → PLACE / CLUTCH / CANCEL via MFCC + DTW; bursts 120–700 ms, 300 ms pre-silence, plus mouth-motion confirmation. | R14, R20 |
| Shapes | Line, Circle by two points; no square/rectangle; no sizes; units are CSS px. | `apps/web/src/model/index.ts` |
| Blink | Not used anywhere. | grep `eyeBlink` → none |
| Real head traces | **None** recorded: H4 owner logs hold audio traces only. | `docs/experiments/h4/h4-log-*.json` keys |

Consequence: every head-stability number below is **S** or **L** until the owner records a pose trace (§6).

## 1. Head control (priority 1)

### 1.1 Problem size
- **L**: webcam face-pose trackers jitter on the order of 0.1–0.3° frame-to-frame; postural sway and breathing
  add slow drift of a fraction of a degree; speaking moves pitch by up to ~1° (jaw opening also biases
  MediaPipe pitch). At 29 px/°, 0.3° ≈ 9 px — larger than the 4 px leash and the size of a small target.
- **S** (`scratchpad/head/sim.mjs`, 20 seeds, jitter σ 0.12°, sway + 0.25 Hz breathing, speech bump 0.8°):

| Scenario | Current (One Euro + leash 4 px) | Adaptive settle (below) |
|---|---|---|
| Holding still: wander over 3.5 s | 3.5 px | **0 px** |
| Speaking 1.2 s while holding | 12.8 px | 8.8 px |
| Deliberate 0.4° nudge (11.6 px): reached 90% | 2/20 runs | 11/20 runs |
| Deliberate 10° move: t90 | 574 ms | 537 ms |

Reading: (a) stillness can be made perfectly stable; (b) no filter separates a 0.8° speech nod from a
deliberate 0.4° nudge by signal alone — speech must be handled by **latching**, not filtering; (c) sub-degree
precision cannot come from the absolute mapping at 29 px/° — it needs a **gain change**, not more smoothing.

### 1.2 Options

| Option | Comfort | Accuracy | False moves | Latency | Effort | Verdict |
|---|---|---|---|---|---|---|
| A. Keep One Euro + bigger fixed leash (8–12 px) | ok | worse: every move lags a step, fine moves impossible | low | + | trivial | reject — trades precision for stillness globally |
| B. **Adaptive settle with hysteresis**: enter "Settled" after speed < 2°/s for 150 ms, freeze; leave when deviation > max(0.2°, 3σ_jitter) or speed > 5°/s; σ learned online while slow; 120 ms glide on exit | good | same as today when moving, perfect when still | very low | none when moving | small, pure function in `vj-vision` | **adopt** |
| C. Relative mapping with acceleration (mouse-like CD gain) | good for precision | high | drift; needs frequent recentre | low | large rewrite of head + clutch + tests | reject for this deadline |
| D. **Fine mode** ("tinh chỉnh"): around the current cursor, gain ÷3 using the existing clutch offset machinery; auto-exit after the next PLACE/shape or "xong" | good | ~10 px/° ⇒ 0.3° jitter ≈ 3 px | low | none | medium (reuses offset) | **adopt (P1 after B)** |
| E. Dwell-based auto-stabilise only near targets (magnet) | — | already exists (24 px) | — | — | — | keep as is |

HCI/a11y view: B removes the main fatigue source (fighting jitter to hold still) without asking the user to
hold still longer; D gives precision on demand with one spoken word instead of a gesture to remember.
CV view: σ must be learned per session (camera, light, distance differ); thresholds are T3-tunable like the
existing One Euro constants. Architecture view: B is a pure stage between `filterPose` and `leash`, testable by
JSON replay (R13.10 stays true). Risk: a slow deliberate drift below 2°/s that stays inside the exit radius
is swallowed — that is exactly what D is for.

### 1.3 Recentre / re-anchor
Keep the existing Rest → stable 1 s → new neutral and the clutch re-anchor. Add voice words "căn giữa"
(recentre) and "nghỉ" / "tiếp tục" (Rest / resume through Reanchor so the cursor stays where it was and the new
posture becomes the reference). No automatic neutral drift compensation (it silently moves the target; I).

## 2. Spoken parameterised commands (priority 2)

### 2.1 Layers (owner requirement)
`ASR (text)` → `intent parser (pure, rule based)` → `validator` → `command system (existing session reducer)`.
No model ever executes anything; the parser emits a typed intent, the validator rejects or clamps, the
reducer applies it through the same path as a toolbar action (undoable).

### 2.2 Recogniser options (privacy rule: no audio-derived data leaves the browser; no AWS)

| Option | Vietnamese | Params (numbers) | Calibration | Latency | Resources | Integration | Verdict |
|---|---|---|---|---|---|---|---|
| Keep MFCC + DTW only | per-user templates | needs a template per phrase; cannot segment "hình vuông bốn xăng ti mét" | heavy recording | low | tiny | 0 | reject for params; keep for the 3 fast sounds |
| Keyword spotting (sherpa-onnx KWS) | needs vi KWS model; open vocabulary numbers awkward | weak | none | low | small | medium-high (custom WASM build) | reject |
| Web Speech API | good | good | none | low | none | low | **forbidden**: Chrome sends audio to Google |
| **Vosk small-vn + restricted grammar (WASM, Web Worker)** | Kaldi model trained on vi | yes: grammar lists number words, units, shapes, colours | none | streaming; final after endpoint (spike §2.3) | model ~32 MB zip, CPU only | low: `vosk-browser` (Apache-2.0) | **adopt if spike passes** |
| Whisper tiny/base via transformers.js (WebGPU/WASM) | tiny/base weak on vi; not streaming | yes | none | 1–3 s per utterance on CPU (L) | 75–150 MB, GPU optional | medium | fallback only |
| STT + local LLM (0.5–1B) for intent | — | — | none | +0.2–2 s per command (I) | 0.5–1 GB RAM | medium | reject: grammar is closed, rule parser is exact and instant |
| Local inference service / EC2 | — | — | — | network | cost | — | reject: rules forbid, adds latency |

Restricted grammar matters twice: it raises accuracy (the decoder may only output command words) and it lowers
false triggers on normal conversation (out-of-grammar speech decodes to `[unk]`, which the parser ignores).

### 2.3 Spike results
Machine: Ryzen 5 7535HS, 12 threads, 14 GB RAM. Python `vosk` (native, not WASM) with `vosk-model-small-vn-0.4`
(33.7 MB zip). Scripts: `docs/spec-debate/sim/{spike,conf,decode}.py`, phrases `sim/phrases.txt`.
Audio: espeak-ng `vi` and `vi-vn-x-south`, 15 commands + 5 chatter sentences, 16 kHz.

| Measure | Result | Label |
|---|---|---|
| Model load | 0.27 s (native) | M |
| Real-time factor, grammar decoding | **0.045** (22× faster than real time) | M |
| Real-time factor, free decoding | 2.2 (slower than real time on this synthetic audio) | M |
| Final result after the end of audio + 300 ms silence | p50 19.5 ms | M |
| Peak RSS (Python + model) | 276 MB | M |
| Exact command accuracy | grammar 3/30, free 2/30 | M, but **invalid proxy**: free decoding turns espeak "hình vuông bốn xăng ti mét" into "quyền cộng sản hồ chí minh" — espeak Vietnamese is unintelligible to the model |
| Word confidence separates chatter? | **No**: chatter words reach 0.98 under grammar | M |
| Chatter that becomes an action, first parser | 4/10 (e.g. "hôm nay trời đẹp quá" → "vuông đổi kích ba" → square 3 cm) | M |
| Chatter that becomes an action, anti-chatter parser | **0/10** | M (synthetic) |

Consequences: (1) speed and memory are fine; (2) accuracy is **unknown** until the owner speaks (T-asr);
(3) the grammar forces chatter onto command words, so false-trigger protection must come from the parser:
full-phrase heads ("hình vuông", "màu đỏ"), no very common words as commands ("thôi", "bỏ", "đặt", "đường"),
only filler words around the command, several command words → silent refusal. WASM in the browser will be slower
than native (I); the RTF margin (22×) leaves room.

### 2.4 Command grammar (closed vocabulary)
- Shapes: `hình tròn`/`tròn` [`bán kính` N | `đường kính` N] [unit]; `hình vuông`/`vuông` [`cạnh`] N [unit];
  `hình chữ nhật` [`rộng`/`ngang`] N [unit] [`cao`/`dọc`] N [unit]; `đường thẳng`/`đường` [`dài`] N [unit].
- Units: `xăng ti mét`/`xen ti mét`/`phân`/`cm` (default when omitted), `mi li mét`/`li`, `điểm ảnh`/`pixel`.
- Numbers 0–999 in words: `không một … chín mười mươi mốt tư lăm năm trăm linh lẻ rưỡi phẩy`.
- Colours: `đỏ, cam, vàng, xanh lá, xanh dương, tím, đen, trắng, hồng, nâu` ("màu" optional).
- Edit: `hoàn tác`/`quay lại` (undo), `làm lại` (redo), `hủy`/`thôi` (cancel draft / overlay), `xóa hết` (needs
  confirm "chắc chắn").
- Pointer: `chốt`/`đặt` (PLACE), `giữ`/`thả` (clutch), `tinh chỉnh`/`xong` (fine mode), `căn giữa`, `nghỉ`,
  `tiếp tục`.

Semantics: a sized shape is created **centred at the latched cursor** (owner example) in one step.
Missing size → arm the existing two-point tool (centre = latched point, drag size, confirm) — consistent with
D-19, never a guess. Rectangle with one dimension → hint "thiếu chiều cao", no action. Line with length →
horizontal through the latched point (direction cannot be spoken compactly; two-point tool stays for others).

### 2.5 Units
Document unit = CSS px; **1 cm = 37.795 CSS px** (CSS absolute unit, 96 dpi). The exported PNG and the canvas
model use this. On-screen physical size depends on the display (zoom, DPI); the UI says "cm theo bản vẽ" and
shows the px value. Physical-screen calibration (credit card) is out of scope for this deadline.
Validation: 0.2 cm ≤ size ≤ canvas diagonal; the centre must be on the canvas; shapes may extend past the edge
(clipped), oversize → reject with the limit spoken back in the HUD.

## 3. Speech vs head conflict

| Option | False moves | Effort for user | Recovery | Verdict |
|---|---|---|---|---|
| **Latch at speech onset − 100 ms** (exists for bursts) extended to whole utterances; cursor shows a lock ring until the command resolves | none during utterance | zero | "hủy" | **adopt** |
| Freeze cursor for the whole recognition | same effect as latch but blocks re-aim if the user changes mind | zero | — | merged into latch (freeze display = latch) |
| Auto-detect hold intent (settle) | — | zero | — | adopt as §1 B; complements latch |
| Double / triple blink to lock | involuntary blinks 10–20/min (L) ⇒ double-blink false positives; eye fatigue; MediaPipe blink blendshape degrades with glasses and low light (I) | added gesture to learn | — | **reject** as default; no implementation now |
| Voice "giữ" / "thả" | low | one word | yes | adopt (exists as clutch sound; add word) |

Onset definition for utterances: first frame where the existing Voice_Gate opens for the segment that the ASR
finalises; position history is already 1 s, extend to 3 s (utterances are longer than bursts).

## 4. Unified interaction rules

### 4.1 Pointer states
`Waiting` → `Tracking.Moving` ⇄ `Tracking.Settled` (auto, §1 B) → `Latched` (speech onset; display frozen at
latched point until the utterance resolves, max 3 s) → back to Tracking.
`Fine` is a Tracking variant with gain ÷3 anchored at entry point. `Held` (clutch) and `Reanchor`, `Rest`,
`SafetyHold` (face lost / work-zone exit) keep their current meaning.

### 4.2 When the position is recorded
Always the latched position at onset − 100 ms of the command's audio (burst or utterance), or the current
settled position for dwell/mouth. Never the position at recognition time.

### 4.3 Arbitration (one audio segment ⇒ at most one command)
1. Safety first: face invalid / outside work zone / noise too high ⇒ no command, HUD says why.
2. Each voiced segment is offered to both channels. Burst detector (120–700 ms) decides at segment end + 60 ms;
   ASR decides at its endpoint.
3. If the ASR returns an in-grammar parse for the segment ⇒ ASR wins, the burst candidate is dropped.
4. If the ASR returns `[unk]`/empty or nothing within 400 ms of segment end ⇒ the burst candidate (if accepted
   by DTW + mouth fusion) executes. Cost: sound commands wait ≤ 400 ms (to be measured; if too slow, sound
   commands only when ASR is off).
5. Command lockout 400 ms after any command (existing).
6. `hủy` always wins over a pending draft; undo is always available and every spoken shape is one undo step.

### 4.4 Ignored input
Out-of-grammar speech, partial parses, numbers without a shape, colours while an overlay is open (applies to
the overlay), any audio in Voice-Rest (except veto), anything during SafetyHold.

### 4.5 Voice vs Voice-Rest
Voice: ASR + burst sounds. Voice-Rest: ASR off, mouth open-close = PLACE, toolbar via dwell; switch by saying
"nghỉ giọng" (Voice → Voice-Rest) or the Input_Mode control (back). Rationale: Voice-Rest exists for vocal
fatigue; keeping ASR on would defeat it.

### 4.6 Degraded modes
Face lost: existing SafetyHold/Rest. Noise: if the noise floor estimate is above the gate threshold for 2 s,
ASR is paused and the HUD shows "ồn quá — dùng menu"; menu + dwell + mouth still work.

## 5. Scope and order before 05/12

| Step | Content | Owner input needed |
|---|---|---|
| 1 | Settle stage (§1 B) + pose-trace recorder (JSON download, no network) | owner records 60 s: still / speak / small moves |
| 2 | Intent parser + validator (pure TS, property tests) | none |
| 3 | Sized shapes (square, rectangle, circle, line) + colour/undo intents through the reducer | none |
| 4 | Vosk worker + grammar, self-hosted model, latch over utterance, arbitration | owner speaks the command list once (accuracy table) |
| 5 | Fine mode (§1 D), voice words for recentre/rest | owner comfort rating |

Not claimed: comfort, real accuracy, real latency — only owner trials can show these.

## 6. Owner tests that only a human can do
- T-head: 60 s pose trace (still 20 s, read a sentence 20 s, aim at 5 small targets) — replay through both filters.
- T-asr: say each of ~25 commands twice in a normal room; record recognised text and latency (local log only).
- T-comfort: 10 min drawing session, rating 1–5 for neck, voice, frustration.

## 7. Red team A (agy, gemini-4-neon-high, `redteam-v3-A.md`) — responses

| # | Finding | Response | Decision |
|---|---|---|---|
| 1 | Settle swallows slow aiming; breakaway lurch; breaks R13.12; sim not in repo | Partly accepted. Re-ran the sim with a jump metric and a third variant (continuous adaptive leash, the reviewer's direction). Max per-frame jump on exit: settle 2.2–2.5 px vs current 1.2–1.9 px — no 10–26 px lurch (the reviewer's figure is the radius, not the jump; glide spreads it). Slow 0.4° nudge reached 90%: settle 9/20 misses, current 18/20, adaptive leash 20/20 (it absorbs the whole nudge and stops r px short at the end of every move). R13.12 does need amending. Sim copied to `docs/spec-debate/sim/head-sim.mjs`. | **Keep settle**, amend R13.12 (bound = leash while Moving; frozen while Settled). Final thresholds only after the owner head trace (key T, §6). |
| 2 | Utterance latch fails: unvoiced onsets (YIN 0.82), mid-phrase gaps, 1 s ring, face glitch aborts | Accepted. | Latch from **energy onset** (gate energy only, no YIN) of the utterance, minus 100 ms; history ring sized to 3 s by parameter; face validity checked at onset only (+ no Rest during the utterance); show a ring at the latched point, **do not freeze live tracking**. |
| 3 | Dual channel race: burst waits 400 ms (R5.5) and one phrase can fire twice | Accepted. | **Mutually exclusive input modes**: Sounds (existing bursts, Vocal Joystick identity), Words (ASR only, bursts off), Voice-Rest. No race, no wait. |
| 4 | Dead ends: manual Rest by voice cannot be left by voice; dwell does not exist; `xóa hết` confirm state missing; shapes in Held undefined | Accepted (dwell claim was my error). | Drop voice `nghỉ`/`tiếp tục` (look-away Rest with auto return already exists); `nghỉ giọng` only when Voice-Rest is calibrated, else HUD hint; drop `xóa hết` (undo + history cover it); in Held, spoken shapes/colour/undo apply at the held point (Held becomes the explicit "lock then speak" path). |
| 5 | Scope: Day-2 modules not wired (`stepClutch`, `createFusion`, `matchTemplates` have 0 references in `apps/web/src`), all gates NOT_READY; R16.1 forbids another runtime dependency | Confirmed by grep and `docs/evidence/gates/`. R16.1 conflict is real: adding `vosk-browser` needs an explicit spec amendment (the owner made ASR mandatory). | Words mode replaces burst+DTW+fusion on the drawing path, so it needs less of the unwired Day-2 code, not more. Amend R16.1 to allow `vosk-browser` + self-hosted model. Wiring of Day-2 Sounds-mode modules stays a separate track. |
| 6 | Fine mode fights absolute mapping, neck strain | Accepted. | Fine mode **out of the 05/12 release**. |
| 7 | §4.4 colour-in-overlay contradiction | Accepted. | Spoken colour always sets ink colour; overlays are closed by `hủy`. |

## 8. Red team B (agy, gemini-4-hydrogen-high, `redteam-v3-B.md`) — responses

| # | Finding | Decision |
|---|---|---|
| 1 | Flat word-loop grammar inflates confidence; chatter maps to command words | Confirmed by spike (§2.3). Parser anti-chatter rules (full-phrase heads, "màu" prefix, no very common words, fillers only around the head, several heads → silent refusal). Real-voice accuracy still unknown (owner T-asr). |
| 2 | Latch desync after Stop/Start; stale 5 s fallback | Controller resets on disable; ASR fed only in Voice Studio + live + Voice; `positionAt` returns null instead of the oldest sample. |
| 3 | "chốt" waits for Vosk's endpoint (no endpointer API in 0.0.8) | Measured 0.9–2.8 s in Chromium WASM. Fast path from partial results: one word after 150 ms quiet, complete commands after 350 ms; unsized shapes wait for the final; final deduped. |
| 4 | Number parser: "một trăm rưỡi", "một trăm hai" | Fixed (150, 120); duplicate rect dimensions → ambiguous. |
| c | Unimplemented colours in the grammar | Removed (trắng, nâu, xám). |
| c | Idle CPU / worker leak | Feed gating as #2; `dispose()` on destroy. |
| c | No visual cm reference | Open (post-deadline). |
| n | Dead "chấm" guard | Removed. |
