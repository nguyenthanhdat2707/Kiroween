# Spec task v3-S2: add the v3 tasks to tasks.md (only that file)

The previous run applied proposal-v3 to requirements.md and design.md but did not touch
`.kiro/specs/vocal-joystick/tasks.md`. Add section C of `docs/spec-debate/proposal-v3.md` as new tasks at the end of
tasks.md, following the file's existing task format (checkbox, id, title, requirement IDs, owned files, test files).
Status to record: 22.1 impl + tests done (voiceIntent/voiceShapes tests passing); 22.2 impl + tests done
(spokenSession.test.ts); 22.3 impl + tests done (spokenController.test.ts, incl. fast path); 22.4 done
(scripts/fetch-vosk.sh + scripts/patch-vosk.py, CSP-safe, hashes in public/vendor/SHA256SUMS); 23.1 impl + property
tests done (packages/vj-vision/test/settle.test.ts); 23.2 impl done, owner run pending; 9.9a done. Add an open task
23.3 "Owner tests T-head (key T), T-asr (key L), T-comfort" with no checkbox ticked. Do not tick any checkbox for owner
tests. Write only tasks.md.

Answers to your previous questions (run 1 could not write because it tried a shell command):
1. Placement: append the new tasks after the last task (task 21) inside the Tasks list, before the "Sizes" paragraph.
2. 23.2 owns `apps/web/src/app.ts` (key T recorder; key L ASR log for 23.3 also lives there).
3. Add 22.1–22.4, 23.1–23.3 and 9.9a to the JSON dependency graph in the same file (22.2 and 22.3 depend on 22.1;
   22.4 depends on 22.3; 23.3 depends on 22.4 and 23.2).
Use the file write/edit tool only. Do not run shell commands. Do not ask questions; apply and report.
