### Findings

#### `block`

1. **Flat word-loop grammar + collapsed confidence gate + unverified Vietnamese ASR accuracy**
   - **Location**: [asrVosk.ts:50](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/asrVosk.ts#L50), [voiceIntent.ts:97-101](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L97-L101), [spoken.ts:60-63](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L60-L63), [INTERACTION-V3-DEBATE.md:100-101](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/spec-debate/INTERACTION-V3-DEBATE.md#L100-L101)
   - **Evidence**: `"const grammar = JSON.stringify([...vocabulary, '[unk]']);"` (`asrVosk.ts:50`); `"Exact command accuracy | grammar 3/30"` and `"Word confidence separates chatter? | **No**: chatter words reach 0.98 under grammar"` (`INTERACTION-V3-DEBATE.md:100-101`).
   - **Trigger**: Any real Vietnamese command or background chatter in Words mode — including Southern dialect mergers (`tròn`/`chọn`, `s`/`x`, `hủy`/`rưỡi`/`chữ`/`giữ`) and lexicon-OOV tokens (`cm`, `mm`, `px`, `centimet`, `huỷ` vs `hủy`; note [conf.py:5](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/docs/spec-debate/sim/conf.py#L5) stripped `px/cm/mm/pixel/...`).
   - **Consequence**: Splitting phrases into ~90 isolated tokens (`VOICE_VOCABULARY`) builds an unweighted Kaldi unigram loop where every word transitions to every other word; pruning the lattice inflates posterior confidences toward `0.98` even on OOV chatter, defeating `minWordConf = 0.5` (`gateWords`), while real human accuracy remains `unknown`. (`confirmed-from-code`, `literature`)

2. **Latch timestamp desyncs across `stopMedia`/restart, drifts from `audioClock`, and falls back to 5 s stale positions**
   - **Location**: [spoken.ts:56,79,88-89](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/spoken.ts#L56), [app.ts:262-266,294-307](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L262-L266)
   - **Evidence**: `"if (streamStartMs === null) streamStartMs = b.receivedMs - (b.pcm.length / o.sampleRate) * 1000;"` (`spoken.ts:88`); `"return history.find((s) => s.position !== null)?.position ?? null;"` (`spoken.ts:56`); `stopMedia` (`app.ts:294-307`) never resets `spoken`.
   - **Trigger**: (a) User clicks Stop then Start (`spoken.enabled` stays `true`, so `app.ts:264` skips `setEnabled`), (b) hardware sample-clock drift or dropped/backlogged audio blocks (`spoken.ts` bypasses `audioClock`), or (c) main-thread stall delays block #1's `b.receivedMs`.
   - **Consequence**: `streamStartMs` permanently retains first-block IPC/main-thread jitter or the pre-stop session origin; `onsetMs - 100` shifts (by tens of ms on drift/jitter or by minutes after Stop→Start), misses the 5 s history, and `positionAt` silently returns the oldest 5-second-old cursor position instead of `null`. (`confirmed-from-code`, `inference`)

3. **Unusable `"chốt"` (PLACE) endpointing latency with no endpointer API in `vosk-browser` 0.0.8**
   - **Location**: [asrVosk.ts:7-19,57-65](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/audio/asrVosk.ts#L7-L19), [app.ts:137](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L137)
   - **Evidence**: `"if (spoken?.enabled && d.event.source === 'voice') return;"` (`app.ts:137`); `VoskRecognizer` binds only `on('result' | 'partialresult')` (`asrVosk.ts:8`) and passes no endpointer config.
   - **Trigger**: User says `"chốt"` (PLACE) or `"hủy"` (CANCEL) during live aiming/Preview while Words mode suppresses burst commands.
   - **Consequence**: `vosk-browser` 0.0.8 exposes no Kaldi `SetEndpointerDelays` API and [app.ts:238-242](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L238-L242) ignores `partialresult`, so commands wait for Vosk's internal trailing-silence timeout (~0.8–1.5 s vs `spike.py:25` forcing `FinalResult()` after 300 ms silence), making `"chốt"` lag behind head aiming. (`confirmed-from-code`, `literature`)

4. **Vietnamese number parser misparses `"trăm rưỡi"`, `"trăm <digit>"`, and `"phẩy mười lăm"`**
   - **Location**: [voiceIntent.ts:159-191](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L159-L191)
   - **Evidence**: `"if (word(tokens, i) === 'rưỡi') { value += 0.5; i += 1; }"` (`voiceIntent.ts:190`); `"if (d(i) !== undefined && d(i) !== 0) { value += d(i)!; i += 1; any = true; }"` (`voiceIntent.ts:171`).
   - **Trigger**: `"hình vuông một trăm rưỡi điểm ảnh"` (150), `"hình vuông một trăm hai"` (colloquial 120), `"hình vuông một phẩy mười lăm"` (1.15), or `"hình vuông hai mươi không"`.
   - **Consequence**: `"một trăm rưỡi"` parses as `100.5` (not `150`); `"một trăm hai"` parses as `102` (not `120`); `"hai phẩy năm rưỡi"` sums to `3`; `"một phẩy mười lăm"` returns `bad-number`; `"hai mươi không"` fails on stray `"không"`. (`confirmed-from-code`)

#### `concern`

- **Refusal vs silent-ignore mismatch** ([voiceIntent.ts:217-219](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L217-L219), [session.ts:370-372](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts#L370-L372)): Any `[unk]` after a valid command (`"hình vuông bốn [unk]"`) returns `unknown`, which `session.ts:370` silently swallows; conversely, chatter decoded as `"màu xanh"` or `"hình chữ nhật ba"` pops red HUD errors. (`confirmed-from-code`)
- **Unimplemented colours in ASR vocabulary** ([voiceIntent.ts:55](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L55), [voiceShapes.ts:31-38](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/voiceShapes.ts#L31-L38)): `trắng`, `nâu`, `xám` sit in `VOICE_VOCABULARY` (competing acoustically) only to fail at `session.ts:384`. (`confirmed-from-code`)
- **`rect` `"dài/rộng/cao"` ambiguity** ([voiceIntent.ts:285-298](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L285-L298)): `"rộng"` maps to *height* in `"dài 6 rộng 4"` but *width* in `"rộng 6 cao 4"`, and duplicate dimensions (`"rộng 4 rộng 6"`, `"cao 4 cao 6"`) silently succeed instead of returning `ambiguous`. (`confirmed-from-code`)
- **Idle CPU, startup contention, and worker leak** ([app.ts:253,265,460-471](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L253)): `startMedia` downloads/untars ~34 MB `vosk-model-small-vn-0.4` concurrently with MediaPipe init; `app.ts:265` posts 100 audio blocks/s unconditionally during silence, `Rest`, `SafetyHold`, and calibration; `app.destroy()` never calls `spoken?.dispose()`. (`confirmed-from-code`, `inference`)
- **Document units (`96/2.54` px/cm) without visual reference** ([voiceShapes.ts:9](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/draw/model/voiceShapes.ts#L9), [session.ts:182](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/core/session.ts#L182)): Without a cm grid/ruler or live Preview size label, users cannot judge `"4 cm"` before drawing; on ~141–157 PPI laptops `37.8 CSS px` is ~0.7–0.85 physical cm and PNG `scale: 1` embeds no DPI metadata. (`confirmed-from-code`, `inference`)
- **Recogniser trade-off**: Whisper `tiny`/`base` is non-streaming and weak on Vietnamese tones (`literature`); `sherpa-onnx` WASM (`zipformer-vi` int8, ~65 MB) provides streaming RNN-T, hotword boosting, and configurable endpointing (`rule1/2/3`), though larger to ship. (`literature`)

#### `nit`

- **Dead `chấm` disambiguation**: [voiceIntent.ts:124-125](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/model/voiceIntent.ts#L124-L125) still guards `chấm` as PLACE even though `SIMPLE` (`lines 63-69`) only has `chốt`. (`confirmed-from-code`)
- **`setEnabled` timing lag**: [app.ts:264](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/app.ts#L264) syncs `spoken.setEnabled` only when a mic block arrives, not on mode/stop transitions. (`confirmed-from-code`)

---

### What I would change

1. **Test real human Vietnamese speech first (Northern + Southern)** against `vosk-model-small-vn-0.4`'s `words.txt`, drop OOV/unused tokens (`cm`, `mm`, `px`, `trắng`, `nâu`, `xám`, `huỷ` vs `hủy` whichever isn't in lexicon), and replace the flat word-bag grammar with **multi-word phrase heads** (or evaluate `sherpa-onnx` `zipformer-vi` + hotwords if accuracy < 90%).
2. **Drive `spoken.ts` from `audioClock.timeOfSample` and voice-gate energy onset**, not `streamStartMs` from block #1's `receivedMs`; reset `spoken` in `stopMedia` and `dispose()` in `app.destroy()`; return `null` (do not fall back to oldest sample) when `onsetMs - 100` predates `history`.
3. **Gate `acceptWaveformFloat` behind `Voice_Gate` (with ~300 ms hangover) and only in `Voice Studio` + `live`**, stopping idle worker/main-thread churn and preventing ASR during calibration/`Rest`/`SafetyHold`.
4. **Add a `partialresult` fast-path (or keep burst `"chốt"`/`"hủy"` active)** so single-word `PLACE`/`CANCEL` fires without waiting ~1 s for Kaldi's fixed endpointing, while deduping against the later `'result'`.
5. **Fix `parseNumberAt` + `rect` dim validation**: handle `trăm rưỡi` (`+50`), `trăm <1..9>` (`+10*d`), `phẩy <tens/digits>`, reject duplicate `rect` dimensions, and surface HUD feedback when `[unk]` truncates a valid command head.
6. **Render subtle 1 cm grid ticks / live cm readout during Preview** so `"cm theo bản vẽ"` is visually meaningful before speaking a size.
