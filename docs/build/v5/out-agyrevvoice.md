### Review of commit `1d5c7d7` (`apps/web/src`, `packages/vj-dsp/src`, `scripts`)

Checked against [v6-agy-voice.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/build/prompts/v6-agy-voice.md), [privacy.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/.kiro/steering/privacy.md), and [INTERACTION-FROZEN.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/INTERACTION-FROZEN.md).

#### Findings

1. **block** — [app.ts:465](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L465) (with [app.ts:977](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L977), [app.ts:987](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L987))
   - **Trigger:** User has a calibrated Sounds-mode profile (`session.state().profile !== null`) and opens "Dạy giọng" (`teachOpen = true`) to record commands.
   - **Consequence:** Line 987 sets `spoken.enabled = false`, while line 977 continues calling `pipeline.pushAudio(b)`. Because line 465 only suppresses Sounds-mode voice bursts when `spoken?.enabled` is true, teaching speech is classified by the Sounds-mode pipeline and dispatches live `PLACE` / `CLUTCH` / `CANCEL` commands behind the teaching panel.

2. **block** — [spoken.ts:255-264](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L255-L264) (with [spoken.ts:205-238](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L205-L238), [spoken.ts:274-293](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L274-L293))
   - **Trigger:** `o.engine.onResult` fires while `voiceSegmenter` is still open (`speaking = true`, e.g., trailing breath/chatter prevents a 320 ms silence gap before Vosk emits a result, or an engine emits `onResult` directly).
   - **Consequence:** `onResult` clears `lastPartialText = ''` (line 255), reads `segmenter?.snapshotOpen()` (line 264), and emits a command (`emitAt`, `emitDtw`, or `emitGated`), without setting `openSegHandled = true`. When `voiceSegmenter` closes 320 ms later, `onSegment` sees `openSegHandled === false` and empty `lastPartialText` (`!p?.ok === true
### Code Review — Commit `1d5c7d7`

Reviewed `1d5c7d7` (`apps/web/src`, `packages/vj-dsp/src`, `scripts`) against [v6-agy-voice.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/build/prompts/v6-agy-voice.md), [privacy.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/.kiro/steering/privacy.md), and [INTERACTION-FROZEN.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/INTERACTION-FROZEN.md).

---

### Defects (most severe first)

1. **`block`** — [apps/web/src/audio/spoken.ts:255-294](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L255-L294) & [apps/web/src/audio/spoken.ts:205-238](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L205-L238)
   - **Trigger:** With `templates.length > 0` or `speakerOnly` enabled, `onResult` fires while `voiceSegmenter` is still open (e.g., user keeps talking/breathing after a word, or `onResult` arrives before the `320 ms` segment end silence). `onResult` clears `lastPartialText = ''` (`:255`), reads `segmenter?.snapshotOpen()` (`:264`), and emits via `emitDtw` (`:275,:285,:290`), `emitGated` (`:267`), or `emitAt` (`:293`) without setting `openSegHandled = true`.
   - **Consequence:** When `voiceSegmenter` closes afterwards and runs `onSegment`, `openSegHandled` is still `false` and `lastPartialText` is `''` (`!p?.ok` is `true` at `:228`), so `onSegment` matches the same audio again and emits `emitDtw` (or `emitGated`) a **second time** (e.g., double `undo`/`place`, or ASR action followed by DTW action). Similarly, if brief noise after a DTW-handled segment opens a second segment before Vosk endpoints, `latestSeg` is overwritten (`:212`) and `onResult` can re-fire if `text !== firedText`.

2. **`block`** — [apps/web/src/audio/spoken.ts:202,224-238,274-288](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L202-L288) & [packages/vj-dsp/src/voiceProfile.ts:90,131-146](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-dsp/src/voiceProfile.ts#L90-L146)
   - **Trigger:**
     1. Any short chatter (`<= 140` frames / `1.4 s`) that Vosk decodes as `[unk]` or non-command text (`!asrParse.ok`), or before a partial arrives (`lastPartialText === ''`), whose CMN MFCC DTW distance is within `rejectThreshold` (`>= 2.0`). With only 1 command taught, `secondBestDistance` is `Infinity` (`voiceProfile.ts:131`), so ambiguity rejection (`:138`) never fires and `confidentOverride` (`:144`) is `true` for anything below `0.8 * rejectThreshold`.
     2. Because `voiceSegmenter` `endSilenceMs` (`320 ms`, `spoken.ts:202`) is shorter than `FULL_QUIET_MS` (`350 ms`, `spoken.ts:82`) and Vosk's ~1 s endpoint, `onSegment` fires before multi-word ASR commands complete and has no `r.words.length <= 2` guard (unlike `onResult:289`).
   - **Consequence:** Conversational chatter triggers core commands (`place`, `undo`, `redo`, `hold`, `cancel`, `rest`), bypassing `voiceIntent.ts`'s anti-chatter parser; short multi-word commands (e.g., `"màu đỏ"`, `"circle radius two"`) can also be overridden by DTW at `320 ms` before ASR finishes.

3. **`block`** — [apps/web/src/app.ts:462-467](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L462-L467) & [apps/web/src/app.ts:977-991](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L977-L991)
   - **Trigger:** A user with a Sounds-mode calibration profile (`session.state().profile !== null`) opens "Dạy giọng" (`teachOpen = true`) and records takes.
   - **Consequence:** `wantOn = !teachOpen && ...` (`:987`) sets `spoken.enabled = false`, which disables the suppression guard `if (spoken?.enabled && d.event.source === 'voice') return;` (`:465`), while `pipeline.pushAudio(b)` (`:977`) keeps running. Teaching speech is classified by the Sounds-mode pipeline and dispatched as live `PLACE` / `CLUTCH` / `CANCEL` commands behind the teaching modal.

4. **`concern`** — [apps/web/src/audio/spoken.ts:188-194,343-368](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L188-L194), [apps/web/src/audio/voiceSegmenter.ts:42](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/voiceSegmenter.ts#L42), & [packages/vj-dsp/src/framer.ts:43](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-dsp/src/framer.ts#L43)
   - **Trigger:** With "Chỉ nghe giọng tôi" enabled, another speaker utters a command that produces `seg === null` or `seg.voicedMfccs.length < 2` — e.g., short/breathy/quiet speech (ASR gets up to `8x` gain at `spoken.ts:328` while `voiceSegmenter` gets raw PCM), `fast` path firing at `150 ms` quiet via `snapshotOpen()`, or `extractVoicedMfccs` comparing `f.voicing >= YIN_HOLD` (`0.72`) against `RawFrame.voicing` (`voicing.open`, which `voicing.ts:48` zeros out below `YIN_OPEN = 0.82`) instead of `f.voicingHold`.
   - **Consequence:** `checkSpeaker` (`spoken.ts:190`) fails open (`return true`) without reporting a score, and in the fast path (`:366-368`) executes the command and sets `openSegHandled = true`, skipping the speaker check in `onSegment` even after the rest of the utterance arrives.

5. **`concern`** — [apps/web/src/app.ts:260-292,979-981](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L260-L292) & [apps/web/src/audio/voiceSegmenter.ts:7-8,110-126,151-152](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/voiceSegmenter.ts#L110-L152)
   - **Trigger:** Starting teaching (`startTeachCommand`) calls `teachSegmenter.reset()` (`floorDb = -60`) and blocks `push()` for `200 ms` (`teachCooldownUntil`). In any room with ambient noise above `-52 dBFS` (the repo's noisy-room threshold in [constants.ts:39](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-dsp/src/constants.ts#L39) is `-50 dBFS`), `db > floorDb + 8` triggers on the first two frames once pushing starts.
   - **Consequence:** `teachSegmenter` enters `speaking = true`, freezes `segmentFloorDb` near `-59 dBFS`, stays open on background noise until `maxDurationMs = 1600 ms`, and saves 3 x 1.6 s takes of pure room noise as a taught command template and speaker profile.

6. **`concern`** — [packages/vj-dsp/src/voiceProfile.ts:177-218](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-dsp/src/voiceProfile.ts#L177-L218) & [apps/web/src/ui/teachPanel.ts:185](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/teachPanel.ts#L185)
   - **Trigger:** The UI allows enabling `"Chỉ nghe giọng tôi"` after teaching just 1 command (3 takes of a single word). `buildSpeakerProfile` builds one diagonal Gaussian (`mean`, `variance`) from only those frames.
   - **Consequence:** The profile captures only one vowel's MFCCs with tight variance (`threshold` near `1.5`), causing commands with other vowels (e.g., `"màu đỏ"`, `"hình vuông"`, `"tạm nghỉ"`) to exceed the threshold and be blocked as `"Bỏ qua: giọng khác"`.

7. **`concern`** — [apps/web/src/audio/spoken.ts:282,365-366](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L282-L366)
   - **Trigger:** With no taught templates and `speakerOnly` off (`segmenter === null`), `fast` fires on a 1-word partial (e.g., `"click"` / `"chốt"`) after `150 ms` quiet (`firedText = fast.text`), and Vosk's final `onResult` returns a longer phrase (e.g., `"click please"` / `"chốt nhé"`).
   - **Consequence:** `segState` is `null` and `text === already` (`:282`) is `false`, so `onResult` emits the command a second time.

8. **`concern`** — [apps/web/src/app.ts:884-965](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L884-L965) & [apps/web/src/app.ts:1024-1037](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L1024-L1037)
   - **Trigger:** User clicks `Stop` (`stopMedia`) while `ensureSpoken()` is awaiting `createVoskEngine` (or mid-teaching). `stopMedia` does not advance `spokenLoadSeq` or call `cancelTeachRecording()`.
   - **Consequence:** When the model load finishes after `Stop`, `ensureSpoken` still instantiates `spoken`, writes `WORDS_KEY = '1'`, and shows the `"voice commands on"` notice while `micLive` is `false` (and `teachCmd` remains stuck active if teaching was open).

9. **`nit`** — [apps/web/src/app.ts:956-961](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L956-L961)
   - **Trigger:** Switching to English fails in `createVoskEngine` (e.g., `vosk-model-small-en-us-0.15.tgz` missing locally).
   - **Consequence:** The `catch` block deletes `WORDS_KEY` (`vj-words-mode`), dropping a working Vietnamese Words-mode user back to calibration on reload.

10. **`nit`** — [apps/web/src/app.ts:351-356](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L351-L356) & [apps/web/src/storage/voiceTeachStore.ts:118](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/storage/voiceTeachStore.ts#L118)
    - **Trigger:** `setSpeakerMargin(NaN)` is invoked.
    - **Consequence:** `Math.max(0.6, Math.min(1.8, NaN))` yields `NaN`, serializing `speakerMargin` to `null` in `localStorage` until the next `load()` resets it to `1`.

11. **`nit`** — [apps/web/src/app.ts:148-150,925,930](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L148-L150) & [apps/web/src/ui/wordsCard.ts:85-90](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/wordsCard.ts#L85-L90)
    - **Trigger:** Using English mode (`voiceLang === 'en'`).
    - **Consequence:** Lock/Unlock control hints (`'nhắm 2 mắt'`), `wordsCard` setup steps (`STEPS`), and `session.ts` `voice-feedback` strings remain Vietnamese.

---

### Checks with no defects found
- **Privacy:** No audio, MFCCs, or voice models leave the browser (`asrVosk.ts` loads only same-origin `/vendor/vosk/*.tgz`); `ghostbrush.voiceTeach` stores only rounded numeric MFCC arrays and scalars with a delete action ([voiceTeachStore.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/storage/voiceTeachStore.ts)).
- **Stored data validation:** [voiceTeachStore.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/storage/voiceTeachStore.ts#L38-L90) validates version, core command IDs, finite 12-dim MFCC sequences, positive variances/thresholds, and clears corrupt entries.
- **CSP / Vendor build checks:** `sha256sum --check` on [SHA256SUMS](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/public/vendor/SHA256SUMS) passed for all 8 vendor files; `CSSStyleSheet` usage and `patch-vosk.py` align with the CSP in [vite.config.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/vite.config.ts#L41) and [vercel.json](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/vercel.json#L11).
- **English parser intent mapping:** Longest-phrase tokenization in [voiceIntent.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L251-L292) resolves overlaps (`color orange` vs `orange`, `thin/straight/curved line` vs `line`, `erase shape` vs `shapes`) and maps English shapes, stamps, colours, numbers, units, and control commands to the same `VoiceIntent` variants as Vietnamese.
- **Language switch sequence guard:** `spokenLoadSeq` in [app.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L326,L887-L900,L957-L963) disposes superseded engines and prevents older failed/completed loads from clobbering `spokenLoading` or `WORDS_KEY`.

---

### Verdict
**CHANGES REQUESTED** — Do not ship as-is; fix the 3 `block` defects first (DTW/ASR double-firing between `onResult` and `onSegment`, DTW firing on `[unk]`/chatter and overriding multi-word ASR at `320 ms`, and `pipeline` firing Sounds-mode commands during "Dạy giọng"), along with the fail-open speaker gate and noisy-room teaching capture `concern`s.
