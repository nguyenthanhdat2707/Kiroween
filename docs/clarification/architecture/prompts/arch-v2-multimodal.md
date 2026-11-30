# Architecture v2 — multimodal Vocal Joystick (Codex, high effort)

ROOT = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen`. Write only: `ROOT/docs/clarification/architecture/ARCHITECTURE-v2.md` and new ADRs `ROOT/docs/clarification/architecture/adr/ADR-008…ADR-01x-*.md`. Do not edit the spec, steering, code or older ADRs (mark superseded parts in your new files instead). No installs, no network writes, never read credential paths.

## Owner request (binding)
"Thiết kế design pattern rồi logic code các thứ cho chuẩn, không phải code bừa." The product must be built on a clear architecture with named patterns, module boundaries, typed contracts and a test strategy — not grown from the throw-away bench.

## Read (in order)
1. `docs/clarification/architecture/STACK.md` + `adr/ADR-001…007` (audio-only baseline: static Vite + strict TS, pure `@vj/dsp`, FrameSource adapters, pure `transition(mode,event)` reducer + effect runner, Node replay tests).
2. `kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md` (decided interaction: head pointer, `ah`+jawOpen confirm, `ee` menu, `oo` cancel/undo, Voice-Rest, HUD; §2 numbers).
3. `docs/experiments/h4/PROMPT-v2.md` + `kiroween-research/runs/2026-11-30-filter-tuning/{cx,ag,kh}/findings.md` (layered audio gate, pointer pipeline, constants).
4. `.kiro/specs/vocal-joystick/{requirements,design,tasks}.md` (revision 2) and `docs/spec-debate/review-mm.json`.
5. `.kiro/steering/{product,tech,structure,privacy}.md`.
6. The bench as a **reference implementation only** (what worked, what got tangled): `docs/experiments/h4/{app.js,tests.js,voicing.js}` — note the coupling problems you see (e.g. one 70 KB file mixing capture, DSP, fusion, state, rendering and tests).

## Deliver `ARCHITECTURE-v2.md`
1. **Layered / hexagonal structure** (ports & adapters): pure domain packages (`@vj/dsp` audio features + voicing + floor + burst segmenter; new `@vj/vision` head-pose → pointer pipeline, mouth features; new `@vj/fusion` command recogniser) with **no browser APIs**; adapters in `apps/web` (mic worklet, camera + MediaPipe, clock, storage, canvas renderer). Dependency rule and import boundaries (and how to enforce them: lint rule or static test).
2. **Data flow as a pipeline of typed streams**: `AudioFrame`, `VoicingFrame`, `FaceFrame`, `PointerSample`, `CommandCandidate`, `Command`, `Rejection{reason}` — TypeScript interfaces with units and clock domain (one monotonic clock; how audio sample time and video capture time are aligned; history ring buffers for the onset − 100 ms latch).
3. **Patterns, each with why and where**: pure functions + reducer state machines (interaction modes Move → Armed → Preview → Move, Voice-Rest, Rest, Menu) with explicit events and effects; strategy objects for confirmation source (voiced vs silent) and pointer mapping; command pattern + undo stack for drawing operations; observer/event bus or simple subscription between adapters and core; config object (all named constants in one module, frozen, with a runtime-tuning overlay for the dev panel); rejection taxonomy as a closed union type.
4. **Module map**: folder tree for `packages/*/src` and `apps/web/src`, each module's single responsibility, public API (function signatures), and which requirement IDs it serves. Keep it small enough for a 3-day build.
5. **Testing strategy**: what is unit/property-tested in Node (pure packages, recorded traces replay for fusion), what is browser-tested (Playwright fake mic/camera, 0 off-origin requests), test ownership per `structure.md` (implementers never edit tests), and the gate.
6. **Performance & threading**: main-thread budget with MediaPipe `detectForVideo` + DSP; when to move DSP to the worklet/worker; frame dropping policy.
7. **Privacy**: self-hosted pinned MediaPipe with the documented logger patch, CSP, the 0-egress test.
8. **Migration from the bench**: which bench code is worth porting (e.g. YIN, floor, latch) and must be re-implemented test-first inside the right package; what must not be carried over.
9. **Build order** that fits the spec tasks: thin vertical slice first (camera+mic → pointer → `ah` place A/B → Undo → PNG), then menu/colour/size, Voice-Rest, HUD, polish.
Write concise English (code and docs are English per AGENTS.md). Add ADRs for each decision that changes or extends ADR-001…007 (status: Proposed). Finish with Orca `worker_done` naming the files.
