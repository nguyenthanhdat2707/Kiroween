# Voiced-run boundaries and rain-test fixtures

Task 14.3 says “40 held hops + 6 rain hops without YIN: rejected once at hop 41.” The approved rain design in `cd/findings.md` says to reject at hop 41 only when that hop still holds. Forty held hops are a valid 400 ms run, and six unvoiced hops confirm its end.

Use two fixtures. Forty holds followed by six unvoiced rain hops should settle once at the sixth rain hop. Forty-one holds followed by rain should reject once at the forty-first hold and remain quarantined through the sixth rain hop.

In the synthetic calibration replay at approximately −43 dBFS, YIN sometimes reaches the hold threshold one hop before it reaches the open threshold. The literal pseudocode counts that weak attack against the same utterance's pre-silence, causing otherwise valid vowels to fail teaching. Snapshot pre-silence before one contiguous hold-only attack hop while keeping the command onset and its recorded features at the first strong hop. A longer hold-only lead or an intervening non-held hop continues to interrupt pre-silence.

The Day-1 command and rejection tests still use caller-provided gate flags and expect one-hop runs to produce a result. The constants tests still require the removed absolute `SFM_VETO`. Update those expectations in the test-builder scope and remove the obsolete constant from the spec manifest under the spec owner's scope.

The first paired `segment.test.ts` run passed 28 of 32 tests, including both 40/41-hop boundary fixtures. The test builder revised the four fixtures below, and the next run passed all 32:

- Line 211 places earlier voiced hops one quiet hop before the new onset. Expect `pre-silence`, or put 300 ms of silence before the two-hop onset to test acceptance.
- Line 252 starts the second run one hop after the first acceptance. Expect `locked-out` under `REJECTION_ORDER`, or disable lockout in that fixture to isolate pre-silence.
- Line 307 spans 20 hops and holds 5. Expect `unvoiced` because the duration is 200 ms and the voiced fraction is 25%.
- Line 354 gives the winning class 14 of 20 votes. With the supplied posteriors its mean is 0.6725, below 0.75, and the six different-class MFCCs also exceed the d² limit. To test the label flip in isolation, use held class-2 frames whose posterior mean and d² both pass.

The first compact rain teaching fixture also cuts off the last vowel's end confirmation. At seed 1, the final held frame starts at 10,930 ms and the 11-second PCM ends after the frame starting at 10,970 ms, so only four of the required six non-held frames arrive. Extend the generated rain tail by at least 100 ms and retain the six-hop closure rule.

The browser pipeline and calibration controller have separate owners. They need to consume the segmenter's floor, confirmed onset and veto evidence, seed teaching with eligible silence hops, and surface the shared diagnostic and teaching reasons. Adding explicit clipping evidence would also require a framer contract change.

## Addendum (continuation worker, 30/11)

Pre-silence now uses the stricter of the segmenter's own voice-silence clock and the caller's `silenceBeforeMs`, as the paired `segment.test.ts` and `command.test.ts` document the caller value as part of the interface. This fixed the three `pre-silence` cases in `command.test.ts`; `segment`, `noiseFloor`, `sfm` and `teach` tests all pass.

Still failing and out of implementer scope (stale Day-1 expectations, per the paragraph above): `command.test.ts` one-hop `too-short`, sparse `unvoiced`, 10/12 CANCEL (DECISION-dsp-day1 #6), flat-spectrum with a 40-hop background (below `SFM_BASE_MIN_SAMPLES`, so the spec says `sfm-skipped`); `rejection.test.ts` unvoiced/flat-spectrum reachability and the two precedence properties built on one-hop and sparse bursts; `constants.test.ts` `SFM_VETO` expectations. Unrelated to 12.x: `parity.test.ts` (missing fixture), `constants.test.ts` `YIN_CMND_SUM_EPSILON`/`enroll` group not in the manifest, `enrollment.test.ts` and `templateMatcher.test.ts`. The apps/web pipeline still feeds the Day-1 gate's silence; until it is rewired, rain that opens that gate can shorten `silenceBeforeMs` and cause `pre-silence` rejections.
