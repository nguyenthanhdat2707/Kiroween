# Spec revision 3 — align with Architecture v2 and the clutch/undo design (Kiro vj-spec, spec mode)

Revise `.kiro/specs/vocal-joystick/{requirements,design,tasks}.md`. Write only there. Work through all three without waiting. This is the last spec revision before coding; constants are initial values tuned later by the owner tests (T1–T6, R, V4).

## Sources, in priority order (later items never override earlier ones)
1. Owner decisions recorded in `docs/BUILD-ROOM.md` (30/11): keep `@vj/fusion` as a third package; **`ee` = lock/release (clutch)**, `ah` = confirm/do it here, `oo` = cancel/undo, silent open–close = confirm in Voice-Rest; menu is a toolbar button (not voice); light theme default with dark option; layered audio gate; personal mouth classifier; undo history with "back to mark" and redo.
2. `docs/clarification/architecture/ARCHITECTURE-v2.md` + `adr/ADR-008…014` (module map, contracts, reducer, thin vertical slice, gate contract, vendored patched MediaPipe). Apply its "Spec change list".
3. `kiroween-research/runs/2026-11-30-clutch-undo/cd/findings.md` (state machine, command resolution table, history semantics, rain audio segmentation, constants), `ga/findings.md` (feedback UI), `km/findings.md` (mouth pipeline), `kc/findings.md` (undo stacks, re-anchor on resume).
4. `docs/experiments/h4/PROMPT-v2.md`, `PROMPT-v4.md` (bench behaviour = reference implementation, not code to copy).
5. `docs/spec-debate/review-mm.json`, `docs/clarification/architecture/review-v2.json` (all findings must stay resolved).

## Required
- Packages: `@vj/contracts` (types only) if Architecture v2 chose it, `@vj/dsp`, `@vj/vision`, `@vj/fusion`; apps/web adapters; update R14.8, glossary, design package section, every `Owns:`.
- New/changed requirements: clutch (Held, Reanchor, no-jump resume, neck-margin warning), command table as a testable EARS set, undo/redo/history semantics, live "what is heard" feedback independent of acceptance, rain-proof segmentation and room-relative SFM incl. the teaching path, personal mouth classifier with negative classes, light/dark themes with measured contrast.
- **Tasks = thin vertical slice first** (Architecture v2 §9): Day 1 ends with camera → head pointer → voiced `ah` (energy+voicing+jaw gate) → Line A/B → Undo → PNG, minimal DSP; Day 2 clutch, menu button, Voice-Rest, mouth classifier, history, robustness; Day 3 UI polish, evidence, video. Every sub-task: `[impl]`/`[test]`, requirement IDs, one `Owns:` line, `Paired:` test sub-task for impl; no overlapping Owns within a wave. The gate (`scripts/gate.sh <sub-task>`) checks changed files ⊆ Owns and that paired test files exist.
- One constants module listing every named constant with initial value and tuning step.
- **Size: total ≤ 90 KB** (currently 115 KB) — remove superseded text instead of adding; state byte counts in the Decision log.
- Decision log maps each change to its source.
