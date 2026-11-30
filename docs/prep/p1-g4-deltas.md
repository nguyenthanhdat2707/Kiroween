# P1 — Consolidated spec delta list for G4 (Claude, medium)

ROOT = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen`. Write **only** `docs/spec-debate/G4-DELTAS.md`. Do not edit `.kiro/`, `docs/spec/`, code, or anything else. No installs, no git. Never read credential paths or print environment variables.

Goal: tomorrow, after the owner's H1–H3 experiments, Kiro spec mode revises `.kiro/specs/vocal-joystick/` once. Give it one complete, unambiguous change list so nothing is missed.

Read: `docs/spec/08-quyet-dinh.md` (D-00 … D-22, statuses), `docs/interaction-research/BAO-CAO.md` (approved interaction model), `docs/spec-debate/review1.json` (3 open blocks), `docs/clarification/architecture/review.json` (1 block, 7 concerns), `docs/clarification/DECISIONS.md`, `docs/clarification/product/critique/*.md`, and the current spec files `.kiro/specs/vocal-joystick/{requirements,design,tasks}.md`.

Write `docs/spec-debate/G4-DELTAS.md` (English, tables):
1. **Delta table** — one row per change: id (G4-nn) · source (D-xx / review finding) · decision status (🔒 approved / ✏️ changed / ⏸ pending — copy from 08) · spec location (requirement + criterion ids, design section, property numbers, task ids) · current text (short quote) · required change (precise, testable) · depends on H1/H2/H3 result? (which parameter) .
2. **Removals** — requirements, criteria, properties, tasks that must be deleted or moved to P1 (e.g. Fitts → P1, standalone Draw/Move toggle replaced by D-18, loudness→speed default replaced by fixed speed D-04).
3. **New requirements** needed (stroke model D-18, two-point Line/Circle D-19, preset palette/width D-20, shape-commit pause parameter, dwell-only-when-silent D-01, Stop Mic 1.5 s D-07, layout D-06) with draft EARS acceptance criteria and proposed priority.
4. **Parameters awaiting H1–H3** (e.g. FIXED_PX_S, SHAPE_COMMIT_MS, FREEHAND_END_MS, dwell times) with current initial values from `docs/experiments/h2h3/app.js` and which experiment sets them.
5. **Pending decisions that block parts of G4** (anything still ⏸ in 08), listed separately so the coordinator can ask the owner.
6. **Size budget**: how to bring the spec from ~144 KB to ≤ 60 KB (what to cut, merge, or move to appendices).
Time box 45 minutes. Finish with Orca `worker_done` naming the file.
