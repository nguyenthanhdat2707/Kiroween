1. **block — [apps/web/src/core/session.ts:730](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts:730): Pending eye clicks survive panel closure and act on another target.**  
   Evidence: `advanceContext(m, e.tMs, layout)` synchronizes the pipeline, but leaves the shell’s eye closure and cursor history intact. **Trigger:** begin holding one eye over Triangle while a Line draft remains underneath; close the panel with the mouse before the hold fires. **Consequence:** the old cell position is reinterpreted as canvas and commits the Line. Reproduced in memory.

2. **concern — [packages/vj-vision/src/eyes.ts:167](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/eyes.ts:167): A second hold can fill the bar without clicking.**  
   **Trigger:** first click fires at 500 ms; reopen at 520 ms, close again at 550 ms, and reopen after the bar fills at 1050 ms. The previous refractory interval lasts until 1100 ms. **Consequence:** the second 500 ms hold produces no click despite reaching full progress. Reproduced.

3. **concern — [packages/vj-vision/src/eyes.ts:205](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-vision/src/eyes.ts:205): Progress fills for a hold the detector cannot accept.**  
   **Trigger:** hold normalized scores at left `0.95`, right `0.40`. `cleanWink` remains true, so `winkProgress` reaches 1; the firing condition requires the other eye below `0.35`. **Consequence:** the bar stays full indefinitely without clicking. Reproduced.

4. **concern — [apps/web/src/ui/overlay.ts:105](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/overlay.ts:105): The hold bar disappears at screen edges.**  
   **Trigger:** point at the left stage edge and hold the left eye, or the right edge and hold the right eye. **Consequence:** the bar renders entirely outside the viewport—for example, x = −42…−30 at the left edge—removing the required completion feedback while selecting edge targets.

**Verdict:** Changes requested for the target-retargeting defect and hold-feedback failures. In-memory checks confirmed stamp voice mapping, three-point curve completion, and undo/redo preservation; the import checker passed with zero violations. No files were edited, and no installs or builds ran. Browser rendering and PNG encoding were not exercised.