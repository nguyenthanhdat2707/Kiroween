# Design Document

## Overview

Vocal Joystick Web v1 is multimodal (owner-approved 2026-11-30, `kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md`; its "Phạm vi ngoài v1" lists what v1 excludes). The head is an absolute pointer. Three Chosen_Words (A1: any word or sound the user types for each Command, suggestions "ah", "ee", "oo") give PLACE, MENU and CANCEL. A sound becomes a Command only after the layered audio gate, a whole-sequence template match (A1; the Day-1 per-Frame Gaussian class match remains as the Gaussian_Fallback) and a fused mouth movement with a valid head aim. The cursor position is latched from just before the sound began, so speaking does not drag the point. Voice-Rest replaces "ah" with a silent mouth open-and-close (R10). Camera and microphone data stay in memory, and the self-hosted vision model never calls its vendor (R16).

- `packages/vj-dsp` (pure TS): framing, MFCC, level, YIN voicing, spectral flatness, floor, gate, classifier, Command_Detector, calibration, separability, fixtures, evaluation, verdict, sweeps, and the constants module. A1 adds `dtw.ts` (CMN features, DTW_Distance), `enrollment.ts` (Take consistency, arbitration, Distinctness_Check, leave-one-out distances, Reject_Threshold, word validation) and `templateMatcher.ts` (nearest Template, reject and margin rules), all pure.
- `packages/vj-vision` (pure TS): Head_Pointer, geometry, Fusion, Jaw_Gesture.
- `apps/web`: device adapters, pipeline, session, calibration controller, stores, VoiceDraw, HUD, owner log, Tuning_Panel, Robustness_Test, theme, screens. A1 adds `calibration/enroll.ts` (Enrollment runner), `calibration/verify.ts` (Verification_Round) and `ui/enroll.ts` (word choice, enrollment and verification views, rejection text).

The MFCC reference is `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js` (R6.1). Gate and pointer values come from `docs/experiments/h4/PROMPT-v2.md` (owner-approved); its evidence is `kiroween-research/runs/2026-11-30-filter-tuning/{cx,ag,kh}/findings.md` (cx voicing gate and floor, ag corrections, kh pointer smoothing). All values are **initial** and unmeasured on the combined build. Task 1 commits typed stubs of every signature below, with paired tests; an interface change is made here first.

### Reused ideas: re-implemented, credited

No file is copied. Each function carries `// credit: <repo> (<licence>) <path>, re-implemented, credited`; `tools/harness/check-credits.mjs` fails when a function in `CREDITED_FUNCTIONS` lacks it (R6.7).

| Function | Idea from | Licence |
|---|---|---|
| `yinVoicing` | Tokk `core/continuous/pitch.ts` (YIN, 40 ms, 1 − CMND) | MIT |
| `stepNoiseFloor` | Tokk `core/segment.ts` (floor falls at once, rises with a time constant) | MIT |
| `mahalanobisD2`, `d2Rejected` | Tokk `core/classify/knn.ts` (per-label p95 distance × 1.5) | MIT |
| `spectralFlatness` | Meyda `spectralFlatness` | MIT |
| `stepHeadPointer` | Tracky Mouse `headTiltYawRange` and dead-band | MIT |
| `rejectBasis`, `rejectThreshold` (A1) | Tokk `core/classify/knn.ts` (per-label p95 distance × 1.5), applied to leave-one-out DTW distances | MIT |

DTW with a Sakoe–Chiba band (Sakoe and Chiba, 1978) is a published algorithm implemented from its description; no code is borrowed, so `dtwDistance` carries no credit comment.

## Architecture

```mermaid
graph TB
  K[constants] --> F[framer, mfcc, level, yin, flatness]
  F --> G[floor + voice gate] --> B[Command_Detector]
  F --> M[gaussian, calibration, separability] --> P[profile]
  F --> T[take segmenter, dtw, enrollment, templateMatcher] --> P
  P --> B
  T --> B
  H[Head_Pointer] --> U[Fusion, Jaw_Gesture]
  F --> A[web: adapters] --> PL[pipeline] --> S[session] --> D[VoiceDraw, HUD, log, UI]
  B --> PL
  U --> PL
  TP[Tuning_Panel] --> PL
```

`theme/` imports nothing from the pipeline, `@vj/dsp` or `@vj/vision` (R11.6). `apps/web` uses the libraries only through those package names; `@vj/vision` imports `@vj/dsp` for types and constants only.

Per frame: the mic yields Frames (energy, voicing, flatness, MFCC); every camera result is a Head_Sample that drives the cursor; at Burst end the Command_Detector yields a candidate or a Rejection_Reason; Fusion joins the candidate with Position_History and mouth channels into one Command_Event (raw and latched position) or a Rejection_Reason; the session routes it (R8), steps VoiceDraw (R9), HUD (R15) and the log (R17).

### Enrollment to recognition (A1)

```mermaid
graph LR
  W[Chosen_Words, validateWords] --> S[Take segmenter, same core as Command_Detector]
  S --> C[CMN] --> E[stepEnrollment x ENROLL_TAKES]
  E --> CT[CommandTemplates: Templates, Intra, leave-one-out, rejectBasis]
  CT --> D[distinctnessCheck] --> P3[Profile v3, verified false]
  P3 --> V[Verification_Round on the runtime path]
  V -->|pass| PV[Profile v3, verified true, saved]
  PV --> R[runtime pipeline: Burst, CMN, matchCandidate]
  P2[Profile v2 or none of the above] --> G[Gaussian_Fallback path, Day-1]
  R --> EV[Command or unknown-sound / ambiguous]
  G --> EV
```

`usesTemplates(profile)` (schema 3) selects the matcher; schema 2 selects the Gaussian_Fallback. Templates, Chosen_Words and CMN sequences stay in memory and in the stored Profile only (R12.7, R20.8).

### Design decisions

**Position and command meet only in Fusion.** Sounds never move the cursor (R14).

**Layered audio gate (R4).** Per 10 ms hop: (1) `Frame_Energy` on raw PCM before pre-emphasis; (2) Noise_Floor seeded with the p70 of the 2 s silence, updated only while the gate is closed and voicing is below `YIN_OPEN_SCORE`, falling at once and rising with time constant `FLOOR_RISE_MS`; (3) open at energy ≥ floor + `ENERGY_OPEN_DB` and voicing ≥ `YIN_OPEN_SCORE`, hold at energy ≥ floor + `ENERGY_OPEN_DB` − `ENERGY_HYST_DB` and voicing ≥ `YIN_HOLD_SCORE`; (4) at Burst end: voiced fraction ≥ `VOICED_FRAC_MIN`, median flatness over 250–3500 Hz (FFT bins 8–112) ≤ `SFM_VETO`, mean d² ≤ `D2_FACTOR` × the class p95 (Gaussian_Fallback; for Profiles with Templates this check is the Reject_Threshold of the Template recognition below); (5) a gate open for `BURST_STUCK_MS` closes, the Burst is rejected, the floor resumes. Voicing is YIN on the latest 640 raw samples over lags 40–200 (80–400 Hz): the score is 1 − CMND at the first dip below the applicable threshold (`YIN_OPEN_SCORE` while the gate is closed, `YIN_HOLD_SCORE` while it is open), walked down to its local minimum, and 0 if CMND never dips below it. The first-local-minimum rule is not used: it rejects harmonic vowels (the first minimum at a sub-period lag scores 0.45 while the true period scores 0.99), whereas the dip rule passed 40/40 synthetic vowels and 0/40 noise (BUILD-ROOM 13:12; `docs/spec-debate/DECISION-dsp-day1.md` item 1). The Framer does not know the gate state, so each RawFrame carries both scores and the gate and tracker read the one for the current state. The floor does not learn from a neutral face (ag challenge #4).

**Template recognition (A1, R20).** The per-Frame Gaussian averages a word into one blob, so "ah" taught for "ee" was silently accepted. At Burst end the Command_Detector takes the MFCC vectors of the Voiced_Frames, applies CMN, and compares the sequence with every Template of each Command by DTW_Distance. Command_Distance = distance to the nearest Template (`MATCH_K`=1) or the mean over the two nearest (`MATCH_K`=2). The nearest Command is rejected as `unknown-sound` when its Command_Distance is above its Reject_Threshold (`rejectBasis` × `D_REJECT_FACTOR`); otherwise the candidate is `ambiguous` when the second-nearest Command_Distance is below `MARGIN_FACTOR` × the nearest, else accepted with the nearest Command. Boundaries: equal to the Reject_Threshold is accepted; equal to the margin product is accepted. `rejectBasis` is stored and the factors are applied at match time, so the two Tuning_Panel sliders (R18.2) take effect on the next candidate. Per-Frame checks of the Gaussian path (`VOTE_FRACTION`, `MEAN_POSTERIOR_MIN`, `CONFIDENCE_THRESHOLD`, `D2_FACTOR`) apply only to the Gaussian_Fallback. A schema 3 Profile still carries the Gaussian parameters, which keep the per-Frame diagnostics of R4.11 working. A schema 2 Profile uses the Gaussian_Fallback unchanged (R20.7). For a Profile with Templates the Burst length limit is `ENROLL_BURST_MAX_MS` instead of `MAX_BURST_MS` (R14.1), applied by `effectiveBurstParams`.

**DTW definition (R20.1, decided here).** Local cost is the Euclidean distance between two c1..c12 vectors. The accumulated cost is the minimum, over warping paths from the first to the last Frame with steps (1,0), (0,1), (1,1) inside the band |i − j| ≤ w, of the sum of local costs, with w = max(ceil(`DTW_BAND` × the longer length), |n − m|). The widening to |n − m| guarantees a path exists for any two lengths. The distance is that minimum sum divided by the number of cells on the minimising path, so a long and a short word are comparable and `CONSIST_ABS` is per Frame. Ties between equal sums go to the shorter path, which keeps the value symmetric. The sum, not the normalised value, is non-increasing as the band widens (Property 40). Cost: at most 70 × 70 cells per pair (700 ms), about 3 × 5 templates per candidate, negligible. CMN removes a constant offset per coefficient (channel and loudness colour) before comparison; c0 is already dropped.

**Enrollment and verification (A1, R1, R2).** `validateWords` refuses empty or duplicate words (trimmed, case-insensitive). Per Command, a Take is one Burst from the same segmentation core the runtime uses (R1.16), with `ENROLL_BURST_MAX_MS`. `stepEnrollment` is a pure state step: the second Take is compared with `CONSIST_ABS` alone (one accepted Take, no Intra_Distance yet); later Takes use max(`CONSIST_ABS`, `CONSIST_FACTOR` × Intra_Distance of the accepted Takes). A second Take that disagrees with the first is kept as tentative and the third Take arbitrates: if it agrees with one earlier Take, that pair is kept and the other discarded (one retry); if it agrees with both, the closer pair is kept; if with neither, the third Take is rejected (one retry) and the tentative Take stays. "Keep all three if all pairs agree" cannot occur, because a tentative Take already disagrees with the first. The window ends at `ENROLL_TAKES` accepted Takes, when `ENROLL_MAX_RETRIES` rejected or discarded Takes are used, or at `CAPTURE_TIMEOUT_MS`. It is saved only with at least `ENROLL_MIN_CONSISTENT` accepted Takes. After three Enrollments `distinctnessCheck` blocks a pair whose Cross_Distance is below `DISTINCT_FACTOR` × the larger Intra_Distance (R2.1). The Profile is then saved with `verified` false and the Verification_Round runs on the runtime path: the pipeline is built with `allowUnverified`, nine prompts (three per Command, seeded shuffle, seed logged), each resolved by the first accepted Command or rejection, or a timeout of `VERIFY_PROMPT_TIMEOUT_MS`. Pass needs at least `VERIFY_PASS` correct and no wrong-command acceptance; a rejection or timeout is a miss (R2.8). Only a pass saves `verified` true (R2.10).

**Head pointer (R13).** With `rel` = angle minus Neutral_Pose, yaw increasing toward the stage right: `x = W·(yawRel + YAW_RANGE_DEG)/(2·YAW_RANGE_DEG)`, `y = H·(PITCH_UP_DEG − pitchRel)/(PITCH_UP_DEG + PITCH_DOWN_DEG)`, angles filtered by One Euro in degrees. **Anchor:** the Neutral_Pose maps to y = 10/24 = 41.7% of the stage height from the top, 8.3 percentage points above the vertical centre; there is no separate anchor constant. The Leash moves the displayed point only when the filtered target is more than `LEASH_PX` away. A face with inter-ocular distance (landmarks 33–263) below `MIN_IOD_PX` is faceFound false. Face-lost timers start at the first faceFound sample after the streams start (start-up grace).

**Calibration cannot be skipped (R1.14).** Without a valid Profile the session disables voice and mouth sources, shows the banner and offers quick calibration. A schema 3 Profile with `verified` false keeps the Voice Studio closed and every Command source disabled outside the Verification_Round, with a banner (R2.10); a schema 2 Profile is accepted with a banner recommending a new Enrollment. A high Silence_Level only warns.

**Owner acceptance versus gate.** `scripts/gate.sh <task-id>` returns READY or BLOCKED per task, scoped to its `Owns:` paths, with paired tests required. `Owner_Acceptance_Verdict` (`docs/evidence/gates/owner-acceptance.json`) is PENDING, PASS or FAIL from `owner` reports only (R5.3–R5.5); `proxy` reports never change it. The submission gate (R6.6) also needs a Voice_Studio PNG in `docs/evidence/demo/` and R16. PENDING means data that does not exist yet (owner Fixtures, demo PNG); a missing test or failing code is BLOCKED, never PENDING.

**Self-hosted vision (R16).** `@mediapipe/tasks-vision` is the one runtime dependency: it provides in-browser face landmarks, the facial transformation matrix and blendshapes, and `tech.md` forbids a server alternative (no other engine was compared). Task 6.2 pins one exact version, copies wasm and the `.task` model to `apps/web/public/vision/`, and applies `tools/vision-patch/remove-usage-logger.patch` on `postinstall`. `check-vision-egress.mjs` fails the build when `odml.pa.googleapis.com` or another non-same-origin URL is in the Vision_Runtime output. CSP: `connect-src 'self' blob:; script-src 'self' 'wasm-unsafe-eval'`. The pinned version's behaviour is verified by the R16.4 test, not assumed from upstream issue #6407 (a user report on v1.2.2).

**Clocks (R3.6).** `audio/clock.ts` maps a worklet sample index to the monotonic clock as `t0 + index/16000`, with `t0` = `performance.now()` at the first block minus the block duration. Camera results use the capture time if the browser provides it, else the frame time plus the logged proxy offset.

### Project files (R25, owner-authorised 2026-12-01)

Source: `docs/spec-debate/v6/DECISION-project-files.md`. The file format is versioned JSON; no backend, no dependency.

- **Module `apps/web/src/storage/project.ts` (task 22.1).** Pure `parseProject` and `serializeProject` (no DOM), `createProject`, and `createProjectStore(storage)`, where `storage` is a `StorageLike` (`getItem`, `setItem`, `removeItem`) or `null`.
- **Types and keys.**
  ```typescript
  export interface ProjectInk { operations: readonly DrawOperation[]; colour: string; widthPx: number; shapeAssist?: boolean; symmetry?: boolean }
  export interface ProjectDocument { format: 'ghostbrush'; version: 1; canvas: { width: number; height: number }; draw: { ink: ProjectInk } }
  export type ProjectParseResult = { ok: true; project: ProjectDocument } | { ok: false; error: string };   // error = field path + reason
  export const PROJECT_KEY = 'ghostbrush.project';
  export const RECOVERY_KEY = 'ghostbrush.project.previous';
  export const PROJECT_LIMITS = { maxBytes: 10485760, maxOperations: 10000, maxPoints: 200000, maxRawDepth: 1 } as const;   // engineer-proposed guardrails, not owner-measured
  export const AUTOSAVE_DEBOUNCE_MS = 500;   // engineer-proposed
  export type ProjectStorageReason = 'unavailable' | 'denied' | 'quota' | 'unreadable' | 'invalid';
  export class ProjectStorageError extends Error { readonly reason: ProjectStorageReason }
  export interface ProjectStore {
    load(): ProjectDocument | null;          // throws ProjectStorageError; see Store semantics
    save(p: ProjectDocument): void;          // autosave key only
    recover(p: ProjectDocument): void;       // recovery key only
    previous(): ProjectDocument | null;      // recovery key, same read rules as load()
    discardUnreadable(): void;               // removes PROJECT_KEY only after load() threw 'unreadable'
  }
  ```
  `PROJECT_LIMITS` lives in `storage/project.ts`, not in the constants manifest, because the 22.1 Owns list does not include `constants.ts`. Moving them there later needs an `(extends 1.3)` edit.
  The `draw.ink` shape reuses `DrawOperation` and `VoiceDrawState` from `apps/web/src/model/index.ts`, unchanged. The document never stores `draw.phase`, `history` or `redo`.
- **Document shape and operations.** `DrawOperation` (`model/index.ts`) is the stored Operation. Committable tools are `Line`, `Circle`, `Rect`, `Square`, `Free`, `ErasePen`, `Curve` and the ids in `STAMP_TOOLS`. `EraseShape` is never stored, because production deletes shapes by removal (`eraseShapeOp`). Geometry is required per tool as stated in R25.3 (e). Optional fields `control`, `points`, `vertices`, `rawStroke`, `assistName`, `flipX`, `pairId` are kept as produced. `ErasePen` widths follow `max(ERASE_PEN_MIN_WIDTH_PX, width)`, so they are presets (16 or 32). Raw-stroke records nest at most one level, and the record they hold must not have `rawStroke`. Point count = `a`, `b`, `control`, `points` items and `vertices` items, summed over all records including raw strokes. Operation count includes raw-stroke records.
- **Validation order (first failure wins, error names the field path, e.g. `draw.ink.operations[12].colour`).** Byte size (UTF-8 byte length of the text or Blob size, before parsing), then `JSON.parse` in a try block, then format and version, canvas, ink fields, Operation count and kinds, per-tool geometry, finite numbers, point count, presets, nesting depth. Unknown keys on an Operation are rejected. Nothing is built until every check passes, so a failed open changes nothing.
- **Store semantics.**
  - `load()`: storage `null` returns `null`. Key absent returns `null`. `getItem` errors throw `denied` (SecurityError) or `unavailable`, and a read error is never treated as absent. An unparseable or invalid value throws `unreadable` and is left byte-for-byte unchanged. Per-document checks run first; failure is `unreadable`.
  - `save(p)`: storage `null` throws `unavailable`. Serializes with the limits (`invalid` if over), refuses while the stored autosave is unreadable (`unreadable`, because the stored value must stay untouched until discarded), then calls `setItem`. `QuotaExceededError` maps to `quota`, `SecurityError` to `denied`. It never touches `RECOVERY_KEY`.
  - `recover(p)` writes `RECOVERY_KEY` with the same serialization and error mapping. `previous()` reads it like `load()`.
  - `discardUnreadable()` removes `PROJECT_KEY` only if the last `load()` threw `unreadable`. Otherwise it does nothing. The UI never calls `removeItem` directly, so raw storage stays behind the store.
- **Reducer (`core/session.ts`).** `UiAction` `{ kind: 'load-project', draw: DrawState }`, with `draw` the validated state (`phase` Move, `ink` from the document). The reducer:
  - sets `draw` and forces `phase` Move;
  - rebuilds history with `historyFromOperations(draw.ink.operations)` (`core/history.ts`), so the last imported Operation is the newest entry and one Undo removes it through the normal undo path; redo is cleared;
  - closes the overlay and the History panel, and clears any preview point;
  - clears pending `centre` and `export` tags; `media` and `profile` tags are kept so a running device start or stop still resolves;
  - advances the context counter, so delayed commands and timers from before the load are ignored.
  It has no pointer, availability or screen precondition, so it works while the camera is off and from startup or calibration without starting media (R25.4).
- **Flows (`app.ts`).**
  - Save: allowed only in `phase.kind === 'Move'` (R25.7) and only on Voice Studio (R25.12). `createProject(draw, canvas)`, `serializeProject` (limits), download as `<name>.ghostbrush.json`, status "Download started". No storage write.
  - Open: size check, read, `parseProject`, draft check, `recover(createProject(current))`, then `load-project`, then the canvas-size warning. Open is also offered on the startup Settings without a profile, autosave or media. A valid file opened with no sound profile enters the Words workflow with no hidden automatic sound calibration. A `recover` failure stops the open before `load-project`.
  - Restore: `previous()`, then the Open path with the current drawing written to `RECOVERY_KEY` first. Voice Studio only (R25.12). Absent recovery shows "No previous drawing" and changes nothing.
  - Autosave: each completed change (committed Operation, colour or width, shape-assist or symmetry change) schedules `save` of `{ ink, phase: Move }` after `AUTOSAVE_DEBOUNCE_MS`. A draft in progress is not written and not discarded. `pagehide` saves synchronously. A `ProjectStorageError` sets a persistent status and does not report success. An `unreadable` state pauses autosave until `discardUnreadable()` runs after the user confirms "Discard unreadable autosave". A failed write keeps the completed work pending, and autosave writes it again after the next successful save or at `pagehide`. A successful `discardUnreadable()` re-arms any completed work still waiting for a save. The autosave snapshot's `canvas` is the current display canvas size, not the size of a seeded or opened file. If a valid autosave from another tab appears before the discard, it is preserved, autosave stays paused until reload, and the status does not say it was removed. An unreadable recovery value does not pause autosave of a valid `ghostbrush.project`.
  - Startup: `load()`, validate, dispatch `load-project`. `unreadable` shows the status and pauses autosave; `unavailable` or `denied` shows the status without pausing or writing.
- **Status texts.** Idle, "Download started", "Autosaved in this browser (not a file backup)", "Restored previous drawing", "No previous drawing", "Finish or cancel the shape first", the canvas-size warning naming the imported size and the current display size, and one error per `ProjectStorageError.reason`. The text never says "saved to disk". Status text is shown in a non-interactive panel that wraps without ellipsis clipping and does not change toolbar geometry.
- **Display canvas.** Operations are stored in the display canvas coordinate space (CSS pixels). Canvas size is not a physical size, and no rescaling or viewport fit is done. Multipage and zoom are not supported.
- **Large geometry.** Bounds of point sets (`operations.ts`, and the fallback bounds in `overlay.ts`) are computed by a loop, never by spreading an array into `Math.min` or `Math.max`, so a 200 000-point document never throws a RangeError. `PROJECT_LIMITS` is unchanged.
- **Tests.** Property and unit tests in `projectFiles.test.ts` use a fake `StorageLike` and seed 20261129. The Chromium spec `projectFiles.spec.ts` covers download, file input, reload and keyboard operation. Acceptance conditions are in task 22.2. Kiro test builder owns both files; Codex must never edit them.

## Constants module

`packages/vj-dsp/src/constants.ts` exports `CONSTANTS` (groups `dsp`, `gate`, `burst`, `enroll`, `head`, `fusion`, `voiceRest`, `hud`, `ui`), `TUNABLES` (name → `{initial, min, max}`) and `TUNING_STEP`. No other file declares a numeric threshold. Values are **initial** (PROMPT-v2 or final-design §2; A1 values from `docs/spec-debate/DESIGN-sound-enrollment.md`) unless marked *fixed* or *proposed* (no source; reason given). Tuning steps: T1 performance and egress, T2 command accuracy, T3 pointer and click offset, T4 spurious commands, T5 task time and voice load, T6 fatigue; RT1–RT6 are the Robustness_Test steps of R19. A1 defines no further step.

| Group | Constants (initial) | Step |
|---|---|---|
| dsp, *fixed* | `SAMPLE_RATE_HZ`=16000, `FRAME_LENGTH`=400, `HOP_LENGTH`=160, `PRE_EMPHASIS`=0.97, `FFT_SIZE`=512, `MEL_FILTER_COUNT`=26, `CEPSTRUM_COUNT`=12, `VARIANCE_FLOOR_EPSILON`=1e-3 | none (R6.1, R6.3) |
| voicing | `VOICING_WINDOW_SAMPLES`=640, `YIN_LAG_MIN`=40, `YIN_LAG_MAX`=200, `SFM_MIN_HZ`=250, `SFM_MAX_HZ`=3500 | RT1, RT4 |
| gate | `ENERGY_OPEN_DB`=8 (4–14), `ENERGY_HYST_DB`=3 (1–6) | RT1–RT3, T4 |
| gate | `YIN_OPEN_SCORE`=0.82 (0.78–0.90), `YIN_HOLD_SCORE`=0.72 (0.65–0.77, at least 0.05 below open) | RT1–RT4 |
| gate | `FLOOR_RISE_MS`=1000, `FLOOR_SEED_PERCENTILE`=0.70, `SILENCE_MS`=2000, `NOISE_WARN_DBFS`=−50 | RT1 |
| gate | `VOICED_FRAC_MIN`=0.6 (0.3–0.9), `D2_FACTOR`=1.5 (1.0–3.0, Gaussian_Fallback only), `D2_PERCENTILE`=0.95, `BURST_STUCK_MS`=1500 | RT1–RT4 |
| gate | `SFM_VETO`=0.5 (toggle; absolute median spectral flatness over 250–3500 Hz; used by the Day-1 tracker, R4.5 and Property 11). Task 12.2 replaces it with the room-relative check and removes this constant | RT1, RT2 |
| gate, *proposed* | `CONFIDENCE_THRESHOLD`=0.5 (a per-Frame vote floor; 0.5 excludes a two-class tie) | T2 |
| gate, *proposed* | `STALL_TIMEOUT_MS`=500 (five times the 100 ms latency target of R3.5) | T1 |
| burst | `END_SILENCE_MS`=60, `PRE_SILENCE_MS`=300, `MIN_BURST_MS`=120, `MAX_BURST_MS`=400 (Gaussian_Fallback; Profiles with Templates use `ENROLL_BURST_MAX_MS`, R14.1), `VOTE_FRACTION`=0.6, `MEAN_POSTERIOR_MIN`=0.75 (both Gaussian_Fallback only), `COMMAND_LOCKOUT_MS`=400 | T2, T4 |
| calibration | `COUNTDOWN_MS`=1000, `REST_MS`=2000, `FACE_FOUND_MIN`=0.8 (`TEACH_BURSTS` is replaced by `ENROLL_TAKES`) | T2 |
| calibration, *proposed* | `CAPTURE_TIMEOUT_MS`=15000 (R1.5: up to `ENROLL_TAKES` accepted plus `ENROLL_MAX_RETRIES` rejected Takes of at most 700 ms at 1.5 s spacing; bound 2000 + 3 × (15000 + 2000) = 53 s without restart, 2000 + 6 × 17000 = 104 s with one restart per Enrollment, R1.6), `SEPARABILITY_THRESHOLD`=0.3 (Gaussian_Fallback only; replaced by the value derived on Tuning_Takes, R2.3) | T2 |
| enroll (A1), *initial* | `ENROLL_TAKES`=5, `ENROLL_MIN_CONSISTENT`=4 (3–5), `ENROLL_MAX_RETRIES`=3 (1–5), `ENROLL_BURST_MAX_MS`=700 (400–1000) | T2 |
| enroll (A1), *initial* | `DTW_BAND`=0.2 (0.1–0.4), `CONSIST_FACTOR`=1.8 (1.2–3.0), `CONSIST_ABS`=0.8 per Frame (0.3–2.0; reset from the first owner session), `DISTINCT_FACTOR`=1.5 (1.0–3.0), `MATCH_K`=1 (1 or 2) | T2 sweep on Tuning_Takes (R20.9); not live sliders, because a changed `DTW_BAND` would not match the stored distances |
| enroll (A1), *initial* | `D_REJECT_FACTOR`=1.5 (1.0–3.0), `MARGIN_FACTOR`=1.2 (1.0–2.0) | T2 and T4 sweep (R20.9); also Tuning_Panel sliders (R18.2) |
| enroll (A1) | `VERIFY_PROMPTS`=9 (3 per Command, *fixed*), `VERIFY_PASS`=8 (*initial*), `VERIFY_PROMPT_TIMEOUT_MS`=5000 (*proposed*: long enough for the 1.5 s spacing and the countdown of a hesitant user) | none; the pass rule is owner-approved, RT4 re-tests recognition |
| head | `YAW_RANGE_DEG`=22 (15–35), `PITCH_UP_DEG`=10, `PITCH_DOWN_DEG`=14, `TURN_LOCK_DEG`=28 | T3, RT6 |
| head | `ONE_EURO_MIN_CUTOFF_HZ`=0.5 (0.1–2), `ONE_EURO_BETA`=0.05 (0–0.2), `ONE_EURO_DCUTOFF_HZ`=1, `LEASH_PX`=4 (0–10), `MAGNET_PX`=24 (0–24), `MIN_IOD_PX`=36 | T3, RT5 |
| head | `CAMERA_WIDTH`=640, `CAMERA_HEIGHT`=480, `CAMERA_FPS`=30, `FACE_LOCK_MS`=120, `FACE_REST_MS`=500, `WORK_ZONE_REST_MS`=1000, `RECENTRE_HOLD_MS`=1000 | T1, T3 |
| fusion | `LATCH_LEAD_MS`=100 (swept 0/100/150), `POSITION_HISTORY_MS`=1000, `LATCH_HOLD_MS`=100, `MOUTH_WINDOW_MS`=200, `CHANNEL_MOTION_FRACTION`=0.25 | T3 |
| voiceRest | `ARM_FRACTION`=0.5, `RESET_FRACTION`=0.25, `JAW_MIN_MS`=250, `JAW_MAX_MS`=600, `JAW_RESET_HOLD_MS`=100, `VETO_LEAD_MS`=300 | T3–T5 |
| hud | `HUD_WINDOW_MS`=120000, `HUD_COMMANDS_PER_MIN`=10, `HUD_OPEN_FRACTION`=0.10 | T5, T6 |
| ui, *proposed* | `MIN_TARGET_PX`=70 (large enough for a head pointer with 4 px leash and 24 px magnet; fits a 4 × 3 Menu grid at 1366 × 768), `SHAPE_MIN_PX`=40 (no zero-length shape), `ENROLL_WORD_MIN_PX`=32 (*fixed* by R1.5), `STAGE_MIN`=1366×768, `PNG_SAVED_MS`=3000 | T5 |

Removed because neither source has them: `Release_Headroom_dB`, `Gate_Margin_dB`, `Pitch_Anchor_Deg`, Work_Zone yaw ±20°. `Entry_Level` = floor + `ENERGY_OPEN_DB`; `Release_Level` = Entry_Level − `ENERGY_HYST_DB`; both move with the floor.

**Rejection order (R14.10), first failing check wins:** `low-energy` (a voiced run ≥ `MIN_BURST_MS` that never reached Entry_Level), `mode-changed`, `locked-out`, `pre-silence`, `too-long`, `too-short`, `unvoiced`, `flat-spectrum`, then the recognition checks of the Profile's path: Gaussian_Fallback `not-calibrated-sound` (winning class under `VOTE_FRACTION` of votes), `low-confidence` (mean posterior under `MEAN_POSTERIOR_MIN`), `unknown-sound` (mean d² above `D2_FACTOR` × the class p95; A1 renames `unknown-d2`); Templates `unknown-sound` (nearest Command_Distance above its Reject_Threshold), `ambiguous` (second-nearest below `MARGIN_FACTOR` × nearest); then `face-invalid` (includes no valid history sample), `no-mouth`. `inconsistent-take` is raised only by the Calibration_Wizard during Enrollment (R14.10) and is not in `REJECTION_ORDER`.

## Components and Interfaces

Task 1 stubs every signature (bodies throw `NotImplemented`). Types not listed (`Point`, `StageBounds`, `NeutralPose`, `AppMode`, `Tool`, `Phase`, `TargetId`) are the obvious records.

### `packages/vj-dsp`

```typescript
export type Command = 'PLACE' | 'MENU' | 'CANCEL';
export type RejectionReason = 'low-energy'|'unvoiced'|'flat-spectrum'|'unknown-sound'|'ambiguous'|'inconsistent-take'|'too-short'|'too-long'|'pre-silence'
  |'low-confidence'|'no-mouth'|'face-invalid'|'locked-out'|'mode-changed'|'not-calibrated-sound';   // closed set of R14.10
export const REJECTION_ORDER: readonly RejectionReason[];            // runtime order as documented above; excludes 'inconsistent-take'
export type Mfcc12 = readonly [number,number,number,number,number,number,number,number,number,number,number,number];
export interface RawFrame { index: number; energyDb: number; voicing: number /* at YIN_OPEN_SCORE */; voicingHold: number /* at YIN_HOLD_SCORE */; flatness: number; mfcc: Mfcc12; queueMs: number; }
export interface GateParams { energyOpenDb: number; energyHystDb: number; yinOpenScore: number; yinHoldScore: number; floorRiseMs: number;
  voicedFracMin: number; sfmVeto: number | null; d2Factor: number; burstStuckMs: number; }
export interface BurstParams { minBurstMs: number; maxBurstMs: number; endSilenceMs: number; preSilenceMs: number; voteFraction: number;
  meanPosteriorMin: number; confidenceThreshold: number; commandLockoutMs: number; }
export const DEFAULT_GATE_PARAMS: GateParams; export const DEFAULT_BURST_PARAMS: BurstParams;   // from CONSTANTS
export function effectiveBurstParams(p: Profile, b: BurstParams): BurstParams;   // A1, R14.1: maxBurstMs = ENROLL_BURST_MAX_MS when usesTemplates(p), else b.maxBurstMs

export function createStreamingFramer(onFrame: (f: RawFrame) => void): { push(s: Float32Array, queueMs?: number): void };
export function frameWholeSignal(s: Float32Array): readonly RawFrame[];
export function expectedFrameCount(n: number): number;               // floor((n-400)/160)+1, else 0
export function frameEnergyDb(raw: Float32Array): number;            // the one Frame_Energy (R4.1)
export function yinVoicing(window640: Float32Array, threshold: number): number;   // credited; first dip below `threshold`, walked to its local minimum, 0 if none
export function spectralFlatness(power512: Float32Array): number;    // bins 8..112, credited
export function percentileNearestRank(v: readonly number[], p: number): number;
export function stepNoiseFloor(floorDb: number, energyDb: number, voicing: number, gateOpen: boolean, dtMs: number, p: GateParams): number;
export function stepVoiceGate(prevOpen: boolean, energyDb: number, voicing: number, floorDb: number, p: GateParams): boolean;

export interface GaussianModel { means: readonly Mfcc12[]; variance: Mfcc12; }                 // 3 classes, pooled diagonal
export interface ClassificationResult { argmaxClass: 0|1|2; posteriors: readonly [number,number,number]; confidence: number; }
export function trainGaussianModel(s: readonly { classIndex: 0|1|2; mfcc: Mfcc12 }[]): GaussianModel;
export function classify(m: GaussianModel, x: Mfcc12): ClassificationResult;
export function mahalanobisD2(m: GaussianModel, classIndex: 0|1|2, x: Mfcc12): number;         // credited

export interface BurstFrame { centerMs: number; gateOpen: boolean; energyDb: number; voicing: number; flatness: number; mfcc: Mfcc12; }
export type CommandCandidate = { ok: true; onsetMs: number; endMs: number; command: Command } | { ok: false; onsetMs: number; endMs: number; reason: RejectionReason };
export interface BurstTracker { push(f: BurstFrame, silenceBeforeMs: number): CommandCandidate | null; reset(): void; }
export function createBurstTracker(p: Profile, g: GateParams, b: BurstParams): BurstTracker;    // the Command_Detector; applies REJECTION_ORDER; uses effectiveBurstParams, and matchCandidate when usesTemplates(p), else the Gaussian_Fallback

export interface PairDistance { a: 0|1|2; b: 0|1|2; distance: number; }
export function createCaptureTracker(g: GateParams, b: BurstParams, floorDb: number): { push(f: BurstFrame): { state: 'open'|'accepted'|'too-short'; accepted: number }; voicedMfccs(): readonly Mfcc12[] };   // Gaussian_Fallback only (A1)
export function calibrateFromSignal(s: Float32Array, t: LabelTrack, labels: readonly [string,string,string], g: GateParams, b: BurstParams, sepThreshold: number): { ok: true; draft: DraftProfile } | { ok: false; classIndex: 0|1|2; label: string; accepted: number };   // Gaussian_Fallback only (A1)
export function finalizeProfile(d: DraftProfile, continueDespiteWarning: boolean): Profile;   // Gaussian draft: schema 2; Enrollment draft (enrollFromSignal): schema 3 with verified false
export function calibrationMaxDurationMs(withRestarts: boolean): number;   // A1, R1.6: 2000 + 3 × (CAPTURE_TIMEOUT_MS + REST_MS) = 53000; with one restart per Enrollment 2000 + 6 × 17000 = 104000; COUNTDOWN_MS is not counted, as in Day-1
export function bhattacharyyaDistance(mA: Mfcc12, vA: Mfcc12, mB: Mfcc12, vB: Mfcc12): number;   // (1/8) sum (mi-mj)^2 / var
export function pairwiseSeparability(m: GaussianModel): readonly PairDistance[];                   // exactly 3
export function separabilityWarnings(p: readonly PairDistance[], threshold: number): readonly PairDistance[];

export interface MouthAmplitude { jawOpen: number; mouthStretch: number; mouthPucker: number; }
interface ProfileBase { classes: readonly { command: Command; label: string /* the Chosen_Word, A1 */ }[]; model: GaussianModel;
  d2P95: readonly [number,number,number]; trainingBurstCounts: readonly [number,number,number]; silenceLevelDb: number;
  neutralPose: { yawDeg: number; pitchDeg: number }; mouthBaseline: MouthAmplitude; comfortableAmplitude: MouthAmplitude; lowSeparabilityFlag: boolean; }
export interface ProfileV2 extends ProfileBase { schemaVersion: 2 }                                   // read-only legacy: Gaussian_Fallback
export interface ProfileV3 extends ProfileBase { schemaVersion: 3; templates: readonly [CommandTemplates, CommandTemplates, CommandTemplates]; verified: boolean }   // A1, R21; templates[i] belongs to classes[i]
export type Profile = ProfileV2 | ProfileV3;
export function usesTemplates(p: Profile): p is ProfileV3;                                            // schemaVersion === 3
export function serializeProfile(p: Profile): string;
export function parseProfile(json: string): { ok: true; profile: Profile } | { ok: false; error: string; field: string | null };     // never throws; reads schema 2 and 3 (R21.2–R21.4)

export interface LabelTrack { meta: { fixtureId: string; source: 'owner'|'proxy'; takeSet: string; takeId: string };
  segments: readonly { startMs: number; endMs: number; label: 'PLACE'|'MENU'|'CANCEL'|'silence'|'speech-negative' }[]; }
export function parseLabelTrack(json: string): { ok: true; track: LabelTrack } | { ok: false; error: string; segmentIndex: number | null };
export function serializeLabelTrack(t: LabelTrack): string;
export function evaluateFixture(samples: Float32Array, t: LabelTrack, p: Profile, g: GateParams, b: BurstParams): EvaluationReport;   // FAIL if no labelled burst
export function silenceCheck(samples: Float32Array, p: Profile, g: GateParams, b: BurstParams): { events: number };
export function validateTakeSeparation(sets: readonly { takeId: string; takeSet: string }[]): { ok: boolean; errors: readonly string[] };
export function ownerAcceptanceVerdict(heldOut: readonly EvaluationReport[], speech: EvaluationReport | null, rec: ThresholdsRecord | null): { verdict: 'PENDING'|'PASS'|'FAIL'; reasons: readonly string[] };
export function sweepGateParams(/* Tuning_Takes, silence Fixtures, base */): ThresholdsRecord['entries'];     // R4.10, Node only
export function sweepBurstParams(/* Tuning_Takes, Speech_Negative_Fixture, base */): ThresholdsRecord['entries'];
export function sweepTemplateParams(/* Tuning_Takes, Speech_Negative_Fixture, base */): ThresholdsRecord['entries'];   // A1, R20.9: DTW_BAND, CONSIST_*, DISTINCT_FACTOR, D_REJECT_FACTOR, MARGIN_FACTOR, MATCH_K; Node only
export function deriveSeparabilityThreshold(obs: readonly { distance: number; confusion: number }[], budget: number, fallback: number): number;
```

`EvaluationReport` is `{status:'FAIL', reason}` or `{status:'OK', fixtureSource, commandAccuracy, perClass, spuriousPerMinute, cancelCount, rejections, p50LatencyMs, baselines}`.

**A1 modules (pure, no DOM; R20.8).** The Day-1 `calibrateFromSignal` takes the Chosen_Word as `label`.

```typescript
// dtw.ts
export type MfccSeq = readonly Mfcc12[];                                   // the Voiced_Frames of one Burst, c1..c12
export function cmn(seq: MfccSeq): MfccSeq;                                // subtract each coefficient's mean over the sequence; cmn([]) = []
export function dtwCost(a: MfccSeq, b: MfccSeq, band: number): { sum: number; steps: number; halfWidth: number };   // halfWidth = max(ceil(band × max(n,m)), |n−m|); empty input: sum = Infinity
export function dtwDistance(a: MfccSeq, b: MfccSeq, band: number): number;       // sum / steps; Euclidean local cost; Infinity if either is empty (callers pass CMN sequences)
export function commandDistance(x: MfccSeq, templates: readonly MfccSeq[], k: 1 | 2, band: number): number;   // mean of the k smallest distances (k limited to the count)

// enrollment.ts
export interface EnrollmentParams { takes: number; minConsistent: number; maxRetries: number; burstMaxMs: number; dtwBand: number;
  consistFactor: number; consistAbs: number; distinctFactor: number; dRejectFactor: number; matchK: 1 | 2; }
export const DEFAULT_ENROLLMENT_PARAMS: EnrollmentParams;                  // from CONSTANTS.enroll
export interface CommandTemplates { sequences: readonly MfccSeq[];         // CMN applied, 4 to 5 per Command
  intraDistance: number;                                                   // median pairwise DTW_Distance
  looDistances: readonly number[];                                         // one per sequence, MATCH_K nearest of the others
  rejectBasis: number; }                                                   // nearest-rank p95 of looDistances; credited
export interface EnrollmentState { accepted: readonly MfccSeq[]; tentative: MfccSeq | null; retriesUsed: number; closed: null | 'complete' | 'failed'; }
export type TakeVerdict = 'accepted' | 'tentative' | 'rejected';
export function newEnrollment(): EnrollmentState;
export function takeMedianDistance(take: MfccSeq, accepted: readonly MfccSeq[], band: number): number;           // median of DTW_Distances (CMN applied inside)
export function takeLimit(accepted: readonly MfccSeq[], p: EnrollmentParams): number;                             // consistAbs if fewer than 2 accepted, else max(consistAbs, consistFactor × intraDistance)
export function stepEnrollment(s: EnrollmentState, rawTake: MfccSeq, p: EnrollmentParams):
  { state: EnrollmentState; verdict: TakeVerdict; reason: 'inconsistent-take' | null; medianDistance: number | null };   // R1.17–R1.20; closes at p.takes accepted or p.maxRetries retries
export function closeEnrollment(s: EnrollmentState, p: EnrollmentParams): EnrollmentState;                       // on Capture_Timeout: 'complete' iff accepted ≥ p.minConsistent
export function finalizeCommand(s: EnrollmentState, p: EnrollmentParams): { ok: true; templates: CommandTemplates } | { ok: false; accepted: number };
export function intraDistance(seqs: readonly MfccSeq[], band: number): number;
export function leaveOneOutDistances(seqs: readonly MfccSeq[], k: 1 | 2, band: number): readonly number[];
export function rejectBasis(loo: readonly number[]): number;                                                      // credited (Tokk p95)
export function rejectThreshold(c: CommandTemplates, dRejectFactor: number): number;                              // credited; rejectBasis × dRejectFactor
export function crossDistance(a: CommandTemplates, b: CommandTemplates, band: number): number;                    // median over all pairs
export function distinctnessCheck(c: readonly [CommandTemplates, CommandTemplates, CommandTemplates], p: EnrollmentParams):
  { ok: boolean; pairs: readonly { a: 0|1|2; b: 0|1|2; cross: number; required: number }[]; closest: { a: 0|1|2; b: 0|1|2 } };   // blocks when cross < distinctFactor × max(intra a, intra b); exactly 3 pairs
export function validateWords(words: readonly [string,string,string]): { ok: true; words: readonly [string,string,string] } | { ok: false; index: 0|1|2; reason: 'empty' | 'duplicate' };   // trim, case-insensitive (R1.1, R1.21)
export interface TakeSegmenter { push(f: BurstFrame, silenceBeforeMs: number): { kind: 'take'; mfccs: MfccSeq; onsetMs: number; endMs: number } | { kind: 'rejected'; reason: RejectionReason; onsetMs: number; endMs: number } | null; reset(): void; }
export function createTakeSegmenter(g: GateParams, b: BurstParams): TakeSegmenter;   // same burst core as createBurstTracker, maxBurstMs = ENROLL_BURST_MAX_MS, applies R4.5/R4.6 only (R1.16)
export function enrollFromSignal(s: Float32Array, t: LabelTrack, words: readonly [string,string,string], g: GateParams, b: BurstParams, p: EnrollmentParams):
  { ok: true; draft: DraftProfile } | { ok: false; classIndex: 0|1|2; word: string; reason: 'too-few-consistent' | 'indistinct'; accepted: number };   // Evaluator and tools; a schema 3 draft with verified false

// templateMatcher.ts
export interface MatcherParams { dtwBand: number; matchK: 1 | 2; dRejectFactor: number; marginFactor: number; }
export type MatchOutcome =
  | { ok: true; commandIndex: 0|1|2; command: Command; distances: readonly [number, number, number] }
  | { ok: false; reason: 'unknown-sound' | 'ambiguous'; nearest: 0|1|2; second: 0|1|2; distances: readonly [number, number, number] };
export function commandDistances(voicedMfccs: MfccSeq, p: ProfileV3, m: MatcherParams): readonly [number, number, number];   // CMN applied inside
export function matchCandidate(voicedMfccs: MfccSeq, p: ProfileV3, m: MatcherParams): MatchOutcome;   // unknown-sound if nearest > rejectThreshold, else ambiguous if second < marginFactor × nearest, else accepted; ties to the lowest index
```

### `packages/vj-vision`

```typescript
export interface HeadSample { tMs: number; yawDeg: number; pitchDeg: number; jawOpen: number; mouthStretch: number; mouthPucker: number; faceFound: boolean; }
export interface HeadPointerParams { yawRangeDeg: number; pitchUpDeg: number; pitchDownDeg: number; minCutoffHz: number; beta: number; dCutoffHz: number; leashPx: number; }
export function matrixToYawPitch(m: Float32Array | readonly number[]): { yawDeg: number; pitchDeg: number };
export function blendshapesToMouth(b: ReadonlyMap<string, number>): MouthAmplitude;
export function faceFoundFromIod(iodPx: number, minIodPx: number): boolean;                    // R13.13
export function stepHeadPointer(s: HeadPointerState, x: HeadSample, n: NeutralPose, st: StageBounds, p: HeadPointerParams): HeadPointerState;   // credited
export function headPointerPosition(history: readonly HeadSample[], n: NeutralPose, st: StageBounds, p: HeadPointerParams): Point;   // fold of stepHeadPointer
export type FaceState = 'waiting' | 'ok' | 'locked' | 'rest';                                    // waiting: no faceFound sample since start
export function faceLostState(history: readonly HeadSample[], nowMs: number, lockMs: number, restMs: number): FaceState;
export function inWorkZone(x: HeadSample, n: NeutralPose, turnLockDeg: number): boolean;
export interface CommandEvent { tMs: number; onsetMs: number; command: Command; source: 'voice'|'mouth'; rawPosition: Point; latchedPosition: Point; }
export function fuseCandidate(history: readonly HeadSample[], onsetMs: number, commitMs: number, latchLeadMs: number,
  required: readonly (keyof MouthAmplitude)[], comfortable: MouthAmplitude, motionFraction: number):
  { ok: true; event: Omit<CommandEvent,'command'|'source'> } | { ok: false; reason: 'face-invalid'|'no-mouth' };
export function createJawGestureDetector(comfortableJawOpen: number, p: { armFraction: number; resetFraction: number; vetoLeadMs: number }):
  { push(x: HeadSample, voicedAtMs: number | null, inZone: boolean): { state: 'idle'|'arming'|'rejected'|'committed'; progress?: number; reason?: RejectionReason; onsetMs?: number }; reset(): void };
```

### `apps/web/src`

```typescript
export interface FrameSource { start(): Promise<void>; stop(): void; onFrame(l: (f: RawFrame) => void): () => void; onStall(l: () => void): () => void; }
export function createMicFrameSource(deps?: MicDeps): FrameSource;       // AEC/NS/AGC false, AudioContext({sampleRate:16000}); MicError(cause)
export function createArrayFrameSource(samples: Float32Array, block: number): FrameSource;
export function isStalled(lastBlockMs: number | null, nowMs: number, timeoutMs: number): boolean;
export interface CameraSource { start(): Promise<void>; stop(): void; onSample(l: (s: HeadSample) => void): () => void; onStall(l: () => void): () => void; }
export function createCameraSource(deps?: CameraDeps): CameraSource;     // 640x480@30, VIDEO mode, newest frame wins, IOD rule
export function createArrayCameraSource(samples: readonly HeadSample[]): CameraSource;

export type PipelineEvent = { kind: 'command'; event: CommandEvent } | { kind: 'rejected'; reason: RejectionReason; tMs: number; heard?: { nearest: Command; second: Command | null } } | { kind: 'cursor'; point: Point }
  | { kind: 'frame'; energyDb: number; floorDb: number; voicing: number; flatness: number; cls: ClassificationResult; gateOpen: boolean } | { kind: 'face'; state: FaceState };
export interface RuntimePipeline { start(): Promise<void>; stop(): void; onEvent(l: (e: PipelineEvent) => void): () => void; setTuning(name: TunableName, v: number): void; }   // TunableName includes D_REJECT_FACTOR and MARGIN_FACTOR (R18.2)
export function createRuntimePipeline(audio: FrameSource, camera: CameraSource, profile: Profile | null, now: () => number, opts?: { allowUnverified?: boolean }): RuntimePipeline;   // null profile: no command source (R1.14); schema 3 with verified false: none unless allowUnverified (Verification_Round only, R2.10); schema 3 uses matchCandidate, schema 2 the Gaussian_Fallback

export interface Session { dispatch(e: PipelineEvent | UiEvent): void; state(): SessionState; effects(l: (e: AppEffect) => void): () => void; }   // DOM-free
export type ProfileState = 'none' | 'unverified' | 'verified' | 'legacy';                          // none: R1.14 banner; unverified: R2.10 banner, Voice Studio closed; legacy: schema 2, recommend a new Enrollment
export function profileState(p: Profile | null): ProfileState;
export function createSession(stage: StageBounds, profile: ProfileState): Session;
export function transition(m: AppMode, e: AppEvent): { mode: AppMode; effects: readonly AppEffect[] };
export function layoutTargets(screen: Screen, stage: StageBounds, minTargetPx: number): readonly TargetRect[];
export function magnetSnap(p: Point, t: readonly TargetRect[], preview: Point | null, magnetPx: number): Point;

export function placeOnCanvas(s: VoiceDrawState, phase: Phase, p: Point, shapeMinPx: number, tool: Tool): { state: VoiceDrawState; nextPhase: Phase };
export function previewGeometry(s: VoiceDrawState, cursor: Point, tool: Tool): Omit<Operation,'colour'|'width'> | null;
export function selectStyle(s: VoiceDrawState, colour?: string, width?: number): VoiceDrawState;
export function undo(s: VoiceDrawState): VoiceDrawState;
export function renderOperations(g: Canvas2DLike, s: VoiceDrawState, w: number, h: number): void;   // drawing layer only
export function exportCanvasPng(layer: HTMLCanvasElement | OffscreenCanvas): Promise<Blob>;

export interface CalibrationController { start(words: readonly [string,string,string]): Promise<{ ok: true; draft: DraftProfile } | { ok: false; reason: string }>;   // silence, 3 Enrollments (R1.7 one restart), Distinctness_Check (R2.1, R2.5), saves schema 3 with verified false (R1.9)
  reenroll(profile: ProfileV3, command: Command, word: string): Promise<{ ok: true; draft: DraftProfile } | { ok: false; reason: string }>;   // R2.5, R2.9: one Command, then Distinctness_Check again
  verify(profile: ProfileV3, seed: number): Promise<VerificationReport>;                             // calibration/verify.ts
  recordVoiceRestBaseline(): Promise<MouthAmplitude>; onProgress(l: (p: CalibrationProgress) => void): () => void; cancel(): void; }
export interface ProfileStore { save(p: Profile): void; load(): Profile | null; delete(): void; }       // load never throws; load never writes (a schema 2 Profile stays as stored, R21.4); delete removes Chosen_Words and Templates (R21.5)

// apps/web/src/calibration/enroll.ts (A1)
export interface EnrollmentProgress { index: 0|1|2; word: string; phase: 'countdown'|'capture'|'rest'|'closed'; accepted: number; target: number; retriesUsed: number;
  last: { verdict: TakeVerdict; reason: RejectionReason | null; medianDistance: number | null } | null; }
export interface EnrollmentRunner { run(index: 0|1|2, word: string): Promise<{ ok: true; templates: CommandTemplates } | { ok: false; accepted: number; cause: 'too-few-consistent' | 'cancelled' }>;
  onProgress(l: (p: EnrollmentProgress) => void): () => void; cancel(): void; }
export function createEnrollmentRunner(frames: FrameSource, gate: GateParams, burst: BurstParams, ep: EnrollmentParams, floorDb: number, now: () => number): EnrollmentRunner;   // the same RawFrame→BurstFrame step as the runtime; Takes come from createTakeSegmenter; Capture_Window ends per R1.5

// apps/web/src/calibration/verify.ts (A1)
export interface PromptResult { prompted: Command; outcome: 'correct' | 'miss' | 'wrong'; heard: Command | null; reason: RejectionReason | null; }
export interface VerificationReport { seed: number; results: readonly PromptResult[]; pass: boolean; correct: number; wrong: number; confused: readonly { prompted: Command; heard: Command | null }[]; }
export function planVerification(seed: number, prompts: number): readonly Command[];                // 3 per Command for 9, seeded shuffle, the same seed gives the same order (logged)
export function resolvePrompt(prompted: Command, r: { accepted: Command | null; reason: RejectionReason | null }): PromptResult;   // accepted === prompted: correct; accepted other: wrong; null (rejection or timeout): miss
export function verificationVerdict(results: readonly PromptResult[], passMin: number): { pass: boolean; correct: number; wrong: number; confused: readonly { prompted: Command; heard: Command | null }[] };
export function commandSourcesEnabled(p: Profile | null, inVerification: boolean): boolean;       // none: false; schema 3 unverified: inVerification; schema 3 verified or schema 2: true
export function createVerificationRound(pipeline: RuntimePipeline, p: ProfileV3, seed: number, now: () => number, timeoutMs: number):
  { run(): Promise<VerificationReport>; onPrompt(l: (v: { index: number; word: string; heardWord: string | null; mark: 'tick' | 'cross'; reason: string }) => void): () => void; };

// apps/web/src/ui/enroll.ts (A1; text and view models, DOM drawing is a thin layer over them)
export function wordEntryView(words: readonly [string,string,string], v: ReturnType<typeof validateWords> | null): { fields: readonly { value: string; error: string | null }[]; canStart: boolean };
export function enrollView(p: EnrollmentProgress): { wordText: string; wordPx: number /* ≥ ENROLL_WORD_MIN_PX */; progressText: string; message: string | null };   // R1.5, R1.18
export function rejectionMessage(reason: RejectionReason, ctx: { words: readonly [string,string,string]; nearest?: 0|1|2; second?: 0|1|2; prompted?: 0|1|2 }): string;   // R8.7; also used by the HUD ticker
export function distinctnessMessage(a: string, b: string): string;                                  // R2.5
export function computeHud(s: readonly { tMs: number; gateOpen: boolean; commandFired: boolean }[], nowMs: number, windowMs: number): { secondsOpenPerMin: number; commandsPerMin: number; warn: boolean };
export interface OwnerLog { append(e: OwnerLogEntry): void; exportJson(): string; }                    // no samples or frames
export function applyTuning(v: TuningValues, name: TunableName, x: number, tMs: number): { values: TuningValues; log: { tMs: number; name: string; old: number; new: number } };   // clamps to range
export function resetTuning(): TuningValues;                                                           // nothing persisted
export function scoreRobustnessStep(step: 'RT1'|'RT2'|'RT3'|'RT4'|'RT5'|'RT6', obs: RobustnessObservation): { pass: boolean; topReasons: readonly RejectionReason[] };   // P1
export function contrastRatio(a: string, b: string): number;                                           // theme/tokens.ts, with CONTRAST_PAIRS
```

**Rejection text (R8.7, R1.18, R2.5).** `rejectionMessage` returns one sentence per Rejection_Reason naming a Chosen_Word, for the ticker and for the Verification_Round (where `prompted` selects the word): `unknown-sound` "Không nhận ra âm — hãy nói lại ‘<word of the nearest Command, or the prompted word>’"; `ambiguous` "Âm này gần giống ‘<second word>’ — hãy nói ‘<nearest word>’ rõ hơn"; `inconsistent-take` "Lần này khác các lần trước — hãy nói lại đúng ‘<word>’" (R1.18, exact); `distinctnessMessage` "‘<a>’ và ‘<b>’ nghe quá giống nhau — hãy chọn từ khác cho một lệnh" (R2.5, exact). Every other reason keeps its Day-1 sentence. The pipeline `heard` field supplies `nearest` and `second` (template path) or the winning class (Gaussian path).

The Tuning_Panel (collapsed by default) binds the R18.2 sliders to `applyTuning`, logs each change to the owner log, and shows the One Euro two-step text. The Robustness_Test screen (P1) runs RT1–RT6.

### `tools/harness` (owned by `vj-test-builder`)

Fixture_Recorder; `make-proxy.mjs`; `make-parity-fixture.mjs` (`VJ.featuresOf` on `m01_cal.wav`); `headReplay.mjs` (R5.8: a `HeadSample[]` JSON through `stepHeadPointer` and `fuseCandidate` under Node, and commit positions recomputed from an owner log at `LATCH_LEAD_MS` 0, 100, 150); `check-vision-egress.mjs`; `check-credits.mjs`; `check-theme-imports.mjs`; `owner-verdict.mjs`; `tune.mjs`. **There is no browser probe and no `window.__vjProbe`.** Browser tests read the on-screen text of R4.11 and R8.7.

## Data Models

**Profile** (schema 3 is written; schema 2 is still read; the only derived data stored, R1.9, R12.7, R21): `{ schemaVersion: 3, classes: [{command:"PLACE",label:<Chosen_Word>}, {command:"MENU",label:…}, {command:"CANCEL",label:…}], templates: [3 × { sequences: [4–5 × [n × 12 numbers]], intraDistance, looDistances: [one per sequence], rejectBasis }], verified: boolean, model: {means: [3 × 12], variance: [12]}, d2P95: [n,n,n], trainingBurstCounts: [n,n,n], silenceLevelDb, neutralPose: {yawDeg, pitchDeg}, mouthBaseline, comfortableAmplitude, lowSeparabilityFlag }`. `classes[i].label` is the single store of the Chosen_Word and `templates[i]` belongs to `classes[i]`. A sequence holds CMN c1..c12 vectors of at most about 70 Frames, never samples, so the whole Profile stays at a few tens of KB. The per-Command Reject_Threshold is derived, `rejectBasis × D_REJECT_FACTOR`, not stored, so the Tuning_Panel factor applies at once. `trainingBurstCounts` is the number of accepted Takes (4 or 5 each). A schema 2 Profile is the same record without `templates` and `verified`, with `schemaVersion: 2`, and runs on the Gaussian_Fallback. `parseProfile` returns a typed error naming the field for: fewer than `ENROLL_MIN_CONSISTENT` sequences in a Command, a vector of length other than 12, a value that is not a finite number, an empty or duplicate Chosen_Word (trim, case-insensitive), a `verified` that is not boolean, an unknown `schemaVersion`, or text that is not JSON; it never throws. Settings hold `reducedMotion` only; tuning values are never stored. **Label_Track:** `{ meta: {fixtureId, source, takeSet, takeId}, segments: [{startMs, endMs, label}] }`, half-open. **ThresholdsRecord:** `docs/evidence/tuning/thresholds.json`. **GateVerdict:** `docs/evidence/gates/<task-id>-<timestamp>.json`, written only by `scripts/gate.sh`. **Owner log:** in memory until `exportJson()`.

## Interaction v3

Sources: `docs/spec-debate/INTERACTION-V3-DEBATE.md` (debate and red-team responses) and `docs/spec-debate/proposal-v3.md` (requirements R22 to R24, owner brief 2026-11-30). This section covers the design of those requirements. Its rules for Words mode and the head settle stage apply on top of the Day-1 design above. Every value here is initial and unmeasured.

### Layers

```mermaid
graph LR
  A[ASR text: local Vosk, VOICE_VOCABULARY plus unk] --> B[parseVoiceCommand, pure]
  B --> C[sizedShape and colour validation]
  C --> D[session reducer, spoken event]
  D --> E[same operations as toolbar actions]
```

1. **ASR text.** A local Vosk recogniser runs in the browser. Its vocabulary is `VOICE_VOCABULARY` plus `[unk]`. A word with confidence below `WORD_CONFIDENCE_MIN` becomes `[unk]`.
2. **`parseVoiceCommand`.** This function is pure and rule based. It executes nothing. It returns one command or one refusal reason from {empty, unknown, ambiguous, missing-dimension, bad-number}.
3. **`sizedShape` and colour validation.** This step checks the size limits, the centre and the colour name.
4. **Session reducer, `spoken` event.** The reducer applies a change only through the same operations that toolbar actions use.

No model output executes an action directly. The parser and the validator are the only path from speech to the canvas.

### Input modes and arbitration

Exactly one input mode is active at a time.

| Mode | Source | Effect of speech |
|---|---|---|
| Sounds | Burst commands (Day-1 design) | Burst commands act. Words are off. |
| Words | Spoken parameterised commands (R22) | Words act. Burst commands are off. |
| Voice_Rest | Silent mouth open and close (R10) | ASR results are ignored (proposal A5). |

Words and Burst commands are mutually exclusive.

Priority order, first to last: safety locks (face lost, Work_Zone exit), then cancel, then other commands. An utterance yields at most one command. `Command_Lockout_Ms` applies after any command.

Spoken shape, colour and undo act only in Tracking and Held. In Rest, SafetyHold and Inactive they do not act.

Voice words for Rest and resume, clear-all and fine mode are out of scope for 2026-12-05.

### Words grammar and anti-chatter

Speech recognition maps ordinary speech onto command words with high confidence, so the grammar is narrow.

- A command head is a full phrase, for example "hình vuông" or "màu đỏ".
- These words are never commands on their own: "thôi", "bỏ", "đặt", "chấm", "trở lại", bare "đường", bare "vuông", bare "tròn", and bare colour names.
- Before a head, only these words may appear: `[unk]`, vẽ, cho, tôi, một, cái, hãy, chọn, đổi, sang.
- An utterance with two or more command words is refused silently.
- The grammar follows debate §2.4. It covers Vietnamese numbers 0 to 999, decimals written with `phẩy` or `chấm`, `rưỡi` (a half), and the units cm, mm and px. The default unit is cm.

Refusals are shown or hidden as follows:
- Reasons `unknown` and `empty`, and any `[unk]` speech, act silently. Normal conversation must not show errors.
- Reasons `ambiguous`, `missing-dimension` and `bad-number` show the text that was heard and the reason, as text on screen.
- A multi-command utterance is refused silently, whatever reason the parser assigns to it.

### Sizes and units

- 1 cm = 96 / 2.54 CSS px. `PX_PER_CM` is `96 / CM_PER_INCH`.
- A size below `SIZE_MIN_CM` (0.2 cm) is rejected. A size above the canvas diagonal is rejected. A centre outside the canvas is rejected. Each rejection shows its limit as text.
- The UI labels every size "cm theo bản vẽ" (cm on the drawing). It does not claim a physical size on the user's screen.
- A sized shape creates exactly one Operation with the current ink style. The centre is the Latched_Position in Tracking, or the held point in Held. The creation is one undo step.
- A shape without a size enters Preview with point A at the latched point. The next PLACE sets point B (D-19). A rectangle uses A and B as opposite corners (proposal A2).

### Latch and fast path

- Latched_Position is the pointer position at time (start of the first recognised word − `LATCH_LEAD_MS`). The position comes from a pointer history of at least `LATCH_HISTORY_MS` (5 s).
- Live tracking does not freeze during speech.
- Vosk's own endpoint fires 1.0 to 1.3 s after speech ends (measured in Chromium WASM). The design does not wait for it:
  - A complete command in the partial result acts after `FAST_QUIET_MS` (150 ms) of quiet when it is one word. It acts after `FULL_QUIET_MS` (350 ms) of quiet when it is more than one word.
  - A shape without a size waits for the final result.
  - The final result never acts a second time. Each utterance acts at most once.
- ASR audio is sent to the recogniser only when all three hold: Voice Studio is open, availability is live, and Input_Mode is Voice. The audio never leaves the browser (R22.9, R12).

### Settle stage (R23)

The settle stage is a pure function of the Head_Sample history (R13.10). When its parameters are absent from `HeadPointerParams`, the stage is disabled and the Day-1 pointer runs alone. Its purpose is to hold the displayed pointer still while the head rests.

**Entering Settled.** The stage enters Settled when both hold:
- The One Euro velocity magnitude stays below `SETTLE_SPEED_IN_DEG_S` for `SETTLE_MS`.
- Convergence holds (see below).

On entry the filtered pose freezes.

**Leaving Settled.** The stage leaves Settled when either holds:
- The filtered pose moves more than max(`SETTLE_RADIUS_MIN_DEG`, `SETTLE_SIGMA_K` × σ) from the frozen pose.
- The speed exceeds `SETTLE_SPEED_OUT_DEG_S`.

σ² is an EWMA with factor `SETTLE_SIGMA_ALPHA` of the raw-minus-filtered residual. It learns only while the head is slow.

**Convergence.** The EWMA with factor `SETTLE_CONVERGE_ALPHA` of the signed residual (raw minus filtered) must be at most max(`SETTLE_CONVERGE_MIN_DEG`, `SETTLE_CONVERGE_SIGMA_K` × σ) before Settled is entered. This keeps the pointer from freezing while the filter still lags behind a large move.

**Glide.** On leaving Settled, the displayed position glides to the live target within `SETTLE_GLIDE_MS`.

**Lag budget.** Settle adds at most 0.5 px of lag over the same filter without settle. Day-1 is about 3.5 px behind the target 700 ms after a 10° move. That One Euro lag is unchanged here.

**Owner test T-head.** Key T records 60 s of raw Head_Samples to a local JSON download. The final thresholds come from that trace, not from synthetic data (R23.4).

### Settle and voice v3 constants

All values are initial and unmeasured. The SETTLE_* values are set from the T-head trace. They go in a new `settle` group in `packages/vj-dsp/src/constants.ts`.

| Constant | Initial value | Source | Tuning step |
|---|---|---|---|
| `SETTLE_SPEED_IN_DEG_S` | 2 °/s | R23.1 | T3 (T-head) |
| `SETTLE_MS` | 150 ms | R23.1 | T3 (T-head) |
| `SETTLE_SPEED_OUT_DEG_S` | 5 °/s | R23.1 | T3 (T-head) |
| `SETTLE_RADIUS_MIN_DEG` | 0.2° | R23.1 | T3 (T-head) |
| `SETTLE_SIGMA_K` | 3 | R23.1 | T3 (T-head) |
| `SETTLE_SIGMA_ALPHA` | 0.02 | R23.1 | T3 (T-head) |
| `SETTLE_CONVERGE_ALPHA` | 0.2 | R23.1a | T3 (T-head) |
| `SETTLE_CONVERGE_MIN_DEG` | 0.03° | R23.1a | T3 (T-head) |
| `SETTLE_CONVERGE_SIGMA_K` | 0.5 | R23.1a | T3 (T-head) |
| `SETTLE_GLIDE_MS` | 120 ms | R23.2 | T3 (T-head) |

Voice v3 constants, in a new `voice` group in the same file:

| Constant | Value | Note |
|---|---|---|
| `FAST_QUIET_MS` | 150 ms | Initial. Quiet time before a one-word partial command acts. |
| `FULL_QUIET_MS` | 350 ms | Initial. Quiet time before a multi-word partial command acts. |
| `WORD_CONFIDENCE_MIN` | 0.5 | Initial. Words below it become `[unk]`. |
| `LATCH_HISTORY_MS` | at least 5000 ms | Minimum history length. |
| `SIZE_MIN_CM` | 0.2 cm | Initial. Smallest accepted size. |
| `CM_PER_INCH` | 2.54 | Fixed. |
| `PX_PER_CM` | 96 / `CM_PER_INCH` | Derived. Fixed by the CSS unit definition. |

The proposal gives no tuning step for the voice v3 constants, so none is assigned here.

### Vendor and build

- Every vendored file must match `apps/web/public/vendor/SHA256SUMS` (R22.13).
- `scripts/fetch-vosk.sh` builds the Vosk model archive deterministically.
- The runtime `vosk-browser` 0.0.8 (Apache-2.0) and the model `vosk-model-small-vn-0.4` (Apache-2.0) are self-hosted under `/vendor/vosk/`. The app fetches them only from its own origin (R22.8, R16.1).
- This is the one exception to the rule stated above that `@mediapipe/tasks-vision` is the only runtime dependency. Proposal A4 approves it. Any other new runtime dependency still needs a justification in the task notes.

Properties for R22 to R24 are not yet written in the Correctness Properties section. Their tests are tracked in tasks 22.x and 23.x.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

PBT applies to the pure logic in `vj-dsp`, `vj-vision` and `apps/web/src/{core,draw,hud,storage,tuning,theme/tokens}`.

### Property 1: Frame stream model and partition invariance
For any stream of N samples and any partition into blocks, the Framer emits `floor((N−400)/160)+1` Frames for N ≥ 400 and none otherwise, identical across partitions.
**Validates: Requirements 3.2**

### Property 2: Streaming equals whole-signal
For any stream, the streaming MFCC_Vectors equal `frameWholeSignal`'s.
**Validates: Requirements 6.2**

### Property 3: Posteriors form a distribution
For any trained model and `Mfcc12`, posteriors lie in [0,1], sum to 1 within 1e-9, `confidence` is their maximum, ties go to the lowest class.
**Validates: Requirements 3.3**

### Property 4: Trainer (Gaussian_Fallback parameters)
For any labelled set with all 3 classes, means are the arithmetic means, the pooled variance is the class-average within-class variance plus 1e-3 and positive, `d2P95` is each class's nearest-rank 95th percentile of its own d², and order does not matter.
**Validates: Requirements 1.8**

### Property 5: Capture window closes on Takes, retries or timeout
For any sequence of Take verdicts and any timeout time, the Capture_Window of one Enrollment closes at the first of: `ENROLL_TAKES` accepted Takes, `ENROLL_MAX_RETRIES` rejected or discarded Takes, `CAPTURE_TIMEOUT_MS`; each rejected or discarded Take adds exactly one retry; later Takes never change the accepted set; a Command is finalised only with at least `ENROLL_MIN_CONSISTENT` accepted Takes; and a restart after a failure happens once, then no Profile is saved.
**Validates: Requirements 1.5, 1.7, 1.18**

### Property 6: Profile round trip, parse errors, storage guard
For any valid Profile of schema 2 or 3, parse(serialize(p)) equals p; for any string or wrong shape or schema version other than 2 or 3, `parseProfile` returns `ok:false` without throwing and `ProfileStore.load` returns `null`; `put` writes only values matching its key's shape. The schema 3 shape is covered by Properties 55–57.
**Validates: Requirements 1.10, 1.11, 12.7**

### Property 7: Separability
For any two diagonal Gaussians the metric is non-negative, symmetric, 0 for identical parameters and non-decreasing in mean distance under equal variances; any 3-class model gives 3 pairs, warnings are exactly the pairs below the threshold, and continuing despite a warning sets `lowSeparabilityFlag`. This property applies to the Gaussian_Fallback (A1); the blocking check of R2.1 is Property 47.
**Validates: Requirements 2.2, 2.4**

### Property 8: Stall detection
For any times, `isStalled` is true iff `now − last > timeout`, false before the first block.
**Validates: Requirements 3.8**

### Property 9: Noise floor
For any energy sequence the floor starts at the seed, is frozen while the gate is open or voicing ≥ `YIN_OPEN_SCORE`, falls to a lower energy in one step, and otherwise rises toward a higher energy without overshoot.
**Validates: Requirements 4.2**

### Property 10: Voice gate
For any (energy, voicing) sequence and floor, the gate starts closed, opens iff energy ≥ Entry_Level and voicing ≥ `YIN_OPEN_SCORE`, stays open while energy ≥ Release_Level and voicing ≥ `YIN_HOLD_SCORE`, keeps its state between those levels, and a sequence that never opens it yields no accepted candidate; a voiced run that never reaches Entry_Level may yield exactly one diagnostic `low-energy` rejection (R14.10 precedence). `face-invalid`, `no-mouth`, `mode-changed` and lockout rejections are tested with Fusion (Properties 27–29), not here.
**Validates: Requirements 4.3, 4.4, 4.7**

### Property 11: Burst screening
For any Burst: voiced fraction below `VOICED_FRAC_MIN` gives `unvoiced`; median flatness above `SFM_VETO` (the Day-1 absolute threshold, veto on) gives `flat-spectrum`; a gate open `BURST_STUCK_MS` closes and rejects; Frames below `CONFIDENCE_THRESHOLD` cast no vote.
**Validates: Requirements 4.5, 4.6, 4.8**

### Property 12: Label track round trip and validation
For any valid track parse(serialize(t)) equals t; `endMs ≤ startMs`, a negative time, an unknown label or an overlap gives `ok:false` naming the segment.
**Validates: Requirements 5.1**

### Property 13: Evaluator determinism
For any WAV, track and Profile two runs give identical reports, metrics come only from labelled bursts, no labelled burst gives FAIL.
**Validates: Requirements 5.2**

### Property 14: Take separation
For any assignments, an error is reported iff a `takeId` is in two take sets.
**Validates: Requirements 5.7**

### Property 15: Verdict independence from proxy evidence
For any reports and record, the verdict is PENDING with no `owner` report, else PASS iff every owner report meets R5.3–R5.5; `proxy` reports never change it.
**Validates: Requirements 5.9**

### Property 16: Parity with the Spike_Reference
For every Frame of the Parity_Fixture each c1..c12 is within 1e-5 of the reference; a larger error fails naming Frame, coefficient and both values.
**Validates: Requirements 6.1**

### Property 17: Cursor clamp and magnet
For any history the cursor is the Head_Pointer output clamped to the stage and unchanged while the pose is unchanged; `magnetSnap` returns a target or preview centre iff within `magnetPx` (never above 24), else its input.
**Validates: Requirements 7.2, 13.5**

### Property 18: Layout and hover
For any screen and stage of at least 1366×768 every target is at least `MIN_TARGET_PX` and inside the stage, `stop-camera-mic` is one `MIN_TARGET_PX` from every other target, and a target is hovered iff the position lies in it.
**Validates: Requirements 7.3, 8.5, 8.8**

### Property 19: Command routing
For any mode PLACE applies only the target containing `latchedPosition`, MENU opens the Menu next to the cursor when closed, PLACE on a cell keeps the Menu open except after Tool, Export or Recentre, and CANCEL does exactly one of close Menu, discard preview, one Undo, in that priority.
**Validates: Requirements 8.1, 8.2, 8.3, 8.4**

### Property 20: Place, preview, commit
For any Armed Tool PLACE on the canvas sets A and Phase Preview; `previewGeometry` is a pure function of A and cursor; a Preview PLACE at distance d from A commits one Operation and returns to Tool Move iff d ≥ `SHAPE_MIN_PX`, else changes nothing; Tool Move draws nothing.
**Validates: Requirements 9.1, 9.3, 9.4, 9.5**

### Property 21: Point A retention
For any Preview state a colour or width selection keeps A, a Tool selection clears it, and a cursor outside the canvas never yields B and keeps A.
**Validates: Requirements 9.6, 9.7**

### Property 22: Undo
For any n Operations followed by n Undos the state is blank; Undo on none is a no-op; Undo removes exactly the latest.
**Validates: Requirements 9.8**

### Property 23: Style timing and PNG round trip
For any commits interleaved with style selections each Operation keeps its commit-time style; the decoded PNG equals the drawing layer, without cursor, preview, Menu, HUD or Tuning_Panel.
**Validates: Requirements 9.9, 9.10**

### Property 24: Input_Mode exclusivity and calibration lock
For any Input_Mode a voice candidate is never accepted in Voice_Rest and a Jaw_Gesture never in Voice; with no valid Profile (or no Voice_Rest baseline for mouth) no Command_Event is emitted.
**Validates: Requirements 1.14, 10.2, 10.3**

### Property 25: Jaw_Gesture state machine
For any amplitude series the detector commits exactly when the opening stays at or above `ARM_FRACTION` for 250–600 ms and then below `RESET_FRACTION` for at least 100 ms, onset at the arm crossing; a voiced sound from `VETO_LEAD_MS` before onset to closing, a lost face or a Work_Zone exit rejects it; an opening past 600 ms stays rejected until the next closing.
**Validates: Requirements 10.4, 10.5**

### Property 26: Burst window and labelling (Gaussian_Fallback)
For any Burst of a schema 2 Profile: evaluated only after `PRE_SILENCE_MS` of closed gate; rejected outside `[MIN_BURST_MS, MAX_BURST_MS]`; labelled by the majority argmax of its voiced Frames, accepted with at least `VOTE_FRACTION` votes and mean posterior at least `MEAN_POSTERIOR_MIN`; `unknown-sound` (A1; was `unknown-d2`) when mean d² exceeds `D2_FACTOR` × the class p95. For a schema 3 Profile the upper limit is `ENROLL_BURST_MAX_MS` and the label comes from `matchCandidate` (Properties 49–51, 58).
**Validates: Requirements 14.1, 14.2**

### Property 27: Fusion rejection
For any candidate, `face-invalid` when the face is invalid at onset or commit or no history sample is valid; `no-mouth` when no required channel (jawOpen for PLACE, any of three for the other Commands) moved by `CHANNEL_MOTION_FRACTION` of its Comfortable_Amplitude within onset ± `MOUTH_WINDOW_MS`.
**Validates: Requirements 14.3, 14.4**

### Property 28: One event per candidate, one reason per rejection
For any candidates, one Command_Event per accepted and none per rejected; every rejection has exactly one reason from the closed set of R14.10, the first failing in `REJECTION_ORDER` (A1: `unknown-sound` before `ambiguous`; `inconsistent-take` never occurs at runtime).
**Validates: Requirements 14.5, 14.10**

### Property 29: Latch, context change, lockout
For any onset and history the Latched_Position is the sample at `onset − LATCH_LEAD_MS`, both positions recorded; a change of Screen, Input_Mode or stream rejects `mode-changed`; after an event at t nothing is evaluated before `t + COMMAND_LOCKOUT_MS` or before the gate closes.
**Validates: Requirements 14.6, 14.7**

### Property 30: Head_Pointer purity, anchor, monotonicity
For any history `headPointerPosition` is pure and equals the fold of `stepHeadPointer`; a constant Neutral_Pose maps to x = W/2 and y = 10/24·H (41.7% from the top, 8.3 points above centre); the output is inside the stage; x does not decrease as yaw increases.
**Validates: Requirements 13.3, 13.4**

### Property 31: Leash and face validity
For any history the distance between displayed position and filtered target never exceeds `LEASH_PX` after an update, and the displayed point moves only along the line to the target when that distance would exceed it; an inter-ocular distance below `MIN_IOD_PX` gives faceFound false.
**Validates: Requirements 13.12, 13.13**

### Property 32: Newest frame wins
For any backlog of camera results only the newest is emitted.
**Validates: Requirements 13.2**

### Property 33: Face-lost, Work_Zone and start-up timing
For any sample gaps Command sources lock at 120 ms and Rest_State starts at 500 ms, counted only after the first faceFound sample (state `waiting` before it); outside the Work_Zone commands lock at once and Rest_State, discarding the preview, starts at 1000 ms.
**Validates: Requirements 13.6, 13.7, 13.14**

### Property 34: Contrast ratio
For any two colours `contrastRatio` is symmetric, in [1,21], 1 for equal and 21 for black on white; every declared pair meets its minimum.
**Validates: Requirements 11.2**

### Property 35: Voice-load HUD
For any samples `computeHud` covers exactly the trailing window of Active_Time and `warn` is true iff commands/min > 10 or open fraction > 0.10.
**Validates: Requirements 15.1, 15.2**

### Property 36: Gesture-gated capture and single ownership
For any event sequence no `getUserMedia` call precedes the start gesture, one per device follows, one mic stream, one camera stream and one audio context exist across navigation, and Stop or page close stops every track and closes the context and Vision_Runtime.
**Validates: Requirements 12.2, 12.4, 12.5**

### Property 37: Owner log excludes raw media
For any entry sequence no entry can hold a sample array or a video frame.
**Validates: Requirements 17.1**

### Property 38: Tuning
For any tunable and value `applyTuning` clamps to the documented range and returns a log entry with old and new values; `resetTuning` restores every initial value. `D_REJECT_FACTOR` and `MARGIN_FACTOR` are tunables (R18.2).
**Validates: Requirements 18.2, 18.3, 18.4**

### Property 39: DTW_Distance is a symmetric non-negative distance
For any two non-empty sequences of c1..c12 vectors (1–70 Frames) and any `band` in [0, 1], `dtwDistance(a, b, band)` is finite and at least 0, equals `dtwDistance(b, a, band)` within 1e-9, and is 0 when `b` equals `a`.
**Validates: Requirements 20.1**

### Property 40: DTW band and path bounds
For any two non-empty sequences of lengths n and m and any `band`: `halfWidth` = max(ceil(`band` × max(n, m)), |n − m|), so a path exists; `steps` lies in [max(n, m), n + m − 1]; the minimum `sum` does not increase when the band widens; and for n = m with `band` 0 the distance equals the mean Euclidean distance of corresponding Frames.
**Validates: Requirements 20.1**

### Property 41: CMN
For any non-empty sequence, `cmn` has a per-coefficient mean of 0 within 1e-9, is idempotent, and is unchanged when the same constant vector is added to every Frame; the DTW_Distance of two sequences after `cmn` is unchanged when a constant vector is added to either one.
**Validates: Requirements 1.17, 20.2**

### Property 42: Repeats of one word are accepted, a different word is not
For any base sequence and any variants of it (bounded noise, time stretch within ±20%), `stepEnrollment` accepts every variant offered after the first; for any independently generated sequence whose DTW_Distance to the accepted Takes exceeds `takeLimit`, a Take offered after two accepted Takes is `rejected` with reason `inconsistent-take`, and offered second it is `tentative` with that reason, never `accepted`; a `rejected` Take leaves the accepted set unchanged and adds one retry.
**Validates: Requirements 1.17, 1.18**

### Property 43: Third Take arbitrates a disagreeing second Take
For any first Take a, second Take b with DTW_Distance above `CONSIST_ABS`, and third Take c: if c agrees with a only, the accepted set is {a, c} and b is discarded; if c agrees with b only, it is {b, c} and a is discarded; if c agrees with both, the pair with the smaller distance is kept; if with neither, c is rejected and b stays tentative; every discard or rejection adds one retry; a Command is finalised only with at least `ENROLL_MIN_CONSISTENT` accepted Takes.
**Validates: Requirements 1.19**

### Property 44: No silent acceptance
For any prompted Command index and any sequence of Takes, each Take in the final accepted set had a median DTW_Distance to the Takes accepted before it of at most `takeLimit` at the time it was accepted (the second accepted Take at most `CONSIST_ABS`); a Take that fails that test is never in the accepted set, whichever Command is being enrolled.
**Validates: Requirements 1.20**

### Property 45: Chosen_Word validation
For any three strings, `validateWords` returns `ok` iff all three are non-empty after trimming and pairwise different after trimming and ignoring letter case; otherwise it returns the index of the second offending word with reason `empty` or `duplicate`.
**Validates: Requirements 1.1, 1.21**

### Property 46: Intra, leave-one-out and reject basis
For any 4–5 sequences and `k` in {1, 2}: `intraDistance` is the median of the pairwise DTW_Distances; `leaveOneOutDistances` has one value per sequence equal to `commandDistance` of that sequence against the others; `rejectBasis` is the nearest-rank 95th percentile of them; all three are unchanged by permuting the sequences.
**Validates: Requirements 1.8, 20.3**

### Property 47: Distinctness_Check
For any three `CommandTemplates`, `distinctnessCheck` returns exactly 3 pairs, is `ok` iff every pair has `cross` ≥ `DISTINCT_FACTOR` × the larger of the two Intra_Distances, names the pair with the smallest `cross` minus `required` as `closest`, and always blocks a set whose second Command holds near copies of the first Command's Templates.
**Validates: Requirements 2.1, 2.5**

### Property 48: Matcher accepts its own Templates under leave-one-out thresholds
For any Command with 4–5 Templates, any `matchK` in {1, 2} and any `dRejectFactor` ≥ 1, the Command_Distance of each Template to the other Templates of its Command is at most that Command's Reject_Threshold, so the `unknown-sound` check never rejects a held-out Take that is as close as the enrolled ones; and `commandDistance` equals the mean of the `k` smallest single DTW_Distances.
**Validates: Requirements 20.2, 20.3**

### Property 49: unknown-sound boundary
For any schema 3 Profile and candidate, with the nearest Command i (lowest index on a tie): the outcome is `unknown-sound` iff Command_Distance(i) is greater than Command i's Reject_Threshold (equal is accepted by this check), whatever the margin; a candidate unrelated to every Command (distance above all thresholds) is `unknown-sound`.
**Validates: Requirements 20.4**

### Property 50: ambiguous boundary and order
For any schema 3 Profile and candidate whose nearest Command passes the Reject_Threshold, the outcome is `ambiguous` iff the second-nearest Command_Distance is below `MARGIN_FACTOR` × the nearest (equal is accepted), else the nearest Command is accepted; when both checks would fail the outcome is `unknown-sound`.
**Validates: Requirements 20.5, 20.6**

### Property 51: One outcome, deterministic
For any schema 3 Profile and candidate, `matchCandidate` returns exactly one of an accepted Command, `unknown-sound` or `ambiguous`, and two calls with the same inputs return equal outcomes.
**Validates: Requirements 20.10**

### Property 52: Verification plan
For any seed, `planVerification(seed, 9)` has 9 prompts with exactly 3 per Command, and the same seed gives the same order.
**Validates: Requirements 2.6**

### Property 53: Verification verdict
For any 9 prompt results, `resolvePrompt` gives `correct` iff the accepted Command equals the prompted one, `wrong` iff a different Command was accepted, and `miss` for a rejection or a timeout; `verificationVerdict` passes iff `correct` ≥ `VERIFY_PASS` and `wrong` is 0, and `confused` lists every prompt that was not correct with its prompted and heard Commands.
**Validates: Requirements 2.8, 2.9**

### Property 54: Command sources follow the verified flag
For any Profile (none, schema 2, schema 3 unverified, schema 3 verified) and `inVerification` flag, `commandSourcesEnabled` is false for none, `inVerification` for schema 3 unverified, and true for schema 2 and schema 3 verified; `profileState` maps them to `none`, `legacy`, `unverified`, `verified`, and the Voice Studio is closed while the state is `unverified`.
**Validates: Requirements 1.14, 2.10**

### Property 55: Profile schema 3 round trip and no media
For any valid schema 3 Profile, `parseProfile(serializeProfile(p))` equals p, and the serialized text contains only the documented keys, with every template vector of length 12 and no sample array.
**Validates: Requirements 1.9, 1.10, 21.1, 21.5**

### Property 56: Profile parsing is total and names the invalid field
For any string or JSON value, `parseProfile` returns a Profile or a typed error and never throws; for any valid schema 3 Profile with one field made invalid (fewer than `ENROLL_MIN_CONSISTENT` Templates, a vector of length other than 12, a non-numeric or null coefficient, an empty or duplicate Chosen_Word, a non-boolean `verified`), it returns `ok:false` with that field's name.
**Validates: Requirements 1.11, 21.2, 21.3**

### Property 57: Schema 2 compatibility
For any valid schema 2 Profile, `parseProfile` returns it unchanged, `usesTemplates` is false, the Command_Detector gives the Day-1 results for it, and `ProfileStore.load` performs no write.
**Validates: Requirements 20.7, 21.4**

### Property 58: Take segmentation equals runtime segmentation, 700 ms limit
For any BurstFrame stream, `createTakeSegmenter` and the `createBurstTracker` of a schema 3 Profile find the same onsets and ends and give the same reasons for the checks that come before recognition in `REJECTION_ORDER`; a Burst of 401–700 ms is accepted by the tracker of a schema 3 Profile and rejected `too-long` for schema 2, and one above 700 ms is `too-long` for both.
**Validates: Requirements 1.16, 14.1**

### Property 59: Rejection text names the Chosen_Word
For any Rejection_Reason and any three words, `rejectionMessage` returns a non-empty sentence; for `unknown-sound`, `ambiguous` and `inconsistent-take` it contains the word of the Command it names, and for `inconsistent-take` it equals the R1.18 text.
**Validates: Requirements 8.7, 1.18**

## Error Handling

| Condition | Behaviour | Req |
|---|---|---|
| Permission denied, no device | Error names the cause; no capture for it; Fixed_Controls stay operable | R12.6 |
| Context rate ≠ 16000 | `MicError('unsupported-sample-rate')`, nothing starts | R3.1 |
| No audio block for 500 ms | No Command_Event; "audio input has stalled" | R3.8 |
| No Profile, corrupt, or a schema other than 2 or 3 | Profile cleared, message, banner, command sources disabled | R1.11, R1.14, R21.3 |
| Schema 3 Profile with `verified` false | Voice Studio closed, command sources off outside the Verification_Round, banner | R2.10 |
| Schema 2 Profile | Loaded unchanged on the Gaussian_Fallback, banner recommends a new Enrollment | R2.10, R21.4 |
| Face in under 80% of silence segment | Cause stated, no Neutral_Pose, retry | R1.3 |
| Chosen_Word empty or equal to another | Field marked, next Enrollment not started | R1.1, R1.21 |
| Take differs from the earlier Takes | Tag `inconsistent-take`, "Lần này khác các lần trước…", one retry; after `ENROLL_MAX_RETRIES` the window ends | R1.17–R1.19 |
| Enrollment short of `ENROLL_MIN_CONSISTENT` Takes | Names the Command, offers another Chosen_Word, one restart, then stop with no Profile | R1.7, R1.18 |
| Silence_Level above −50 dBFS | Warning (rain, fans), continue | R1.15 |
| Two Commands too close (Distinctness_Check) | Block, message with both words, re-enroll at least one, check again | R2.1, R2.5 |
| Verification_Round fails | Names the confused Command, offers to re-record only it, then check and round again | R2.9 |
| Separability below threshold (Gaussian_Fallback only) | Warns naming both sounds; continuing sets the flag | R2.4 |
| Burst unlike every Template, or between two Commands | `unknown-sound` or `ambiguous` with a message naming a Chosen_Word, no Command_Event | R8.7, R20.4, R20.5 |
| No faceFound 120 / 500 ms; out of Work_Zone | Lock and hold; Rest_State; preview discarded | R13.6, R13.7 |
| Candidate rejected | One Rejection_Reason shown and logged | R8.7, R14.10 |
| Label track defect or no labelled burst | Fixture rejected; report FAIL | R5.1, R5.2 |
| Only proxy Fixtures or no thresholds record | Verdict PENDING | R5.9 |
| Parity above 1e-5 | Test fails with Frame, coefficient, both values | R6.1 |
| Command invalid in this Phase | Drawing unchanged, reason shown | R9.11 |
| PNG export fails | "export failed, try again" | R9.10 |
| Non-same-origin request, URL in bundle, CSP missing | Test or build fails; submission gate not READY | R16.2–R16.5 |

## Testing Strategy

Test files are written by `vj-test-builder` only. Property tests use Vitest + fast-check, `fc.assert(..., { numRuns: 100, seed: 20261129 })`, one test per property, tagged `// Feature: vocal-joystick, Property N: <title>`. Properties 1–16, 26–27, 30–31, 33 run in `packages/*/test/`; 17–25, 28–29, 32, 34–38 in `apps/web/e2e/unit/`. A1: Properties 39–51 and 55–58 run in `packages/vj-dsp/test/` (`dtw*`, `enrollment*`, `templateMatcher*`, `profile*`); Properties 52–54 and 59 in `apps/web/e2e/unit/` (`verify*`, `enroll*`), and Property 5 uses `enrollment*`. Generators bias to boundaries: stream lengths 0/399/400; burst 119/120/400/401 ms and, for schema 3, 699/700/701 ms; gaps 59/60 and 299/300 ms; energy at Entry_Level and Release_Level ± 0.01 dB; voicing at 0.72/0.82; jaw 249/250/600/601 ms; face gaps 119/120 and 499/500 ms; A–B distance at `SHAPE_MIN_PX ± 1`.

**A1 generators and oracles.** Synthetic "words" are smooth c1..c12 trajectories of 15–70 Frames from a seeded generator; repeats add noise below 0.25 × `CONSIST_ABS` per Frame and a time stretch within ±20%; a "different word" is an independent trajectory kept only when its DTW_Distance to the base exceeds 3 × `CONSIST_ABS` (`fc.pre`). Properties 49–51 are model-based: the oracle recomputes the rule from `commandDistances`, with the boundary cases set by choosing `rejectBasis` equal to the computed nearest distance (`dRejectFactor` 1) and just below it. No property test uses real audio. The Day-2 slice below builds its schema 3 Profile from synthetic Takes through `enrollFromSignal`, marked verified.

**Day-2 slice without a browser hook.** `apps/web/e2e/unit/slice.test.ts` runs under Node: `createArrayFrameSource` (seeded synthetic "ah" bursts) and `createArrayCameraSource` (scripted Head_Samples with jaw motion) feed the real `createRuntimePipeline` and `createSession`. It asserts: Line armed, "ah" places A, a second "ah" commits one Operation, CANCEL when idle undoes it, a second shape is committed. A missing component fails the test. `apps/web/e2e/png.spec.ts` (Playwright on the Vite dev server, page `e2e/fixtures/png-bench.html` importing `renderOperations` and `exportCanvasPng`) checks Property 23's pixel equality. The fake camera has no face, so no browser test injects Head_Samples.

**Browser regression** (Playwright, Chromium with the `tech.md` fake-device flags, production build under `vite preview`): the R16.4 session of at least 60 s with Stop Camera and Mic and page close (zero non-same-origin requests, CSP asserted, `getUserMedia` only after the gesture, indicators present then removed); p95 Processing_Latency (R3.5); digital-silence and room-ambient WAVs give zero Command_Events (R4.9; only a missing room-ambient file is PENDING); both Screens fit 1366 × 768 (R7.1). Command accuracy is gated in Node on Fixtures only.

**Example and smoke tests:** the R1 wizard flow, A1 flows with fake runners (R1.6 bounds 53000 and 104000 ms, R1.7 restart, R1.12 delete-profile, R2.5 re-enrollment, R2.7 live tick or cross, R20.7 schema 2 results equal Day-1), R3.1, R6.3, R6.7, R8.6–8.7, R11.1/11.3/11.6, R12.1/12.3/12.8, R13.1/13.9–13.11, R15.3, R16.1–16.3/16.6, R17.2–17.3, R18.1–18.2/18.5, and R19 (P1) through `scoreRobustnessStep`. R20.8 and R21.5 are covered by `tsconfig.pure.json`, Property 55 and the R16.4 egress test. Owner integration (n = 1): R5.3–R5.5, R13.11, R14.9 through T1–T6.

**Gate.** `scripts/gate.sh <task-id>` runs the paired tests scoped to the task's `Owns:` paths and the Kiro diff review; READY only when they exist and pass.

## Decision log

| Change | Source | Where |
|---|---|---|
| Head absolute pointer, burst commands, Fusion, Voice-Rest, HUD, owner log | final-design §0, §2.1–2.5, §3 | Overview, vj-vision, Properties 24–33, 35, 37 |
| Block fix: no `window.__vjProbe`; day-2 slice is a Node test over array sources; PNG via a Vite test page | review-mm block; R5.8 | `tools/harness`, Testing Strategy |
| Head and audio values as initial constants; layered gate, d² rejection, burst-stuck, start-up grace, IOD, leash, Tuning_Panel, Robustness_Test | PROMPT-v2 A–D; filter-tuning cx/ag/kh | Architecture decisions, Constants, Properties 9–11, 31, 38 |
| Reused ideas credited, re-implemented | PROMPT-v2 header; R6.7 | Reused ideas |
| One constants module; unsourced values labelled *proposed* with a reason; four values removed | review-mm concerns | Constants module |
| Pitch anchor corrected to 10/24 = 41.7% from the top | review-mm concern | Head pointer, Property 30 |
| Rejection taxonomy and order | PROMPT-v2 B8; R14.10 | Constants module |
| Vision dependency justified by function and `tech.md`; "only maintained" claim removed | review-mm concern | Self-hosted vision |
| Properties renumbered 1–38 (tasks.md must be re-aligned); PENDING only for data that does not exist | review-mm block | Properties, Owner acceptance |
| Out-of-v1 items dropped; scope by reference to final-design | MULTIMODAL-REVISE2 item 6 | Overview |
| A1 sound enrollment: Chosen_Words, whole-sequence DTW template matcher replaces the per-Frame Gaussian as runtime recognizer; Gaussian kept as fallback for schema 2 | `docs/spec-debate/DESIGN-sound-enrollment.md`; AMEND-enrollment.md | Template recognition, Enrollment and verification, `dtw.ts`, `enrollment.ts`, `templateMatcher.ts` |
| DTW distance: Euclidean local cost, minimum-sum path inside a Sakoe–Chiba band widened to \|n − m\|, divided by path length; ties to the shorter path | open in R20.1, decided here | DTW definition, Properties 39–40 |
| `unknown-d2` renamed `unknown-sound`; `ambiguous` added after it; `inconsistent-take` is Enrollment-only and outside `REJECTION_ORDER` | R14.10 (A1) | Constants module, Properties 26, 28 |
| Profile schema 3 (Templates, `rejectBasis`, `verified`); Reject_Threshold derived at match time so the sliders apply at once; schema 2 read-only | R21 | Data Models, Properties 55–57 |
| `TEACH_BURSTS` replaced by `ENROLL_TAKES`; `CAPTURE_TIMEOUT_MS` 7000 → 15000; calibration bound 29 s → 53 s / 104 s; Property 5 rewritten; Properties 7 and 26 limited to the fallback; Properties 39–59 added | R1.5, R1.6 (A1) | Constants module, Properties |
| Open: `COUNTDOWN_MS` (3 × 1000 ms) is not in the R1.6 arithmetic, as in Day-1; adding it gives 56 s against the 55 s limit | R1.6 | `calibrationMaxDurationMs` |

**File sizes (approximate; shell measurement was denied, estimated from reads):** requirements.md ≈ 36 KB, design.md ≈ 36 KB, tasks.md ≈ 34 KB before its revision (total ≈ 106 KB). To reach 90 KB, the revised tasks.md must be at most ≈ 18 KB, or design.md must lose a further ≈ 10 KB.
