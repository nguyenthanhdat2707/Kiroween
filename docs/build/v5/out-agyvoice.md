Running `npx vitest run e2e/unit` in `apps/web`; waiting for the test run to finish.
Implemented English spoken commands, Voice Teaching (**Dạy giọng**), and Only-My-Voice speaker gating (**Chỉ nghe giọng tôi**).

### Files Modified / Created
- **Vendor & Fetch:**
  - [fetch-vosk.sh](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/scripts/fetch-vosk.sh) — self-hosts `vosk-model-small-en-us-0.15` (`SIZE=41205931`) alongside `vosk-model-small-vn-0.4` using the same deterministic `.tgz` packing.
  - [SHA256SUMS](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/public/vendor/SHA256SUMS) — added checksum for `vosk/vosk-model-small-en-us-0.15.tgz`.
- **Pure DSP (`@vj/dsp`):**
  - [voiceProfile.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-dsp/src/voiceProfile.ts) & [index.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/packages/vj-dsp/src/index.ts) — `buildTaughtWordTemplate`, `matchTaughtWords`, `buildSpeakerProfile`, and `scoreSpeaker` using `normalizeCepstralMean`, `dtwDistance`, `percentileNearestRank`, and diagonal Mahalanobis distance over MFCC `c1..c12`.
- **Model & Grammar:**
  - [voiceIntent.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts) — added `VoiceLanguage` (`'vi' | 'en'`), `VOICE_VOCABULARY_EN`, `VOICE_GRAMMAR_EN`, `voiceGrammarFor`, `voiceVocabularyFor`, English shape/stamp/curve/colour/width/tool/eraser/action/unit/number-word (`zero`–`twenty`, tens, `hundred`, `point`, `and a half`) tables, and `parseVoiceCommand(text, lang)` emitting the same `VoiceIntent` objects.
  - [voiceTeach.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceTeach.ts) & [index.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/index.ts) — `CORE_VOICE_COMMANDS` (9 core commands), `StoredTaughtTemplate`, `VoiceTeachData`, and `gated` / `matchedBy` fields on `SpokenCommand`.
- **Audio & Storage:**
  - [asrVosk.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/asrVosk.ts) — added `VOSK_MODEL_URL_EN`, `voskModelUrl(lang)`, and optional `modelUrl` parameter to `createVoskEngine`.
  - [voiceSegmenter.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/voiceSegmenter.ts) — adaptive-floor speech segmenter over `createStreamingFramer`, extracting active-speech MFCCs for DTW and voiced-frame MFCCs (`voicing >= YIN_HOLD`, energy above floor, `flatness < 0.55`) for speaker checks.
  - [spoken.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts) — language-aware parsing, `setVoiceConfig`, speaker gating across fast-path/segment/final results, DTW recovery on empty/wrong ASR, and confidence-margin override when ASR and DTW disagree on a taught word.
  - [voiceTeachStore.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/storage/voiceTeachStore.ts) — localStorage store (`ghostbrush.voiceTeach`) persisting only rounded numeric MFCC templates, speaker profile, `speakerOnly` flag, and `speakerMargin`, with strict schema validation and `delete()`.
- **UI, Shell & Docs:**
  - [wordsCard.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/wordsCard.ts) — language-aware `describeIntent`, `outcomeOf` (shows `"Bỏ qua: giọng khác"` when gated), and language-specific examples.
  - [teachPanel.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/teachPanel.ts) — guided 3-take recording panel for the 9 core commands, per-command **Dạy** / **Dạy lại**, **Chỉ nghe giọng tôi** toggle + threshold slider + score readout, and **Xoá tất cả mẫu giọng** button.
  - [screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts) & [app.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts) — status band controls (**Tiếng Việt / English**, **Dạy giọng**, **Chỉ nghe giọng tôi**), language switching with race-safe Vosk reload (`spokenLoadSeq`), teaching audio routing (pausing live command execution while recording), and local prefs (`vj-voice-lang`).
  - [HUONG-DAN.md](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/HUONG-DAN.md) — added sections for language switching, **Dạy giọng**, **Chỉ nghe giọng tôi**, and updated setup/privacy notes.

### Design Notes & Limits
- **English vs Orange stamp:** To prevent collision with the `orange` stamp (`quả cam`), English colour commands require `"color <name>"` (or `"colour <name>"`), matching the Vietnamese `"màu <tên>"` anti-chatter rule.
- **Voice Teaching (3 takes):** Uses `buildTaughtWordTemplate` rather than `createEnrollment` because `createEnrollment` enforces `ENROLL_TAKES = 5` and `CONSIST_ABS = 0.8` (too tight for real speech c1..c12 DTW spread). Reject thresholds are derived per command from the 3 takes (`max(2.0, p95 * 1.5)`), and ASR disagreements are overridden only when DTW meets `distance <= 0.8 * rejectThreshold` and `secondBestDistance >= 1.3 * distance` (and `words.length <= 2`).
- **Only My Voice (`Chỉ nghe giọng tôi`):** Default `false` until at least one command is taught. Builds a diagonal-Gaussian profile (mean/variance of uncentered MFCC `c1..c12` over voiced frames) with `threshold = max(1.5, p95 * 1.5)` from the teaching takes' own spread, scaled by user-adjustable `speakerMargin` (`0.6`–`1.8`). Honest limitation: this is a lightweight spectral-timbre check to reduce bystander chatter, **not** a security biometric; utterances with `< 2` voiced frames (e.g., pure whispers) are not gated by speaker distance.
- **Privacy:** No raw audio or text leaves the browser; only numeric MFCC templates/profiles and UI flags are saved in `localStorage`.

### Verification Results
- `npm run typecheck` (all workspaces `@vj/contracts`, `@vj/dsp`, `@vj/fusion`, `@vj/vision`, `@vj/web` including `tsconfig.pure.json`): **pass** (0 errors).
- `node tools/harness/check-imports.mjs`: **pass** (`90 files checked, 0 violation(s)`).
- `npm run build` (`vite build` + vendor `SHA256SUMS` + egress/credits checks): **pass** (`8 files match SHA256SUMS`, `no vendor egress targets`).
- `cd apps/web && npx vitest run e2e/unit` (1 run): **33 passed, 1 failed (`e2e/unit/controlFaces.test.ts`), 1083 passed, 1 skipped (1087)**.
  - Failing tests (3 pre-existing failures in [controlFaces.test.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/e2e/unit/controlFaces.test.ts), not caused by our changes):
    1. `Lock face > shows "Mở khoá" (pressed) while Held and a lock label otherwise` (expected `'Mở khoá'`, received `'Thả trỏ'`, which matches `INTERACTION-FROZEN.md` / existing `app.ts`).
    2. `Lock face > shows "Mở khoá" in Held for both Words and sound hints` (expected `'Mở khoá'`, received `'Thả trỏ'`).
    3. `Lock face hint in Words mode > is "nhắm 1 giây" in Words mode, locked or not; the sound hint "ee" otherwise` (expected `'nhắm 1 giây'`, received `'nhắm 2 mắt'`).
  - All voice, DSP import, spoken controller, spoken session, words card, and store unit tests passed. (Note: no Playwright browser E2E or live-mic tests were executed in this run.)
