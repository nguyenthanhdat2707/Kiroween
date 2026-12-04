# Fix the Codex review findings (same rules as the original task; edit apps/web/src only, no tests, no commit)

Verify each finding in the code first; if one is wrong, say why in worker_done instead of changing it.

1. [block] `app.ts` ~1035-1047 with `core/session.ts` ~899: while the pen-down countdown is pending, the projector still
   treats Pencil/ErasePen as drawing and returns the confined canvas position. Moving the head off the canvas during the
   countdown therefore never reaches the off-canvas cancel branch, and the pen starts at the border. Fix: detect raw
   off-canvas aim while pen-down is pending and cancel before confinement; normal confinement continues after pen-down.
2. [block] `core/session.ts` ~440, ~974-981, ~1005: `commitPenDown` rejects only stopped/Rest/overlay. A face-loss
   transition to locked leaves the pending timer alive, so a deadline during a brief face loss creates a Preview stroke
   that resumes when tracking returns. Fix: clear the pending pen-down on tracking loss, and require live tracking
   at commit.
3. [block] `app.ts` ~382, ~1580, ~1689: `startTeachCommand` calls `spoken?.setEnabled(false)` and the audio loop keeps ASR off
   while `teachCmd` is set, so the documented "cancel" cannot stop a recording (and may become a training sample).
   Fix: keep a restricted recognition path during teaching that only handles cancel, handled before the recording guard.
   If that is not feasible, change the Teach guide text so it does not promise a voice cancel, and say so in your report.
4. [concern] `model/voiceIntent.ts` ~183, ~457-464: "ok/okay/select" are global `place` aliases, so they act on the canvas
   with no modal open, widening the frozen grammar. Fix: make them modal-only selection intents (act only while Settings or
   Teach is open); with no modal open they do nothing.

Run `npx tsc --noEmit -p apps/web` and at most 2 targeted vitest runs. Report changed files via worker_done.
