# Spec task v3-S1: apply proposal-v3 to the vocal-joystick spec

Apply `docs/spec-debate/proposal-v3.md` to `.kiro/specs/vocal-joystick/requirements.md`, `design.md` and `tasks.md`.
- Sections A (amendments) and B (R22, R23, R24): copy the requirement text faithfully in EARS style, same heading
  and numbering style as the file (### Requirement 22: …, #### Acceptance Criteria, numbered criteria).
- design.md: add a section "Interaction v3" summarising the layers (ASR → parser → validator → reducer), the Words /
  Sounds / Voice_Rest exclusivity, the latch rule (first word start − Latch_Lead_Ms; fast path from partials),
  the settle stage with convergence, and the constants SETTLE_* table. Link the debate doc.
- tasks.md: add the tasks of section C with their requirement IDs and file ownership; mark 22.1 test status as
  written; do not change other tasks.
Write only those three files. Keep everything else unchanged. Final message: list of edits.
