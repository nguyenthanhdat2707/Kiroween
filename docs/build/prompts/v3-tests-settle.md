# Test task v3-T3: adaptive settle property tests (R23, amended R13.12)

Context: `docs/spec-debate/proposal-v3.md` R23 and A3; synthetic reference `docs/spec-debate/sim/head-sim.mjs`.
Implementation (do NOT edit): `packages/vj-vision/src/head.ts` (`stepSettle`, `DEFAULT_SETTLE_PARAMS`,
`stepHeadPointer` with `params.settle`), constants `CONSTANTS.head.SETTLE_*` in `packages/vj-dsp/src/constants.ts`.
Reuse helpers from `packages/vj-vision/test/head.test.ts` (sample builders, bounds, params).

Owns (write only): `packages/vj-vision/test/settle.test.ts`

Properties (fast-check, `{ seed: 42, numRuns: 200 }` unless slow):
1. Disabled: with `settle` absent, `stepHeadPointer` output equals the Day-1 behaviour for any history (compare
   against params without settle — same aim sequence).
2. Stillness: a constant pose plus Gaussian-like bounded jitter (|noise| ≤ 0.15°, deterministic PRNG) at 30 fps
   for 3 s: after the first 500 ms, the displayed aim never moves more than 1 px in total path length.
3. Deliberate large move: a ramp of 10° over 400 ms after 1 s of stillness: the aim reaches within leash + 2 px of
   the projected target within 700 ms of the ramp end (no swallowing of real moves).
4. Hysteresis: once Settled, a pose drift strictly inside max(radiusMin, sigmaK·σ) never un-settles while speed stays
   below speedOut; a drift beyond it un-settles on that sample.
5. No teleport: per-frame displacement of the aim on leaving Settled is at most the per-frame target displacement
   plus the remaining gap divided by the glide steps (assert ≤ 30% of the gap at the exit frame, for 1280 px stage).
6. Purity/determinism: same history → same outputs (R13.4); aim always inside the stage.
7. Amended leash (R13.12): while `settled` is false the distance between aim and the (glided) target ≤ leashPx after
   each update, except during the glide window.
8. Constants: every `SETTLE_*` constant exists in CONSTANTS.head with tier 'T3'.

Run only `npx vitest run packages/vj-vision/test/settle.test.ts`, at most 2 times. If a property fails, shrink the
counterexample, keep the test, mark `// IMPLEMENTATION?` and report the counterexample. Final message: properties,
pass/fail, counterexamples.
