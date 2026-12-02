# Task 22.2: project-file tests, visible Kiro test builder

You are Kiro vj-test-builder. Model claude-haiku-5.5, effort medium. Owner authorized immediate
implementation of save/open and requires visible Orca agents. Do not spawn agents or subprocess
models. Target ten minutes. Use direct file tools; NO shell discovery, grep, wc or git commands.
The coordinator runs deterministic checks. Do not install, commit or edit implementation/specs.

Read steering and task 22.2 / Project files R25 in .kiro/specs/vocal-joystick/{requirements,design,tasks}.md.
Read actual model/index.ts, core/session.ts, core/history.ts and existing e2e/unit/session.test.ts,
e2e/playwright.config.ts and a browser spec directly (no shell). Own ONLY:
- apps/web/e2e/unit/projectFiles.test.ts
- apps/web/e2e/projectFiles.spec.ts

Production module storage/project.ts will export the exact interfaces in the design:
ProjectDocument {format:'ghostbrush',version:1,canvas:{width,height},draw:{ink:VoiceDrawState}},
createProject(draw:DrawState,canvas:{width,height}):ProjectDocument,
parseProject(json:string):{ok:true,project:ProjectDocument}|{ok:false,error:string},
serializeProject(project:ProjectDocument):string,
createProjectStore(storage:StorageLike|null):ProjectStore,
ProjectStorageError with reason, PROJECT_KEY, RECOVERY_KEY, PROJECT_LIMITS, AUTOSAVE_DEBOUNCE_MS.
Store: load(),save(project),recover(project),previous(),discardUnreadable().
All fields must be runtime validated; unknown operation keys rejected; no phase in files.
createProject strips draft/session/profile/extra data by projecting only allowed drawing fields.
Use supported current stamps/geometry, rawStroke nesting <=1, count all point occurrences.
Use actual current palette and widths. ErasePen only widths16/32. Missing Curve control and
short Free/ErasePen points must be rejected. Verify rawStroke preservation and shapeAssist/symmetry.

Reducer UiAction kind load-project with draw:{ink,phase:{kind:'Move'}}; works on Voice Studio
while stopped/waiting; context advances, old commands ignored, imported history undoable,
redo cleared, overlay/preview/centre/export pending cleared, pending media/profile kept.
There is a stale line saying history emptied in task22.2: follow R25.4 and the later explicit
test requiring imported history to be undoable, NOT that stale line.

Browser UI contract: settings button currently named 'Cài đặt ▾'; use page.locator('#gb-settings-list')
or existing settings patterns. New buttons exact names: 'Save Project', 'Open Project',
'Restore previous drawing', 'Discard unreadable autosave'. File input accessible name
'Open Project file'. Persistent status role status, id gb-project-status. On a fresh install
camera is unnecessary: seed PROJECT_KEY with a valid project before reload to enter Studio.
Save downloads ghostbrush.ghostbrush.json and status 'Download started'. Draft tools block
Save/Open/Restore. Download requires no native picker automation. Import through setInputFiles.
Autosave restores committed ink after reload; recover old drawing before import; parse/recovery
failure leaves drawing and keys unchanged. Discard requires browser confirmation.

Implement meaningful unit/property tests and focused browser tests. Do not introspect private
implementation, add hooks, or assert true to create fake coverage. Avoid giant generated
fixtures consuming minutes. Byte boundary can be JSON padded with whitespace. R25 random
parse totality test uses strings; invalid bytes tested via browser if practical.
Do not run tests yourself; report expected missing-production failure and changed paths.
Finish via Orca worker_done if directly available; if its shell permission asks, leave the
final detailed report visibly in chat. No repeated permission prompts for discovery.

Placement: this machine (local), the user requires visible Orca workers here.
