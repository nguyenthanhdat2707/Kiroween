Task POC-fix6: owner change after real use (2026-12-04), Excalidraw mode only.

Owner: "the extension is too sensitive; make Lock / Release a double blink of both eyes (two quick blinks in a row);
closing both eyes no longer locks."

Change, ONLY when hosted (`?host=excalidraw`); the default app keeps docs/INTERACTION-FROZEN.md as is:
1. Lock / unlock the cursor = the existing double-blink detector (`stepDoubleBlink`, app.ts ~1623, both eyes closed
   firmly 250 ms–SETTINGS_BLINK_MAX_MS twice within the existing window). Show the existing lock tone/notice.
2. The long both-eyes closure (LOCK_TOGGLE_MS path, `longCloseHoldMs`) must do nothing in hosted mode (no lock, no
   bar). A natural long blink or eyes closed to rest must not toggle anything.
3. Settings in hosted mode: no longer opened by double blink (that gesture is now Lock). Settings stays reachable by
   the Settings button (eye click / dwell) and voice "mở cài đặt" / "open settings".
4. Update the hosted labels: Lock button subtitle "2 blinks" (not "close 2 eyes"), Settings button subtitle
   "button / say", Guide text "Lock: blink both eyes twice".
5. Record the change in docs/spec-debate/excalidraw-ext/DECISION-poc.md under a heading "Owner change 2026-12-04:
   Lock = double blink (Excalidraw mode)". Do not edit docs/INTERACTION-FROZEN.md.
6. "Too sensitive" is ambiguous (cursor speed vs accidental eye events). Do not change any other number; list in
   your worker_done the current hosted values for cursor gain/sensitivity preset, wink hold (500 ms), dwell times
   and magnet constants, so the owner can say which one to change.
Rules as in task-poc-fix3-eye-voice.md. Verify: typecheck, the unit tests covering touched files (e.g.
apps/web/e2e/unit for double blink / eyes) without editing tests, rebuild the extension, check-poc.mjs once.
If an existing test asserts the default-mode behaviour, it must still pass. ~25 minutes. worker_done.
