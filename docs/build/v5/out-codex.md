1. **block — Held rejects every dock wink/dwell, including Unlock.**  
   Location: [app.ts:393](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts:393), [commandTable.ts:167](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/commandTable.ts:167).  
   Evidence: dock actions dispatch native `"place"`, but Held resolves PLACE to `NONE('held')`.  
   Trigger: a non-winker without long-close capability dwells on Lock, then attempts to unlock through the dock.  
   Consequence: the displayed Unlock target cannot release the pointer; recovery requires voice or a hand. Other dock actions are also ignored while Held.

2. **block — A latched Hủy wink can delete a previously completed shape.**  
   Location: [app.ts:214](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts:214), [session.ts:166](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts:166), [session.ts:232](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts:232).  
   Evidence: automatic lift turns an undersized stroke into `MOVE_PHASE`; Undo then chooses `undoOne` whenever the phase is Move.  
   Trigger: retain an earlier shape, start a short Free stroke near the canvas edge, leave the canvas, and begin a wink on Hủy before 300 ms but reopen after 300 ms.  
   Consequence: automatic lift drops the short draft first; the pending Hủy wink then removes the earlier finished shape. Reproduced through reducer transitions.

3. **block — Face flicker re-arms dwell without leaving the target.**  
   Location: [app.ts:429](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts:429).  
   Evidence: `if (!ok || cursor === null) { dwell = null; ... }` discards the fired latch when availability becomes locked.  
   Trigger: dwell on Undo until it fires, remain on Undo, briefly lose face tracking, then recover and hold for another 1500 ms.  
   Consequence: another shape is undone without leaving or deliberately re-arming the target. The extracted dwell implementation reproduced two deletions.

4. **block — Dock winks bypass ordering against delayed ASR results.**  
   Location: [app.ts:393](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts:393), [session.ts:438](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts:438).  
   Evidence: row winks dispatch native actions, while the stale-ASR check depends on `lastCommandOnsetMs`, updated only through `spoken()`.  
   Trigger: an utterance starts at 500 ms; a dock Undo wink acts at 1000 ms; the older utterance resolves as Undo at 1200 ms.  
   Consequence: both undos execute. Older colour or drawing commands can likewise act after newer dock choices. Reproduced with two completed shapes.

5. **concern — Dock Lock freezes the wrong position.**  
   Location: [session.ts:348](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts:348).  
   Evidence: Lock passes `displayedPoint(mode)` instead of the activation position `p`; the pointer sink updates the shell cursor without updating the session’s Tracking position.  
   Trigger: start capture, move to the Lock target, then wink or dwell.  
   Consequence: the cursor jumps to its old session position. At 1366×768, activation at `(889,45)` locked at `(683,384)` in the reducer check.

6. **concern — Manual Pause resumes while the head remains turned away.**  
   Location: [session.ts:605](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts:605), [app.ts:232](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts:232).  
   Evidence: a Rest update changes manual Rest to face Rest; later non-Rest updates clear Rest. Pipeline face timers use face presence rather than the work-zone result.  
   Trigger: Pause, then hold yaw at 35° for over one second while the camera still detects the face.  
   Consequence: timer-generated `ok` updates resume the session before the head returns; subsequent frames repeatedly alternate live and Rest. Reproduced with the pipeline and session.

7. **concern — Returning to the canvas can erase an overdue pen lift.**  
   Location: [app.ts:209](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts:209).  
   Evidence: the sink dispatches `stroke-point` first, then unconditionally clears `offCanvasSince` for a canvas position. Elapsed time is checked only on outside samples.  
   Trigger: outside samples occur at 0, 100, 200 and 299 ms; the next sample returns inside at 600 ms.  
   Consequence: the stroke remains open despite exceeding 300 ms outside. Subsequent canvas samples connect the old stroke to the return position.

8. **concern — Mouse activation bypasses the freehand lift behavior.**  
   Location: [app.ts:717](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts:717), [session.ts:377](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts:377).  
   Evidence: mouse controls dispatch `select-colour`, `select-width` or `select-tool` directly; the lift-before-action logic exists only in `activate()`.  
   Trigger: keep the head cursor on the canvas during an open Free stroke and click a colour, another tool or Export with the mouse.  
   Consequence: colour changes recolour the unfinished stroke; tool changes discard it; Export omits it. Wink activation of those same controls keeps the stroke first.

9. **concern — Long-close duration includes time when only one eye was closed.**  
   Location: [eyes.ts:132](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/eyes.ts:132).  
   Evidence: `which` becomes `'both'` after any simultaneous closure, while `startMs` remains the initial one-eye onset.  
   Trigger: left eye closed at 0 ms, both closed at 500 ms, both open at 600 ms.  
   Consequence: the detector emits long-close despite only 100 ms of both-eye closure, causing an unintended lock toggle. Reproduced.

10. **concern — Tracking interruption turns a rejected long rest into a lock gesture.**  
    Location: [eyes.ts:114](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/eyes.ts:114), [eyes.ts:123](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/eyes.ts:123).  
    Evidence: an invalid frame clears `closure`; the next valid closed-eye frame immediately starts another closure.  
    Trigger: keep both eyes closed for 2500 ms, lose tracking at 1500 ms, recover while still closed at 1600 ms, then reopen at 2500 ms.  
    Consequence: the final 900 ms emits long-close even though the continuous closure exceeded 1500 ms and should do nothing. Reproduced.

11. **concern — Narrow viewports violate the R8.8 Stop guard.**  
    Location: [layout/index.ts:90](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/layout/index.ts:90).  
    Evidence: `Math.max(size, ...)` forces minimum-width buttons even when the toolbar and guard cannot fit.  
    Trigger: use a 1024 px viewport; reduce it further to 960 px.  
    Consequence: the Pause-hit-area-to-Stop gap measures 59 px instead of 70 px at 1024; at 960, Pause’s hit area overlaps Stop by 5 px. Pointing within that part of Stop resolves to Pause.

12. **concern — Bottom-edge overshoot misses the bottom dock.**  
    Location: [layout/index.ts:71](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/layout/index.ts:71), [layout/index.ts:130](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/layout/index.ts:130).  
    Evidence: bottom hit areas end at `stage.height`, but containment requires `p.y < r.y + r.height`; head projection clamps to exactly `stage.height`.  
    Trigger: aim below the bottom row so the cursor clamps to `y=768` on a 768 px stage.  
    Consequence: colour and width targets receive neither wink nor dwell at the stage edge. `hitTest({x:300,y:768}, layout)` returned `null`.

13. **concern — ASR in Rest can start eye-check despite the Resume-only restriction.**  
    Location: [app.ts:501](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts:501).  
    Evidence: `"eye-check"` calls `startEyeCheck()` and returns before the session’s Rest filter.  
    Trigger: manually Pause while facing the screen, then say “kiểm tra mắt”.  
    Consequence: eye-check starts in Rest and suppresses wink/dwell input for its 15-second duration, including the Resume target.

The owner demo is **blocked** by the Lock recovery dead end and unintended undo paths. These findings come from source tracing and selected in-memory reducer, pipeline, dwell and detector checks; no files were edited, and no installs or builds were run. Browser interaction and PNG encoding were not exercised.