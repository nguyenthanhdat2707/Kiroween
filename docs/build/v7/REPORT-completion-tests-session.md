# Report: v7 stroke completion, session-flow tests (`vj-test-builder`)

Scope: `REPORT-completion-grid.md` §5 "Session flows" items 1-3, through `createSession` / `transition`. The pure-model tests (fit, hysteresis, grid, snap) belong to the other test builder and are not touched.

Spec: `docs/spec-debate/v7/DECISION-v7.md` §4, risks 5, 7, 8, 9, 10. Every constant pinned in the tests (200 ms stability, 270° circle sweep, 0.10 eye-freeze progress) is provisional (P) in that decision and comes from `REPORT-completion-grid.md` §2.

## Files

| File | Change |
|---|---|
| `apps/web/e2e/unit/completionSession.test.ts` | new, 45 tests |
| `docs/build/v7/REPORT-completion-tests-session.md` | this report |

No implementation file and no other test file was edited.

## Verification (measured)

- `npx tsc -p tsconfig.json --noEmit` in `apps/web`: exit 0, run before the test run.
- `npm run test --workspace @vj/web -- e2e/unit/completionSession.test.ts` (run 1 of 2 allowed): exit 0, `1 passed (1)` files, `45 passed (45)` tests, 37.00 s. Run 2 was not needed.
- No implementation bug was found, so there is nothing to report under location / evidence / trigger / consequence.

Not done: no mutation check against the implementation (editing it is outside the role, and the run budget was 2). The tests passed on the first run, so their ability to fail has not been demonstrated. The assertions that name a precondition (for example "the tail retracted the displayed ghost") fail loudly if the setup stops producing the intended situation.

## Test design

Strokes are synthetic noisy circles: radius 100 px at canvas-local (500, 260), points every 4°, noise ±0.2 px from `fc.sample(fc.double(...), { seed: 20261201 })`. Time is explicit: every event carries `tMs`, stationary samples are dispatched at chosen times, so the 199 / 200 ms boundaries are exact. Properties use `fc.assert` with `seed: 20261201`, 12 runs each.

## Coverage of §5 items

### 1. Exact ghost -> commit, Undo -> raw -> remove -> Redo

| Test | Pins |
|---|---|
| ghost only after 200 ms stable | pending circle at the first sweep ≥ 270°; none at +100 and +199 ms; shown at +200 ms on stationary samples; fitted centre and radius within 1.5 px |
| 269° vs 272°, both directions | 269° never shows a ghost and is kept raw with no feedback; 272° shows one and commits `hình tròn` (see "Boundary note") |
| finish before the ghost is displayed | raw arc, no notice, no invalid message |
| `mouse`, `eye`, `dwell`, `voice` ("xong") finish | committed op equals `candidate.operation` (rest of the op toEqual), `rawStroke` is the pre-onset path, exactly one notice `Đã chỉnh thành hình tròn — Hủy để giữ nét tay` (tone `ok`), no invalid message |
| Undo by native `undo`, voice "hủy", left-eye `back` | step 1 restores the raw stroke, step 2 removes it, Redo restores the raw stroke, second Redo restores the corrected op |
| single Undo then single Redo | corrected op restored |
| voice "hủy" twice | first says `đã giữ nét tay`; the second never deletes a finished shape |
| properties (seed 20261201) | any start angle, either direction, sweep 275..320°: circle ghost, click commits it exactly. Sweep 200..262°: no ghost, no pending, raw kept |

### 2. Onset freeze and voice tail trim

| Test | Pins |
|---|---|
| voice tail "continues-circle" (8 more points after onset) | displayed ghost stays the same object (`toBe(G)`), commit equals the onset snapshot, `rawStroke.points` equals the pre-onset path (tail trimmed) |
| voice tail "leaves-circle" | ghost retracted before the late ASR result arrives; commit is still the onset snapshot |
| boundary contact after the onset | does not invalidate the onset snapshot |
| eye hold at progress 0.0999 vs 0.10 | 0.0999 registers no hold, 0.10 registers `{source:'eye', onsetMs, candidate: G}`; after drifting off the circle, both commit the onset snapshot |
| hold frozen | no pending candidate while a hold exists, even when the stroke continues around the circle |
| dwell vs eye | dwell takes precedence; releasing dwell falls back to eye; releasing eye clears `completionHold` |
| hold events ignored | no hold to release, or Suggestions off: state unchanged |
| click far from the circle | shown snapshot invalid: raw kept with the endpoint, one `info` feedback `Gợi ý lúc bắt đầu chốt không còn hợp lệ — đã giữ nét tay`, no correction |
| eye hold cleared by `clear-completion`, wink with the old onset | raw kept, no message |
| ghost dismissed by an edge contact, circle then closed | no ghost again for that stroke; legacy recognition commits `Circle` with only the correction notice, no invalid message |

### 3. Lifecycle exclusions

| Test | Pins |
|---|---|
| ErasePen | no `completion`, `candidateHistory` or hold is created; `completion-hold` ignored; eraser path committed untouched with no feedback |
| Held ("giữ"), Reanchor ("thả"), `lock-event reanchored` | ghost, pending and both holds cleared at each step; raw path kept; `evidenceStart` equals the point count |
| availability `locked` | cleared; samples while locked are not recorded; cleared again after returning to `live` |
| manual Pause, face Rest, Shapes panel | stroke is lifted raw even though a ghost was displayed; no correction notice; no completion state |
| Rest then resume | next stroke starts with empty completion and `candidateHistory = [{tMs, null}]` |
| Menu overlay open/close | cleared on open, still cleared on close |
| `stop` | phase `Armed`, no completion fields, nothing committed |
| `clear-completion` event, `layout-changed` | cleared |
| Shape Assist off, Suggestions off, Dot grid off mid-stroke | cleared at once; the first two never bring a ghost back; Dot grid off does |
| Suggestions off | closed circle is still corrected at pen-up (legacy path) |
| Shape Assist off | closed circle stays raw |

"Resume needs fresh evidence" is asserted the same way after Held/Reanchor, `locked`, Menu, `clear-completion` and Dot grid off: 400 ms of stationary samples give no pending and no ghost; one fresh recorded point gives a pending circle; no ghost at +199 ms, ghost at +200 ms.

## Boundary note

The 270° circle boundary is tested at 269° (no ghost) and 272° (ghost). Exactly 270.0° is not tested at session level because the sweep is measured from the fitted centre, so floating-point error and the ±0.2 px noise (≤ about 0.5° at r = 100 px) could land either side. Margins of 1° to 2° keep the test deterministic. The exact 270.0 / 300.0 boundary is the pure-model builder's.

## Findings to review (not failures)

1. **Redo after two Undos takes two presses.** Undo 1 restores the raw stroke, Undo 2 removes it, Redo 1 brings back the raw stroke, Redo 2 brings back the correction (`draw/model/history.ts`, `undoOne` / `redo`). DECISION-v7 risk 5 says only "Redo reapplies correction". The test pins the current stack behaviour, and also pins the one-Undo / one-Redo case. If the owner expects a single Redo to restore the correction, this is a spec question.
2. **Lifting the pen with a ghost displayed keeps raw.** `liftPen` (`core/session.ts`) sets `finishCandidate` to `null` when `completion.displayed` is set, so Pause, face Rest and the Shapes panel commit the raw stroke. With no ghost displayed the same lift runs the legacy `recognizeStroke`. The tests pin the ghost case. DECISION-v7 risk 10 says "preserve raw draft and existing lifecycle/finish behavior", so this reading is consistent with it, but the decision does not state it explicitly.
3. **`SafetyHold` cannot be produced by session events.** `pointer.kind === 'SafetyHold'` is set by the vision pipeline, not by `transition`. The test uses availability `locked`, which takes the same `unavailable` branch in `transition`. A direct `SafetyHold` pointer is not exercised.
4. **Not exercised:** the `finishPath` branch that finds a hold in `completionHolds` by onset when `completionHold` belongs to a different onset, and a `completionHold` whose candidate is `null` (captured before the ghost). Both are reachable only with two overlapping holds of different onsets.

## Browser / Playwright items (not written, listed for `apps/web/e2e/`)

1. Canvas dwell with ghost: `?dwell=1`, 270° arc, pause > 200 ms (`DWELL_GRACE_MS`) after the ghost appears. Check the badge `Giữ yên sẽ chốt hình` appears, the 1200 ms dwell commits the exact ghost, and moving > 20 px during drawing does not block ghosts in the grace period. The session half of the dwell path (hold source `dwell`, precedence, commit) is covered here.
2. Dot grid alignment: `#gb-ink` computed `borderWidth === 0px`, `backgroundPosition`, `backgroundSize`, dot alignment at DPR 1 and 2, after resize, and with `data-grid="off"`. PNG export contains committed ink only (no dots, no ghost, no target ring).
3. Settings persistence: toggle `Gợi ý hoàn thiện` and `Lưới chấm` in `Cài đặt ▾`, reload, check `localStorage` (`vj-completion-suggestions`, `vj-dot-grid`). Draw a 32 px stroke over the ghost and check the dashed blue ghost, the 1 px halo and the `Chốt để hoàn thiện: …` label remain visible.
4. App wiring not reachable from the reducer: tracking loss dispatching `clear-completion` when `p.position === null` (`app.ts:660-663`), `boundaryContact` computed from the pre-clamp position, and the 3 s `Đã chỉnh thành …` notice lifetime (`GUIDES.correctionNoticeMs`, `app.ts:1423, 1712`).

## Runtime cost

The file takes 37 s for 45 tests. Most tests take about 0.55 s because each draws about 70 samples and every recorded sample runs `fitPartialStroke`; the two property tests take 7.0 s and 5.3 s. This is slower than the other session files and counts against the gate's time budget. The file sets `vi.setConfig({ testTimeout: 60_000 })`.
