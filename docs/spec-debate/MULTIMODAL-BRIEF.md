# Spec revision brief — Multimodal Vocal Joystick v1 (owner-approved 2026-11-30)

You are Kiro `vj-spec` (spec mode). Revise `.kiro/specs/vocal-joystick/{requirements,design,tasks}.md` so they describe **v1 of the multimodal design** below. Write only inside `.kiro/specs/vocal-joystick/`. Work through requirements → design → tasks without waiting for approval.

## Sources (read in this order)
1. `kiroween-research/runs/2026-11-30-multimodal-vj/r2/final-design.md` — **the decided design** (mapping table, §2 fusion rules with initial numbers, §3 owner test T1–T6, §4 risks and cut list, "Phạm vi ngoài v1"). This overrides anything older that conflicts.
2. `kiroween-research/runs/2026-11-30-multimodal-vj/k2/findings.md` — requirement-by-requirement keep/change/drop map and draft EARS text for R13 (head pointer) and R14 (command burst).
3. `docs/spec-debate/G4-DELTAS.md` and `docs/spec/08-quyet-dinh.md` — earlier approved deltas and decisions (D-18…D-22 locked 30/11). Apply those that still fit v1; drop those about sustained-vowel steering, dwell, Freehand or Fitts.
4. `.kiro/steering/*.md` (product, tech, structure, privacy, evidence).

## Owner decisions (binding)
- Product: **head = absolute position pointer; short voiced "ah" fused with jawOpen = the single "do it here" verb (place point / confirm); "ee" = menu (tool / colour / size); "oo" = cancel / undo; head turned away ≥1 s = rest; Voice-Rest mode = silent open-close mouth replaces "ah" (modes exclusive); voice-load HUD.**
- **OUT of v1:** sustained-vowel steering, Classic 2005 vowel-direction mode, rate control, dwell, pop/tongue click, four-mouth-shape matching, Freehand, Fitts benchmark, redo, gaze, OS pointer, backend, accounts, telemetry.
- Two-point Line/Circle (D-19) stays; one Undo = one shape; PNG export; Halloween card demo.
- **Privacy:** camera and mic data stay in memory on the device. MediaPipe `@mediapipe/tasks-vision` is **self-hosted** (wasm + model from the same origin, version pinned) and its built-in usage logger (posts to `odml.pa.googleapis.com`, upstream issue #6407) is **removed by a documented local patch**; CSP `connect-src 'self' blob:` plus `script-src 'self' 'wasm-unsafe-eval'`. Add a requirement that a browser test proves **0 requests leave the origin** over a ≥60 s session including shutdown.
- New runtime dependency allowed: `@mediapipe/tasks-vision` only (justify in design). No other runtime deps.
- All thresholds in final-design §2 are **initial values**; make them named constants with the owner test (T1–T6) as the tuning step.

## Constraints
- Keep the existing format: requirements in EARS with P0/P1, correctness properties with `Validates` tags, interface contracts in design.md, every task tagged `[impl]` or `[test]` with requirement IDs and an `Owns:` line (paths per `.kiro/steering/structure.md`: implementation in `packages/vj-dsp/src/`, `packages/vj-vision/src/` (new, pure TS head/fusion logic), `apps/web/src/`; tests in `packages/*/test/`, `apps/web/e2e/`, `tools/harness/`).
- **Make the spec smaller, not larger:** target total ≤ 90 KB for the three files (currently 144 KB). Remove cut scope instead of marking it. ≤ 14 top-level tasks; order them so a thin vertical slice (camera + mic → pointer → "ah" place A/B → Undo → PNG) is buildable on day 1–2 and polish on day 3.
- Task 1 must have paired tests so it can reach READY (fix review1 block #2).
- Add a short "Decision log" at the end of design.md mapping each change to its source (final-design section / k2 row / G4 delta).
