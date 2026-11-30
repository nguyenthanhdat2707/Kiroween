# Proposal v3 — spec amendments for interaction v3

Source: `docs/spec-debate/INTERACTION-V3-DEBATE.md` (§1–§7, red team A responses). Owner brief 2026-11-30 made
spoken parameterised commands mandatory and delegated technical decisions. Apply to
`.kiro/specs/vocal-joystick/requirements.md`, `design.md`, `tasks.md` exactly as below; keep numbering style
(new requirements get the next free numbers, here R22–R24).

## A. Amendments to existing requirements

A1. **R9.9** — replace "four preset colours" wording with: "THE Web_App SHALL offer eight preset colours (Pumpkin
`#EA580C`, Violet `#7C3AED`, Green `#16A34A`, Ink `#1B1B1F`, Red `#DC2626`, Blue `#2563EB`, Yellow `#CA8A04`, Pink
`#DB2777`) and two preset widths, each with a text name, and no free entry." (Spoken colours need red/blue/yellow/pink.)

A2. **R9 (new criterion R9.12)** — "THE Draw model SHALL support a Rect Operation whose points A and B are opposite
corners; Rect is created by spoken commands (R22) and by the two-point tool armed by a spoken shape without size."

A3. **R13.12** — append: "WHILE the Head_Pointer is Settled (R23), the displayed position SHALL stay frozen and the
leash property applies only while Moving."

A4. **R16.1** — replace "add no other runtime dependency" with: "add no other runtime dependency except
`vosk-browser` 0.0.8 (Apache-2.0) and the Vosk Vietnamese model `vosk-model-small-vn-0.4` (Apache-2.0), both
self-hosted under `/vendor/vosk/` and fetched only from the app's own origin (R22.8)."

A5. **R10.2** — append: "WHILE the Input_Mode is Voice_Rest, THE Web_App SHALL not act on ASR results."

## B. New requirements

### R22: Spoken parameterised commands (Words mode)

User story: As a user who cannot use my hands, I want to say short Vietnamese commands such as "hình vuông bốn
phân" so that a shape of that size appears where I am pointing, without placing a second point.

1. THE Words_Mode SHALL run a local ASR restricted to the closed vocabulary `VOICE_VOCABULARY` plus `[unk]`, and
   SHALL be mutually exclusive with voice Burst commands: WHILE Words_Mode is enabled, voice Burst Command_Events
   SHALL not act.
2. THE pipeline SHALL be layered: ASR text → `parseVoiceCommand` (pure, rule based, no execution) → `sizedShape` /
   colour validation → the session reducer `spoken` event, which applies changes only through the same operations
   as toolbar actions. No model output SHALL execute an action directly.
3. THE parser SHALL accept the grammar of debate §2.4 (shapes with optional sizes, Vietnamese numbers 0–999 with
   `phẩy`/`chấm` decimals and `rưỡi`, units cm/mm/px with cm as default, colours, undo/redo/cancel, place, hold/release)
   and SHALL refuse with exactly one reason from {empty, unknown, ambiguous, missing-dimension, bad-number}.
4. WHEN a sized shape is recognised, THE Web_App SHALL create exactly one Operation centred at the Latched_Position
   (Tracking) or the held point (Held) with the current ink style, as one undo step.
5. WHEN a shape is recognised without a size, THE Web_App SHALL enter Preview with A at the latched point; the next
   PLACE sets B (D-19).
6. Document units: 1 cm = 96 / 2.54 CSS px (CSS absolute units); sizes below 0.2 cm or above the canvas diagonal, or
   a centre outside the canvas, SHALL be rejected with the limit shown as text. The UI SHALL label sizes "cm theo bản
   vẽ" (not physical screen size).
7. THE Latched_Position of an utterance SHALL be the pointer position at the start time of its first recognised word
   minus Latch_Lead_Ms, from a pointer history of at least 5 s; live tracking SHALL not freeze during speech.
8. Out-of-grammar or low-confidence speech (word confidence < 0.5 → `[unk]`) SHALL not act and SHALL not show an
   error (normal conversation stays silent); other refusals SHALL show what was heard and why, as text.
9. THE ASR, its model and all audio SHALL stay in the browser (R12); the model loads from the app origin only.
10. Anti-chatter (spike: grammar decoding maps ordinary speech onto command words with confidence up to 0.98):
    command heads SHALL be full phrases ("hình vuông", "màu đỏ"); "thôi", "bỏ", "đặt", "chấm", "trở lại" and bare
    "đường"/"vuông"/"tròn"/colour names SHALL not be commands; only [unk] and the prefix words vẽ, cho, tôi, một, cái,
    hãy, chọn, đổi, sang may precede the head; several command words in one utterance SHALL be refused silently.
11. Fast path: Vosk's own endpoint fires 1.0–1.3 s after speech (measured, Chromium WASM). A complete command in the
    partial result SHALL act after Fast_Quiet_Ms (150 ms) of quiet for one word or Full_Quiet_Ms (350 ms) for more;
    a shape without size SHALL wait for the final result; the final result SHALL not act a second time.
12. ASR audio SHALL be fed only in Voice Studio, availability live and Input_Mode Voice.
13. Build: vendor files SHALL match `public/vendor/SHA256SUMS`; the model archive is built deterministically by
    `scripts/fetch-vosk.sh`.

### R23: Adaptive settle (head pointer)

1. THE Head_Pointer SHALL enter Settled when the One Euro velocity magnitude stays below Settle_Speed_In (2 °/s) for
   Settle_Ms (150 ms), freezing the filtered pose; it SHALL leave Settled when the filtered pose moves more than
   max(Settle_Radius_Min 0.2°, Settle_Sigma_K 3 × σ) from the frozen pose or the speed exceeds Settle_Speed_Out
   (5 °/s), where σ² is an EWMA (α 0.02) of the raw − filtered residual learned only while slow (all initial, T3).
1a. Entering Settled SHALL also require convergence: the EWMA (α 0.2) of the signed raw − filtered residual is at most
   max(0.03°, 0.5 σ), so the pointer never freezes while the One Euro filter still lags behind a large move.
1b. Property budget: settle SHALL add at most 0.5 px of lag over the same filter without settle (Day-1 itself is
   ~3.5 px from the target 700 ms after a 10° move; that is One Euro lag, unchanged here).
2. On leaving Settled the displayed position SHALL glide to the live target within Settle_Glide_Ms (120 ms).
3. THE settle stage SHALL be a pure function of the Head_Sample history (R13.10) and SHALL be disabled when its
   params are absent.
4. [Owner test T-head] key T SHALL record 60 s of raw Head_Samples to a local JSON download; final thresholds are set
   from this trace, not from synthetic data.

### R24: Interaction arbitration

1. Input modes: Sounds (Burst commands, existing), Words (R22), Voice_Rest (R10); exactly one active.
2. Priority: safety locks (face lost, Work_Zone exit) > cancel > other commands; at most one command per utterance;
   Command_Lockout_Ms applies after any command.
3. Spoken shape, colour and undo SHALL work in Tracking and Held; in Rest, SafetyHold and Inactive they SHALL not act.
4. Voice words for Rest/resume, clear-all and fine mode are out of scope for 2026-12-05.

## C. Tasks to add (tasks.md)

- 22.1 Parser + validator (`apps/web/src/model/voiceIntent.ts`, `draw/model/voiceShapes.ts`) — impl done; tests
  `apps/web/e2e/unit/voiceIntent.test.ts`, `voiceShapes.test.ts` (62 passing).
- 22.2 Session `spoken` event + feedback effect — impl done; tests pending (`apps/web/e2e/unit/spokenSession.test.ts`).
- 22.3 `audio/spoken.ts` controller (latch from first word start) — impl done; tests pending.
- 22.4 Vosk adapter + self-hosted assets + fetch script — pending owner approval of the dependency.
- 23.1 Settle stage in `vj-vision/head.ts` — impl done; property tests pending (`packages/vj-vision/test/settle.test.ts`).
- 23.2 Head trace recorder (key T) — impl done; owner run pending.
- 9.9a Update R9.9 tests for eight colours (`apps/web/e2e/unit/session.test.ts`, the "four colours" assertions).
