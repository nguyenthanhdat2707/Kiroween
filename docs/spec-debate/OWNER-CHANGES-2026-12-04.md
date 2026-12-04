# Owner-requested changes, 2026-12-04

The owner asked for these changes directly in a Kiro CLI session while using the app. Several of them change behaviour that
`docs/INTERACTION-FROZEN.md` and `.kiro/specs/vocal-joystick/` describe. **Kiro `vj-spec` has not updated the spec yet**:
this file is the proposal and the record. Implementation was done in the Kiro CLI session; tests were written by the
Kiro `vj-test-builder` sub-agent, which did not edit implementation.

## Evidence

All evidence files are in `docs/spec-debate/owner-changes-2026-12-04/`, taken on the uncommitted working tree on top of
`git HEAD` `db03b33` (`git-head.txt`).

| File | What it shows (measured) |
|---|---|
| `typecheck.log` | `npm run typecheck` in `apps/web`: exit 0 |
| `vitest-full.log` | Full Vitest suite in `apps/web`: 60 files, 2361 passed, 1 skipped, exit 0 |
| `voice-parse-probe.txt` | Output of `parseVoiceCommand` and `rescueCommand` for 30 English phrases |
| `stamps-ghost-pumpkin.png` | The new Ghost and Pumpkin outlines rendered from `STAMPS` |

**Not verified:** `scripts/gate.sh` was not READY for this work. The last gate run,
`docs/evidence/gates/20261204T084326-6.4.json`, is NOT_READY. Its scope step failed because the working tree spans many
tasks. Its browser harness failed because Chromium for Playwright is not installed (`Executable doesn't exist`). No
Playwright test, real microphone or real camera run backs any item below. All voice tests use synthetic fixtures and a
fake ASR engine.

## Changes

### 1. Voice commands: a heard command must act
- **ASR wins over taught words.** A valid ASR command takes precedence over a taught template (`apps/web/src/audio/spoken.ts`).
  This was Codex's earlier change; `docs/spec-debate/VOICE-COMMAND-USABILITY.md` records it.
- **Taught-sound recovery.** When the ASR text is not a command, a taught template within its reject threshold (`dtw.ok`)
  now recovers it; before, it had to be a confident match. The misheard text is remembered for the session as that
  command (in memory only, cleared when templates change). Tests: `spokenGate.test.ts`, "taught sound recovers
  non-command ASR text; the text is learned as an alias".
- **No false "not enough voice" block.** With the speaker filter on, the verdict "not enough voice" no longer blocks a
  recognised command or a taught sound. Only a clear "other speaker" verdict blocks. Test: `spokenGate.test.ts`, "who
  is not gated (SG2)".
- **Lenient parse.** A repeated phrase (`circle circle`) or a hesitation (`um click`) is accepted. In two-word phrases,
  one stray word next to a command is dropped (`high click` → click). Numbers and colour words are never dropped, and
  size words are kept after a shape (`circle radius` is still a missing size). File: `apps/web/src/model/voiceIntent.ts`.
  Tests: `voiceIntent.test.ts`, "lenient retry" and "stray-word drop in two-word utterances"; probe rows in
  `voice-parse-probe.txt`.
- **Key-word rescue by context.** `rescueCommand` applies to phrases of 1 to 6 words.
  - A phrase containing "setting(s)" closes Settings while it is open and opens it otherwise. "open" or "close" in the
    same phrase decides the direction.
  - Otherwise a phrase containing "click" is click.
  - Otherwise a phrase containing "ok/okay" is okay.
  - A successful parse is kept, except bare "settings" while Settings is open, which closes it.
  - Called in `apps/web/src/app.ts`, where the Settings state is known.
  - Probe rows: `red setting`, `yellow setting`, `blue click`, `click undo`.
  - Trade-off accepted by the owner: `click undo` is now click.
  - **No dedicated unit test yet.**
- **English only.** The app always uses English voice commands, and the Vietnamese button is hidden. The camera eye panel
  (`apps/web/src/camera/demoPreview.ts`) is translated: L/R badges, "Left eye closed", "Both eyes open".

### 2. Edit tool (new)
- **Button and voice.** A new bottom-row button **Edit** (`control:tool:Edit`); the voice commands are `edit`,
  `edit shape`, `edit mode` and `reshape`.
- **Two clicks.**
  - The first click near a shape grabs its handle nearest to the cursor; the cursor may be up to `EDIT_HIT_TOLERANCE_PX` = 28 px from the outline.
  - A live preview follows the head.
  - A second click drops the handle there.
- **Handles per shape.**
  - Curve: both ends and the bend point.
  - Line: both ends.
  - Rect: 4 corners.
  - Freehand: first and last point.
  - Circle, Square and stamps: moving the centre moves the whole shape; moving the other point resizes it.
- **Undo.** One edit is one undo step, and Undo puts the original back at its z-order and id.
- **Files:** `apps/web/src/draw/model/edit.ts`, `history.ts` (`editShape`), `core/history.ts`, `core/session.ts`, `ui/overlay.ts`,
  `app.ts`.
- **Tests:** `editTool.test.ts` ("handlesOf", "moveHandle", "pickEdit", "history editShape", "session: voice `edit` and the
  two-click edit"). The bottom-row order is updated in `dockLayout.test.ts`.

### 3. Erase colour
- **What Erase shape removes.** Erase shape now also removes a Fill: when no outline is within 12 px, it removes the newest
  fill that covers the clicked pixel (`eraseTargetAt`, `topmostFillAt` in `apps/web/src/draw/model/operations.ts`). Redo
  restores it.
- **Voice.** `erase color`, `remove color` and `erase fill` select the tool.
- **No dedicated unit test yet**; checked only with a temporary probe that was deleted.

### 4. Suggestions accepted by "ok" or the shape name
- **Accepting.** While the pencil shows a completion suggestion, "ok" or the suggested shape's bare name accepts it, in the
  same way as click. Circle and ellipse both name a round suggestion. Before this, a shape name started a new shape at the cursor.
- **Cursor hint.** `click / “ok” = <family>`.
- **Files:** `apps/web/src/core/session.ts` (`namesSuggestion`), `ui/screens.ts`.
- **No dedicated unit test yet.**

### 5. Drawing numbers and gestures
- **Stamp minimum.** Stamps (Triangle, Star, …) commit from `STAMP_MIN_PX` = 10 px instead of `SHAPE_MIN_PX` = 40 px.
  The owner reported a small triangle that was heard but not drawn. Line and Circle keep 40 px. Tests: `stamps.test.ts`,
  the `STAMP_MIN_PX` properties.
- **Curve pen-down.** The first point of a Curve now has the same 1 s pen-down countdown as Pencil; the end and bend points are
  immediate. Test: `stamps.test.ts`, "session: Curve pen-down countdown on the FIRST point".
- **Drift.** Hold-to-drift moves only left and right (`DRIFT_VERTICAL = false`). The speed went from 0.25 to 0.08 canvas
  widths/s and the boost from 1.4 to 1.2 (`apps/web/src/pipeline/drift.ts`). These numbers come from the owner's
  request; they are not measured. Tests: `drift.test.ts`, "y never drifts" and the speed tests derived from the
  constants.

### 6. Halloween stamps
- **Pumpkin and Ghost redrawn** in a slightly loose, hand-drawn style from the owner's reference sticker: a ghost in a
  witch hat with a star, and a jack-o'-lantern. Every part is a closed contour so that each one can be filled. Preview:
  `stamps-ghost-pumpkin.png`. File: `apps/web/src/draw/model/stamps.ts`.

### 7. Halloween scene stamp (new)
- **The whole reference card as one stamp:** `Halloween`, the 14th stamp in `STAMP_TOOLS`.
  - **Contents:** the ghost in a witch hat, the jack-o'-lantern, two sparkles, three rays and the title "Kiroween".
  - **Hand-drawn look** (`sketch: .006`): each line wobbles a little and runs past its ends. Render and hit-testing share
    `stampPaths` in `apps/web/src/draw/model/stamps.ts`.
  - **Pre-coloured:** the parts are filled with fixed colours under the line art (`paint`), drawn in `paintStamp` in
    `apps/web/src/draw/render/index.ts`. Test doubles without `fill` get the outline only.
  - **Pencil title:** "Kiroween" is written as sketchy pencil strokes (`pencilWord` in `stamps.ts`), in the ink colour,
    not as font text. The `caption` field remains in the code, but no stamp uses it.
- **Preset parts stay clean** (owner follow-up): a part a user would place with a preset shape or the Line tool is drawn
  with that shape's own outline and is not sketched (`cleanPaths`). These are the hat star (Star stamp), the pumpkin's
  eyes (Triangle stamp), the ghost's eyes (ovals) and the three rays (lines). The pencil parts stay sketchy: ghost body,
  arm, hat, pumpkin body, stem, curl, mouth and sparkles.
- **Voice:** `halloween`, `halloween card`, `ghost and pumpkin`.
- **Shapes panel:** it now uses 6 columns when there are more than 15 cells, so the 16 cells fit in 3 rows
  (`apps/web/src/layout/index.ts`). The fit was checked at 1366×768 and 1280×720 with the real palette.
- **Tests:** `stamps.test.ts` covers the 14 stamps and the Halloween outline in the unit box. `shapesPanel.test.ts` covers
  the 16 cells, the 6 × 3 grid and fit inside the canvas at 1280×720. `vitest` passes: 60 files, 2370 tests.
- **Preview:** `owner-changes-2026-12-04/stamp-halloween.png`, rendered from the same data as SVG; it is not a browser
  screenshot.
- **Not tested:** no test covers `stampPaths`, `paint` or the pencil letters.

## Open items
1. `vj-spec` should update `docs/INTERACTION-FROZEN.md` and the spec requirements for items 2–5 (Edit tool, erase colour,
   suggestion acceptance, Curve pen-down, stamp minimum, horizontal-only drift).
2. `vj-test-builder` should add unit tests for `rescueCommand`, erase colour and suggestion acceptance.
3. Before a gate can pass: install Playwright Chromium (`npx playwright install chromium`), then run the gate on a tree
   scoped to one task.
4. On the dev server, Vite reloads the whole page whenever a file in `src` changes, which returns the app to the camera
   screen. Do not edit code while recording the demo.
