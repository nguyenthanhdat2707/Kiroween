Reviewed `main...aa768ee`. No files edited, installs, or builds. Findings below include failures reproduced with read-only Node probes.

1. **block — Locking followed by face loss leaves a dead pointer.**  
   **Location:** `apps/web/src/core/session.ts:147,492`; `apps/web/src/app.ts:648`.  
   **Evidence:** Pause changes Held/Reanchor to `{ kind: 'Rest', position: p.position }`; subsequent availability recovery only does `{ ...mode, availability: e.state }`. `syncLock` maps that Rest pointer to pipeline `"tracking"`.  
   **Trigger:** Say “giữ”, lose face tracking long enough to enter Rest, then face the camera again.  
   **Consequence:** Availability becomes `live`, but the session pointer remains `Rest`. The displayed cursor can move while “thả”, “chốt”, and shape commands cannot restore drawing. Reproduced: even native `resume` does nothing once availability is already live. The new lock integration leaves this session recovery gap unresolved.

2. **block — Reanchor permanently removes part of the reachable canvas.**  
   **Location:** `apps/web/src/pipeline/pipeline.ts:94,114`; `packages/vj-vision/src/head.ts:204`.  
   **Evidence:** Offset is calculated as `lock.position.x - aim.x`, then applied as `aim.x + offset.x`; the incoming aim has already passed through `clampToStage(...)`.  
   **Trigger:** On a 1200 px stage, lock at x=900, move the head to the neutral pose mapping to x=600, then release.  
   **Consequence:** The +300 px offset is added after the original mapping has been clamped, so x<300 becomes unreachable regardless of further head movement. A pipeline probe reproduced this restriction. Applying the correction before projection/clamping, as the existing clutch mapping does, avoids this lost range.

3. **block — Freehand confirmation preserves the speech-induced tail.**  
   **Location:** `apps/web/src/core/session.ts:415–416`; `apps/web/src/app.ts:166–167`.  
   **Evidence:** Every pointer update dispatches `stroke-point`, while confirmation commits `placeDraw(mode.draw, pts[pts.length - 1]!, 0)`.  
   **Trigger:** Draw a stroke, start saying “xong”, and move the head before recognition completes.  
   **Consequence:** All movement during recognition is committed. The command’s onset and latched position are ignored, so the required tail cutting is absent. A reducer probe committed the later endpoint rather than the supplied latch. Saying “chốt” also retains the tail and can append a segment back to the latched point.

4. **concern — An older speech command can act on the state created by a newer wink.**  
   **Location:** `apps/web/src/app.ts:313,376`; `apps/web/src/core/session.ts:370–387`.  
   **Evidence:** Both paths dispatch untagged `{ type: 'spoken', ... }`; the reducer executes `case 'cancel': ... cancel(mode, tMs)` without checking the command’s onset against intervening transitions.  
   **Trigger:** With a shape preview open, begin saying “hủy”, wink before Vosk returns, then receive the delayed “hủy” result.  
   **Consequence:** The wink commits the shape; the older cancellation is interpreted against Move and becomes an undo instead of cancelling the pending draft. Reproduced with ordered reducer events. There is no arbitration or context invalidation between these paths.

5. **concern — Two-point confirmation does nothing while the cursor is Held.**  
   **Location:** `apps/web/src/core/session.ts:421–422`; `apps/web/src/core/commandTable.ts:191–194`.  
   **Evidence:** Confirmation routes through `place(mode, at, tMs, 'voice')`, but the Held table row returns `NONE('held')` for voice PLACE.  
   **Trigger:** Arm an unsized circle, aim at its second point, say “giữ”, then say “xong” or wink.  
   **Consequence:** The preview remains open and no operation is committed. Reproduced as `Held / Preview / 0 operations`. The newly added confirmation path cannot support locking the endpoint before confirming it.

6. **concern — The wink detector can fire while the opposite eye is closed.**  
   **Location:** `packages/vj-vision/src/eyes.ts:140–151`.  
   **Evidence:** A one-eye closure ends using only `closedEye >= params.openBelow`; emission checks the previous `c.cleanWink`, without requiring the other eye to be open.  
   **Trigger:** With a stationary head and closed jaw: eyes `(0,0)` at 0 ms, `(0.9,0)` at 100 ms, then `(0,0.9)` at 250 ms.  
   **Consequence:** The detector emits a left wink at 250 ms while the right eye is fully closed. Reproduced directly. Alternating or staggered closure samples can therefore confirm a draft or activate Undo without a completed clean wink.

The branch is **not safe to merge for an owner demo**: lock recovery can disable drawing, reanchor can make canvas regions unreachable, and freehand still commits the speech-induced tail. These conclusions come from source tracing and read-only probes; browser CSP and PNG download behavior were not exercised. No audio-derived network transmission was found in the reviewed source paths, and the Vosk scripts have no changes against `main`.