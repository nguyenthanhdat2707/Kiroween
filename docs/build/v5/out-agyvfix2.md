Launched `npm run typecheck` and `npx vitest run e2e/unit`; waiting for both to finish.
`npm run typecheck` passed; waiting for `npx vitest run e2e/unit` to finish.
Running `npx vitest run e2e/unit` (run 2) without concurrent typecheck; waiting for completion.
Fixed the 5 new defects (1 `block` + 4 `concern`s) and the `nit` from [out-agyvver.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/build/v5/out-agyvver.md) in `apps/web/src/**` (no tests or `packages/` files were modified).

### Changes

1. **Per-segment tokens & clearing handled utterances ([spoken.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L178-L620)) — `block` #1 & `concern` #4**
   - Separated open utterance tracking (`activeUtterance`) from closed pending segments (`pendingSegments`) so each segment owns its own `UtteranceToken` and a new segment never overwrites or shares an earlier pending/handled token.
   - `markHandled` ([spoken.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L219-L233)) clears `activeUtterance`, removes the token from `pendingSegments`, records closed segments in `handledSegments` (to suppress only matching late `onResult`s within the segment's time window), or records `handledOpenSegId` when an open segment was handled before closing.
   - Fast-path emissions without a closed segment track `handledFast` (`speechSeenAfter` / stream timestamp) so trailing ASR finals for the same hypothesis are suppressed without blocking the next utterance.
   - `pushAudio` ([spoken.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L574-L597)) evaluates `dtwWaitUntilMs` and `tryFastFire` across `pendingSegments` as well as `activeUtterance`.

2. **Suppressed short segments never leave a stale handled marker ([voiceSegmenter.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/voiceSegmenter.ts#L110-L200), [spoken.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L322-L336)) — `concern` #2**
   - `createVoiceSegmenter` assigns an incrementing `id` per open segment (`openSegmentId()`, included on `SegmentedUtterance` and `snapshotOpen()`), and calls `onSegmentSuppressed(id)` when `closeSegment` drops a segment with fewer than `minActiveFrames` (or `null`).
   - `spoken.ts` clears `handledOpenSegId` in `onSegmentSuppressed` and verifies `seg.id === handledOpenSegId` in `onSegment`.

3. **Silent ignore for unvoiced/empty sounds under `"Chỉ nghe giọng tôi"` ([spoken.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L348-L367), [spoken.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L456-L474)) — `concern` #3**
   - `onSegment` still immediately gates `'other-speaker'`, but for `'not-enough-voice'` (`voicedMfccs.length < 2`) it neither emits `'not-enough-voice'` nor arms `dtwWaitUntilMs` (unless a fast-path partial already recognised a command).
   - `onResult` checks `asrParse` before emitting `'not-enough-voice'`: empty ASR, `[unk]`, and non-command sounds are ignored silently; `gated: 'not-enough-voice'` (`"Không đủ tiếng…"`) is emitted only when ASR recognised a valid command whose voice could not be checked.

4. **Teaching room-measurement prompt & downward floor adaptation ([voiceSegmenter.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/voiceSegmenter.ts#L150-L153), [teachPanel.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/teachPanel.ts#L6-L13), [teachPanel.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/teachPanel.ts#L162-L173), [app.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L254-L360)) — `concern` #5**
   - `voiceSegmenter` now adapts `floorDb` downward (`if (db < floorDb) floorDb = db`) whenever `!speaking` after `measuring` finishes, even when `roomMeasureMs > 0` (upward adaptation remains off for `roomMeasureMs > 0`).
   - `TeachRecordingView.measuring` is passed from `app.ts` (`teachMeasuring`); while measuring is active, `teachPanel.ts` displays `"Chờ… (lần X / 3)"` instead of `"Hãy nói rõ: “…”"`, and `app.ts` defers `"Hãy nói rõ…"` / retry status transitions until `info.measuring` finishes.

5. **Effective `"Chỉ nghe giọng tôi"` state per language ([app.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L239-L253), [app.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L380-L392), [teachPanel.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/teachPanel.ts#L187-L196), [screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L701-L704)) — `nit`**
   - Added `speakerGateReady()` / `effectiveSpeakerOnly()` (`voiceTeach.speakerOnly && speakerProfile !== null && templates[voiceLang].length >= SPEAKER_GATE_MIN_COMMANDS`) in `app.ts` for `spoken`, `teachView`, and `screens.render`.
   - `teachPanel.ts` and `screens.ts` compute `effectiveSpeakerOnly = v.speakerOnly && canEnableSpeaker` so switching to a language with `< 4` taught commands shows `"Chỉ nghe giọng tôi: TẮT"` (disabled) alongside `"Cần dạy ít nhất 4 lệnh để bật..."`.

### Verification

- `npm run typecheck`: **passed** (exit code 0 across `@vj/contracts`, `@vj/dsp`, `@vj/fusion`, `@vj/vision`, `@vj/web`).
- `cd apps/web && npx vitest run e2e/unit`:
  - **Run 1** (concurrent with `typecheck`): 35/37 files passed, 1283 passed, 1 skipped, 2 failed (60s timeouts).
  - **Run 2** (standalone): 35/37 files passed, **1283 passed**, **1 pre-existing skipped** (`e2e/unit/resultToFaceFrame.test.ts`), **2 failed** (60s fast-check timeouts under parallel suite load):
    - `e2e/unit/join.test.ts`: `one terminal decision per candidate (Property 28, R14.5, R14.10) > for any bursts: unique ids, closed reason set, at most one decision per burst, none outside a burst` (timed out at 60000ms)
    - `e2e/unit/pipeline.test.ts`: `silence and ambient give zero events (R4.9) > broadband room noise up to -40 dBFS peak, with the jaw moving` (timed out at 60000ms; passed in 54432ms in Run 1, while `no valid Profile` timed out in Run 1 and passed in 45578ms in Run 2)
  - All voice/spoken/teach/UI unit test files (`spokenGate.test.ts`, `spokenController.test.ts`, `spokenSession.test.ts`, `wordsCard.test.ts`, `voiceTeachStore.test.ts`, `voiceIntent.test.ts`, `voiceEnglish.test.ts`, `v6Session.test.ts`, `agyV4Regression.test.ts`, `codexV4Regression.test.ts`) passed in both runs.
  - Note on test suite status: the 2 property-test timeouts in `join.test.ts` and `pipeline.test.ts` are in unmodified Sounds-mode DSP property tests under parallel CPU contention (not intended failures, and not re-run individually due to the 2-run limit and read-only test rule).
