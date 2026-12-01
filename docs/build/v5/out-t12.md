Both tests fail as the task describes. Updating them to assert the fail-closed behaviour and the speakerOnly-off control.
Both failing tests in `apps/web/e2e/unit/spokenGate.test.ts` now assert the fail-closed gate. Rerun: 30/30 passed (2 runs used, 1 failing before the edit, 1 passing after).

- **"an unvoiced sound … is not gated"** is now "fail-closed gated". With `speakerOnly` on, the shh clip emits one command with `gated === 'not-enough-voice'`, no executable intent, and no speaker score.
- **New control** in the same area: the same clip with `speakerOnly` off goes through as `place`.
- **Property "fewer than 2 voiced frames"** now asserts that each such seed is gated `not-enough-voice` and never executed. It also checks the speakerOnly-off control per seed and asserts at least one seed was exercised, so the property cannot pass vacuously.

I changed only this test file. The source file `apps/web/src/audio/spoken.ts` is unchanged. I did not run `scripts/gate.sh` or edit `tasks.md`.

The updated tests cite `docs/build/v5/out-agyvoice.md` and `out-agyrevvoice.md`, which the existing header already referenced. I did not open either document to confirm them.
