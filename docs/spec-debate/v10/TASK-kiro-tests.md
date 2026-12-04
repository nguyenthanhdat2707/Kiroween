# Task: tests for v10 (Kiro test builder; you own tests, NOT implementation)

Repo: /home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen (current worktree, do NOT commit). Implementation is in `apps/web/src` and must NOT be edited.
Specs: `docs/spec-debate/v10/PROPOSAL-edge-reach-teach-nav-speed.md`, `ADDENDUM-heard-in-teach.md`, `FIXES-from-codex-review.md`. Tests live in `apps/web/e2e/unit/` (vitest).

Known failing after v10:
- `wordsCard.test.ts` (2 tests): hint now says lock = close both eyes 1 s (was 1.5 s).
- `drawGain.test.ts` (2 tests) encode the OLD gain-1.0 bypass ('gain 1.0 Normal: entry and exit are bypassed...', 'switching to 1.0 mid-stroke shifts the neutral...').
  Edge-assist now runs in every preset including 1.0 and switching preset re-anchors at the current cursor with no jump: rewrite these two to the new behaviour.
- Possibly `teachPanel.test.ts` guide text.

Add focused tests (use the exported pure seams; do not boot the whole app):
1. `pipeline/gain.ts` edgeAssistGain / edgeAxisGain / smoothstep01 (EDGE_BAND_FRACTION 0.25, EDGE_GAIN 2.0): interior = preset gain; outward in band ramps monotonically
   to 2.0 and is continuous at the band start; inward uses the preset gain; result never moves the cursor outside the canvas; preset 0.35/0.5/1.0.
2. `model/voiceTeach.ts`: `takeSpread` / TEACH_MAX_TAKE_DISTANCE (three similar takes pass, clearly different fail), `assessTakeQuality` (unvoiced low-dB flat noise
   rejected with the reason text; voiced >= 4 frames accepted; strong peaked click accepted).
3. Voice segmenter `drainAfterTimeout`: a continuous sound longer than TEACH_MAX_MS yields no later accepted tail; speech after real end silence is accepted;
   no reset between takes (two takes do not merge).
4. `spoken.ts`: taught template up to TEACH_MAX_MS (200 frames) can match in normal mode; built-in limits unchanged.
5. Lock/Settings timing helpers if exported (`lockEyeParams`, LOCK_TOGGLE_MS 1000, SETTINGS_BLINK_MAX_MS 900): 960 ms both-eye closure is a Settings blink, not a lock;
   >= 1000 ms with both eyes closed locks. If there is no exported seam, skip it and say so.
6. Head nav constants HEAD_REPEAT_MS 1500, NAV_FIRST_STEP_MS 350 in the existing `modalNav.test.ts` style.
7. Teach panel: the Heard line is visible when `recording` is null.

Rules: edit only test files (`apps/web/e2e/**`, `*.test.ts`, `packages/*/test`). If a test reveals a real implementation bug, do not bend the test: write
`docs/spec-debate/v10/BUG-<topic>.md` and leave it failing. Run only touched files, at most 2 runs per file; then run `npx vitest run` ONCE in apps/web at the end.
Do not run Playwright. Report via worker_done: changed files, final full-suite totals, BUG files.
