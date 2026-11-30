# Phase C — decisions for the owner (G1, G2, G3)

One page to approve. Details live in the linked files. Orca run `run_12f4983033ad`; gates are pending in Orca.

## G1 — Product concept and design system

**Look first:** `http://127.0.0.1:8770/prototypes/index.html` (keys 1–4 = sounds, Shift = louder, release = silence; dwell selects). Server: Orca tab "Prototypes server".

| Concept (`product/concepts.md`)                                                                        | Judge critique (Kiro haiku)                                            | Accessibility critique (Kiro sonnet)         |
| ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- | -------------------------------------------- |
| **C1 VoiceDraw & Fitts Lab** — calibrate → Voice Studio (Draw/Move) → Fitts benchmark (≈ current spec) | build with changes; strongest for judges (Fitts + PNG)                 | build with changes                           |
| C2 VocalDeck Workbench — pan/pin a document by voice                                                   | drop (weak user problem; PDF needs a 500 KB dependency)                | drop                                         |
| C3 VocalHaunt — 360° glide + theremin/ghost game                                                       | keep only the Glide toggle; game is keyboard-simulated, glide unproven | drop game; Glide only after a real-mic spike |

**Recommendation:** build **C1**. Optional P1: C3's Cardinal/Glide toggle, only after a real-mic glide test, using the spec's top-1 confidence gate. Drop C2 and the C3 game.

**Must-fix in C1 before it is spec'd** (both critiques agree or one raises a block):
1. **Silence-gated dwell** — dwell progress accrues only while the voice gate is closed, so passing over a button never clicks it (Midas touch; an accidental hit was observed in headless tests). Cost: Fitts time includes the stop; bits/s may drop (UNKNOWN).
2. **Fits 1366×768 with no scrolling** — ≤ 5 visible dwell targets, the rest behind one "More".
3. **Stop Mic isolated** — own corner, longer dwell (1.5 s), never next to "Next screen"; restart needs one helper gesture (browser rule).
4. **Strokes** — pen lifts after 500 ms of silence (a breath does not split a stroke); Undo removes the whole stroke.
5. **Honest Fitts screen** — no invented numbers; report bits/s with and without dwell time, label measured vs proxy, keep the Harada CHI 2009 cohort note.
6. **Design system "Lantern"** (`product/design-system/`) with fixes: dwell-ring contrast ≥ 3:1 in all states, 16 px minimum for state text, live-region announcements on change only, a visible Halloween decoration layer, success states for Export and Fitts complete. P1: Rest mode, comfort settings (dwell time, max speed).

The single most important judge point: **record the demo with your real laptop mic**, not the simulator.

## G2 — Architecture and technology stack

`architecture/STACK.md` (Codex gpt-6.2-sol high) + 7 ADRs (Proposed) + Kiro review `architecture/review.json` (sonnet: 1 block, 7 concern).

**Recommendation: approve the stack as proposed:**
- Static Vite app, strict TypeScript, **vanilla DOM + native controls, no UI framework**; Canvas 2D for ink; CSS custom properties from one token source.
- **AudioWorklet for capture only**; DSP = strict-TS port of the spike `vj-core.js` in `@vj/dsp`, shared by browser and Node; no WASM, no Meyda.
- State: one pure `AppMode` reducer + controller-local state; no store library.
- Tests: Vitest + fast-check (Node, owner accuracy by replay), Playwright + Chromium fake mic (latency, silence, privacy).
- npm workspaces, Node 26, Vite; Vercel static now, S3 + CloudFront later.
- **0 runtime dependencies**; 6 dev dependencies (typescript, vite, vitest, fast-check, @playwright/test, @types/node).

**With the review fixes:** add a receipt timestamp to `RawFrame` (latency was under-reported) · lock (`flock`) the browser-timing step in the gate · day-1 check that Vercel builds on Node 26 · git-ignore owner/proxy fixtures, generate the parity fixture instead of copying Hillenbrand audio (licence unknown) · one "required spec deltas" table · a no-`any` check in the gate.

## G3 — Observability and control

`observability/PROPOSAL.md` (+ `INVENTORY.md`, `plugin-spike.md`).

**Recommendation: option A now (~1.5 h), plugin panel after submission.**
- Orca stays the single control plane: one Orca Run per phase/sprint, every worker launched on an Orca task, every approval an Orca gate (as done in this phase).
- `scripts/run-kiro.sh`: every Kiro run gets an Orca task + named tab + a run record (fixes "Kiro outside Orca").
- `scripts/build-room.py`: regenerates `docs/BUILD-ROOM.md` from Orca JSON + run records + session logs (tool-call counts, tokens), every value labelled OBSERVED / REPORTED / UNKNOWN.
- Owner: enable Orca session search; check Orca's task/board view; check Kiro `/usage`.
- Not now: Orca plugin panel (feasible read-only via CLI polling, ~0.5 day; no orchestration API in plugins), custom dashboard.

## After approval — G4 (standardize), then sprint 1
1. Write decisions into `.kiro/steering/` (tech, structure, product, design-system), `docs/adr/` (accepted ADRs), `AGENTS.md`.
2. Kiro spec mode revises the spec once: chosen concept + must-fixes + stack deltas + the 3 open review1 blocks, and **cuts it down** (target ≤ 60 KB total). Kiro haiku review → must pass.
3. Build option A tooling (1.5 h), sprint plan with model/effort per task, then sprint 1 (day-1 owner recordings + DSP port + scaffold).

## Model policy in force
Kiro: Claude only — sonnet for hard work, haiku for simple/review/gate. Workers: FE/UI from approved spec → Haiku or Sonnet low; DSP/timing → Sonnet medium or Codex medium; Codex high only for rare selection work. Model + effort + reason stated before each launch.
