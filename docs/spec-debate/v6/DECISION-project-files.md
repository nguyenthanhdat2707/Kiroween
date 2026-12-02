# Project files: owner-authorized implementation scope

Owner, 2026-12-01: requested analysis, selection and immediate implementation of file saving.

## Decision

Versioned UTF-8 JSON, extension `.ghostbrush.json`, format `ghostbrush`, version 1.
One current canvas: document dimensions, committed operations, current colour/width,
shape-assist and symmetry settings. Preserve rawStroke and symmetry pair IDs for editing.
No camera/audio, calibration, voice templates, arbitrary HTML, executable content or dependencies.
No fake multipage/rotation/zoom support; those features require their own specifications.

Save Project downloads an editable snapshot. Open Project validates the entire bounded file
before replacing anything, rejects unknown versions/tools and non-finite/malformed geometry,
and retains a recovery snapshot before replacement. An open draft blocks explicit save/open
until finished or cancelled; it is never silently discarded. A local autosave stores completed
drawing changes with debouncing, flushes on pagehide, and restores at startup. Storage errors
must be visible; corrupt autosave is retained rather than silently deleted or overwritten.
Local autosave is device/browser-local and is not a downloaded backup. Download initiation
must not be described as confirmed disk persistence.

Keep original document geometry: on different viewport sizes, uniformly fit the imported
canvas to the available canvas and scale geometry/ink consistently; preserve the document
dimensions via an explicit normalization contract. Prefer keeping coordinates unchanged if
the current rendering contract cannot safely support fit without a viewport feature.

Initial native file controls live in existing helper settings, with English labels and keyboard
access. They do not change frozen toolbar/eye meanings. Browser OS file pickers/download dialogs
remain native and cannot be promised hands-free operation; full head-only file access is deferred.

## Plan / interfaces

1. Kiro spec owner records the R22 extension and paired 22.1 impl / 22.2 tests in the spec;
   Kiro test builder owns new tests, Codex owns implementation. Existing tests are untouched.
2. `storage/project.ts`: `ProjectDocument`, `parseProject(json)`, `serializeProject(project)`,
   `createProject(draw, canvas)`, `createProjectStore(storage)`; pure bounded validation and
   explicit storage errors. Store interface: load/save/recover, with documented keys.
3. `UiAction`: `load-project` with validated DrawState. Reducer replaces completed ink,
   resets draft/overlay/history, advances context so delayed commands cannot mutate the load.
4. `app.ts`: autosave/restore and safe file download/open adapter. `ui/screens.ts`:
   Save Project / Open Project / Restore previous drawing controls and persistent save status.
5. Scoped tests, web typecheck/build, then `scripts/gate.sh 22.1`. No commit, push or deployment.

## Review focus

Malformed/oversized imports must leave current drawing untouched; storage quota failures
must not report success; old undo/delayed commands must not cross imports; rawStroke recursion
must be bounded; autosave must not overwrite recovery/corrupt data silently.
