# Visible Kiro worker: repair project-file contract

Act as the Kiro vj-spec owner. Owner explicitly authorized saving implementation and requires
every agent to run visibly in Orca, with model/effort/reason/output announced. This worker is
claude-haiku-5.5, medium effort: a bounded source-to-spec consistency repair. Do not launch
any agent, headless command, or model subprocess. Target ten minutes. No commits or installs.

Read AGENTS.md, .kiro/steering/{product,tech,structure,evidence}.md,
docs/spec-debate/v6/DECISION-project-files.md, the current R25 / Project files design / tasks
22.1 and 22.2, and actual apps/web/src/model/index.ts, draw/model/operations.ts,
draw/model/state.ts, core/history.ts, core/session.ts, storage/store.ts.

The previous Kiro run added R25 and tasks 22.1/22.2. Repair these specific problems, editing
ONLY .kiro/specs/vocal-joystick/{requirements,design,tasks}.md:

- UiAction uses `kind`, not `type`; load-project carries draw:DrawState.
- Actual state is draw.ink.operations, not draw.operations. Preserve shapeAssist and symmetry,
  rawStroke and pairId because these already exist. Do not drop existing editable data merely
  because an older R9 section did not enumerate it. Current preset widths include 3,8,16,32;
  eraser pen can have Math.max(16,width). Use actual supported tool IDs, vertices, control,
  flipX and points. Validate required geometry for each tool; reject EraseShape as a committed
  operation if production stores deletion as removal rather than an operation.
- Limits 10 MiB / 10000 operations / 200000 points / raw depth 1 are engineer-proposed guardrails,
  NOT owner-measured or owner-fixed numbers. Label honestly. Count all geometric points.
- Autosave covers committed ink/style changes while a draft is open, by snapshotting phase Move;
  never persists draft samples or silently discards the live draft. Explicit Save/Open/Restore
  remain disabled outside Move. A style change during a draft must not lose prior completed work.
- Read failure/unavailable storage cannot imply success. null storage load returns null, writes
  unavailable; corrupt autosave preserved and autosave paused. Resume only after explicit discard.
  Confirm whether ProjectStore needs discardUnreadable():void; define it if necessary so UI does
  not manipulate raw storage behind store protections.
- load-project clears redo and stale overlay/panel but retains the imported operations as the
  new undoable document history, so Undo after opening removes the imported final shape normally.
  It advances context and resets pending actions. Ensure this works while the camera is off.
- Import keeps coordinates unchanged and warns on differing dimensions. Do not claim viewport
  fit or multipage support. Recovery is written before replacement; failed recovery aborts load.
- Document display canvas dimensions and absence of physical-size guarantees explicitly.
- Tests belong exclusively to Kiro test builder. Gate may list paired test paths in impl Owns
  for aggregate scope, but state that Codex must never edit them.

Keep existing unrelated specs, frozen interaction and toolbar intact. No new credentials reads,
network/audio uploads, dependencies or tests/code changes. Report changed sections, final exact
interfaces, and remaining ambiguities. If blocked by a permission menu tell the user/coordinator
through Orca; do not work around it with a hidden subprocess.

Placement: this machine (local), the user requested visible Orca agents here.
