# Final R25 metadata synchronization (approval requested)

The implementation and regression checks are concrete. This proposal changes only the
three existing project-file spec sections; it does not authorize new features or test edits.

1. In tasks.md, task 22.1 Owns: add `apps/web/src/draw/model/operations.ts` (iterative bounds
   for valid large imported strokes), `apps/web/src/ui/overlay.ts` (same safety in fallback
   bounds), and `scripts/gate.sh` (Coordinator: separate Vitest/Playwright paired inputs and
   accept an explicit browser config). Keep test ownership solely with Kiro.
2. In requirements.md R25.4 and design.md Project files reducer: a valid local load can enter
   Voice Studio from the initial calibration screen without starting media. Existing Studio
   behavior, history rebuild and stale-event guards remain as already specified.
3. In R25.12: Open Project is available in the existing startup Settings too, without camera,
   sound profile or autosave. Save/Restore retain their Studio-only requirement.
4. In the Project files design/requirements: failed autosave stays pending for pagehide or a
   later successful save; successful discard rearms pending work. An unreadable recovery copy
   does not pause valid autosave. If a valid autosave appeared in another tab before discard,
   preserve it and explicitly keep autosave paused until reload instead of claiming removal.
5. Document the existing file-status panel as wrapping, readable feedback that does not alter
   toolbar geometry. Restoring/importing with no sound profile must not start hidden sound
   calibration. Snapshot dimensions describe the display canvas; imported coordinates stay
   unchanged, and mismatch warnings show imported and current sizes.

Already verified: 168 scoped unit/property tests, 10 Chromium acceptance tests, web typecheck
and production build. Additional isolated diagnostics covered the failed-save/pagehide retry
and a 199998-point stroke without argument-spread overflow. No gate READY is claimed yet.

Requested ownership exception: Codex applies these bounded spec edits directly to avoid
another agent/permission cycle. Source: .kiro/steering/structure.md reserves .kiro/specs/ to
Kiro vj-spec and instructs other roles to propose changes here. The owner can approve this
specific exception; otherwise the proposal remains for Kiro.
