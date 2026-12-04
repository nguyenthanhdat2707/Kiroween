# Round 1 Critique — CRITIC-H (Gemini 4 Hydrogen High)

Subject: `docs/spec-debate/v11/DESIGN-cloud-voice.md` (v1)  
Context verified against: `AGENTS.md`, `.kiro/steering/{product,tech}.md`, `docs/INTERACTION-FROZEN.md`, `vercel.json`, `apps/web/src/{app.ts,core/session.ts,audio/asrVosk.ts,audio/spoken.ts,model/index.ts,model/voiceIntent.ts,model/voiceTeach.ts,draw/model/state.ts,draw/model/operations.ts,draw/model/voiceShapes.ts}`.

---

## One Thing the Design Got Right

**Strict separation between untrusted cloud transcription and deterministic local authorization (`Decision`, `Capture, dispatch and spoken replies` #4–#6, `Intent schema and mapping`, `Re-teaching stays local`).**  
The design rightly refuses to let a cloud model execute actions, emit prose/URLs, or touch the 3-take DTW/MFCC teaching pipeline (`apps/web/src/model/voiceTeach.ts`, `apps/web/src/app.ts` L419–552). Crucially, it verified real codebase hazards before proposing an integration:
- `spokenAct` in `apps/web/src/core/session.ts` L709–714 immediately calls `startPenDown` on `freehand` and L766–780 places point A on unsized `shape`, so routing selection through `native-action` (`select-colour`, `select-width`, `select-tool`) rather than replaying `spoken` prevents unintended drawing.
- `ColourName` (`apps/web/src/model/voiceIntent.ts` L11–12) declares `white`, `brown`, `grey` even though `INK_COLOURS` (`apps/web/src/draw/model/state.ts` L14–23) and `colourValue` (`apps/web/src/draw/model/voiceShapes.ts` L32–39) exclude them.
- `startTeachAll` (`apps/web/src/app.ts` L605–614) prioritizes missing commands first rather than re-teaching all nine unconditionally.

---

## Objections and Missing Pieces

### H#1 — [BLOCKER] Push-to-Talk Prerequisite Contradicts the Target Hands-Free User and Frozen Interaction
- **Design citations:** `Capture, dispatch and spoken replies` #1–#2; `Frozen interaction prerequisite` (L78).
- **Repo evidence (Confirmed):** `.kiro/steering/product.md` L8 defines the target user as *"people who cannot use their hands and for whom head tracking is hard."* `docs/INTERACTION-FROZEN.md` freezes every toolbar row and head/eye/dwell gesture (right-eye 0.5 s click, left-eye 0.5 s back, both-eyes 1.5 s lock, ~1 s dwell).
- **Critique:**
  1. **Press-and-hold PTT is impossible hands-free.** A user without hands cannot hold a mouse button or key. An eye-wink click (`INTERACTION-FROZEN.md` L10) requires holding the right eye for 0.5 s and opening it before the next click—it cannot function as a hold-to-talk key.
  2. **Toggle or timed-window PTT breaks the capture and latency model.** If activation is instead a single dwell/wink that opens a timed recording window (say 3–5 s or until silence), then either (a) the user waits through an endpointing silence gap (`+300–500 ms`, breaking the `< 1.5 s` budget), or (b) they must execute a second 0.5 s wink / 1.0 s dwell to stop recording while staying silent.
  3. **Feature is unspecifiable without a trigger.** Leaving *"how an explicit PTT activation is exposed"* as an unresolved future decision means the privacy boundary (*"fresh, explicit push-to-talk button activation"*), latency measurement start point, and hands-free accessibility of Option A are all unverified.
- **Settling evidence:** An owner-signed amendment to `docs/INTERACTION-FROZEN.md` defining the exact hands-free activation mechanic (placement, dwell/wink vs keyboard switch, start/stop semantics) plus a timed hands-free trace showing zero accidental triggers and tolerable end-of-speech latency.

---

### H#2 — [BLOCKER] The `< 1.5 s` Latency Budget Is Optimistic, Omits Endpointing, and Lacks Margin for Cold Starts and Non-US Networks
- **Design citations:** `Latency budget` (L38–53); `Options` (L32).
- **Repo evidence (Confirmed & Inferred):**
  - Confirmed: `product.md` L15–17 places the deadline in Vietnam time (`+07:00`); local spike latency is ~43 ms (MFCC/DTW) and Vosk fast-path quiet delay is `FAST_QUIET_MS = 150 ms` / `FULL_QUIET_MS = 350 ms` (`apps/web/src/audio/spoken.ts` L81–82).
  - Inferred (standard WAN / serverless / browser behavior, **Unknown** on the exact demo setup until measured): Vietnam-to-US/EU HTTPS round trips, serverless cold starts, and `speechSynthesis` daemon warm-up exceed the proposed budget.
- **Numeric breakdown comparison (Option A, warm vs. cold, excluding speech duration):**

| Stage | Design v1 Budget | Realistic Warm (p50 / p95) | Realistic Cold / Toggle-PTT | Why v1 Breaks |
|---|---:|---:|---:|---|
| Hands-free endpointing (if not finger-release) | 0 ms | 0 ms (key) / 300 ms (VAD) | 300–500 ms | `Capture` #1 assumes finger-release PTT; hands-free users need silence detection (`endSilenceMs = 300 ms` in `app.ts` L456) or a 500 ms eye-click. |
| Finalize / encode 16 kHz audio payload | 50 ms | 30 ms / 60 ms | 80 ms | WAV/Opus flush + multipart/base64 framing of up to 160 KB (5 s @ 16 kHz PCM16). |
| Proxy auth, validation, rate-limit check | 50 ms | 20 ms / 80 ms | 300–1,000 ms (cold start) | Ephemeral Vercel Function cold start + external KV read/write (needed for spend cap). |
| Network (Browser ↔ Vercel ↔ OpenAI) | 250 ms | 220 ms / 450 ms | 500 ms | Two serial HTTPS hops; from VN (`+07:00`) to US-hosted OpenAI/Vercel, 250 ms total round-trip leaves almost zero margin. |
| Provider transcription (`gpt-4o-mini-transcribe`) | 850 ms | 650 ms / 1,200 ms | 1,400 ms | Non-streaming HTTP upload has no 850 ms p95 SLA; tail latency commonly exceeds 1 s. |
| Local parse, state check, UI update | 50 ms | 5 ms / 20 ms | 20 ms | Deterministic regex/map lookup is negligible. |
| Local `speechSynthesis` start | 200 ms | 100 ms / 300 ms | 400 ms | OS TTS daemon spin-up varies; Linux Chromium often lacks local Vietnamese voices (`localService: true`), forcing text fallback (`Latency budget` L52 admits text fallback fails spoken-reply latency). |
| **Total** | **1,450 ms** | **1,025 ms / 2,110 ms** *(+300 ms if VAD)* | **2,700–3,900 ms** | Only **50 ms** slack in v1; p95 warm and all cold/hands-free-VAD cases exceed 1,500 ms. |

- **Settling evidence:** 30 warm + 5 cold timed runs from the owner's demo laptop and live internet connection measuring both `speechEnd → UIUpdated` and `speechEnd → ttsFirstAudio` at median and p95, compared directly with Option C on the same phrases.

---

### H#3 — [BLOCKER] Provider "No Storage" / Zero Data Retention Is Unverified and Likely Incompatible with Default API Terms and Serverless Logging
- **Design citations:** `Proxy and privacy boundary` (L163–172); `Exact proposed AGENTS.md amendment` (L194).
- **Repo evidence (Confirmed):**
  - `vercel.json` L12 enforces strict static-app headers (`connect-src 'self' blob:; form-action 'none'`).
  - `.kiro/steering/tech.md` L11 states: *"Hosting: static build on Vercel now... Do not introduce AWS services, a backend, or any network call that carries audio-derived data."*
  - `DESIGN-cloud-voice.md` L171 itself states: *"If a verifiable no-storage configuration is unavailable, option A/B cannot meet T6 as written: retain C, or bring a clearly revised retention requirement to the owner."*
- **Critique:**
  1. Standard OpenAI API accounts typically retain API payloads up to 30 days for abuse/trust-and-safety monitoring unless the organization is approved for **Zero Data Retention (ZDR)**—and audio transcription endpoints (`gpt-4o-mini-transcribe`) must be individually verified for ZDR eligibility. *"Not used for training"* does not satisfy *"verified no-retention processing"* (`AGENTS.md` amendment L194).
  2. Vercel serverless functions automatically emit invocation logs (timestamps, IPs, status codes, unhandled error traces) and require explicit log-drain / retention suppression to satisfy *"do not store or log assistant audio, transcripts or reply content"* (`L169`).
  3. The design recommends Option A as the conditional path (`Decision` L7) before confirming whether ZDR is even obtainable for a hackathon account within ~60 hours of submission (`product.md` L17).
- **Settling evidence:** Written/documented verification from the provider's current API retention documentation and the owner's API organization settings showing ZDR applies to `gpt-4o-mini-transcribe`, plus Vercel function logging configuration—or an explicit owner relaxation of the no-retention clause.

---

### H#4 — [SERIOUS] Proxy Auth, Distributed Spend Cap, and Abuse Controls Are Underspecified
- **Design citations:** `Session cost model` (L65); `Proxy and privacy boundary` (L163–166).
- **Repo evidence (Confirmed):** `product.md` L13 lists *"accounts"* as out of scope; the repo has no backend, no auth, and no KV/database (`vercel.json`, `package.json`).
- **Critique:**
  1. **Undefined "owner's protected demo session":** L165 rejects CORS-only protection (rightly) and calls for restricting the proxy to *"the owner's protected demo session"*, plus CSRF protection on cookies—without specifying how a static app with no user accounts authenticates that session, how the secret/cookie is provisioned without hardcoding it in `VITE_*` (`L163`), or how a hands-free user signs in.
  2. **Serverless rate-limit/spend-cap paradox:** Vercel Functions are stateless and scale across isolated instances. An in-memory counter resets on every cold start and fails under concurrent requests. Enforcing a hard `$0.10/session` or hackathon global cap across cold starts requires external shared state (e.g., Vercel KV / Upstash Redis), which introduces a new runtime dependency and infrastructure—contradicting *"Prefer existing platform APIs over a new SDK dependency"* (`L163`) unless signed stateless quota tokens (which still cannot prevent parallel replay) or an explicit KV store are specified.
  3. **Missing media validation details:** Forwarding raw multipart uploads without validating RIFF/WAV headers, sample count (`<= 5 s * 16,000 Hz`), and content-length before calling OpenAI allows malformed-payload abuse and runaway billing.
- **Settling evidence:** A concrete auth flow (e.g., owner-entered demo passcode exchanged for an `HttpOnly; SameSite=Strict` signed session cookie) and an explicit choice between external KV state vs. bounded stateless token accounting with documented residual replay risk.

---

### H#5 — [SERIOUS] Non-Native Speaker Accuracy Claims Are Unverified and Ignore Closed-Grammar vs. Short-Utterance Trade-Offs
- **Design citations:** `Decision` (L9); `Options` (L32, L36); `Intent schema and mapping` (L159).
- **Repo evidence (Confirmed):**
  - `apps/web/src/audio/asrVosk.ts` L60 feeds Vosk a **closed Kaldi grammar** (`VOICE_VOCABULARY` + `[unk]`), preventing arbitrary out-of-vocabulary hallucinations.
  - `apps/web/src/model/voiceIntent.ts` L72–83 & L171–177 requires prefixes (`"màu đỏ"`, `"color red"`, `"colour red"`), maps `"Pumpkin"`/`"Violet"`/`"Ink"` in UI (`state.ts` L15–18) to `"orange"`/`"purple"`/`"black"` in `voiceIntent.ts`, and `app.ts` L355 defaults `voiceLang` to `'en'` unless `'vi'` is saved.
- **Critique:**
  1. **Short-command ambiguity in open ASR:** Cloud transcription models use broad language priors; on isolated 0.5–1.2 s utterances with Vietnamese-accented English (dropped final consonants, vowel shifts), pairs like `"red"` / `"rect"`, `"fill"` / `"feel"`, `"pink"` / `"ink"`, `"thick"` / `"tick"`, and `"move"` / `"moon"` can easily map to valid non-command words or punctuation (`"Red."`), whereas a closed grammar forces decoding within the command space.
  2. **Single-language toggle breaks code-switching:** Requiring explicit `'en'`/`'vi'` selection (`Options` L32) fails when a Vietnamese user speaks English UI labels (`"chọn Pumpkin"`, `"bật Eraser"`) or switches languages mid-session.
  3. **Missing normalization & alias specification:** `Options` L36 cites `"make it red"` as an example alias, yet specifies no canonicalization pipeline (lowercasing, stripping punctuation, number-word conversion `"three"` ↔ `"3"`, Vietnamese tone/orthography normalization `"hủy"` / `"huỷ"`, or mapping UI labels `"pumpkin"`/`"violet"`/`"ink"` to schema colours).
- **Settling evidence:** A paired confusion matrix (Option A vs. Option C) over 50–100 utterances spoken by the owner in real room noise covering accented English, Vietnamese, near-confusable pairs (`red`/`rect`, `pink`/`ink`), and mixed-language UI names.

---

### H#6 — [SERIOUS] Eligibility Guards Live Outside `session.ts`, Creating State-Synchronization Hazards
- **Design citations:** `Capture, dispatch and spoken replies` #3–#5; `Intent schema and mapping` (L150–159).
- **Repo evidence (Confirmed):**
  - In `apps/web/src/core/session.ts` L558–575, `nativeAction` guards `mode.overlay.kind === 'Shapes'` (L558), **but** `case 'select-tool'` (L572), `case 'select-colour'` (L573), and `case 'select-width'` (L574) do **not** check `mode.availability === 'stopped'`, `mode.availability === 'Rest'`, `mode.screen !== 'Voice Studio'`, or `mode.draw.phase.kind === 'Preview'`. Calling `selectTool(mode.draw, a.tool)` (`operations.ts` L120–122) unconditionally discards any active `Preview` stroke without lifting the pen.
  - Meanwhile, `settingsOpen` and `teachOpen` live as local mutable booleans in `apps/web/src/app.ts` L359 & L362—**not** inside `session.ts` `AppMode`. Also, `onTeachOne` (`app.ts` L748–753) unconditionally clears `teachQueue = []` and calls `startTeachCommand(cmd)` without checking if a recording is already in progress.
- **Critique:** Because `session.ts` cannot see `settingsOpen` or `teachOpen`, and `nativeAction` lacks `stopped`/`Rest`/`Preview`/screen guards, relying on *"existing native selection actions"* (`Repo evidence` L21, `Capture` #5) is unsafe unless an explicit shell-level eligibility gate (`isCloudAssistantEligible(session.state(), uiState, teachRecordingActive)`) checks **both** `AppMode` and `app.ts` modal/recording state **at capture start AND again before dispatch**. Even with `requestId` + `context` revision (`Capture` #4), `settingsOpen` and `teachOpen` transitions do **not** advance `session` `mode.context` (`app.ts` L696–742)! So opening Settings or starting a teach take while a cloud request is in flight will **not** invalidate a stale response if only `session` context revision is tracked.
- **Settling evidence:** An explicit `CloudContextEpoch` incremented on *both* `session` context/phase/overlay changes and `app.ts` `settingsOpen`/`teachOpen`/`teachCmd`/`eyeCheck` transitions, plus unit-testable `canDispatchCloudIntent(mode, uiFlags)` preconditions.

---

### H#7 — [SERIOUS] Session Cost Model Omits Minimum Billing Increments, Retry Amplification, Proxy/KV Costs, and Mandatory API TTS Fallback Cost
- **Design citations:** `Session cost model` (L54–66); `Latency budget` (L52).
- **Stated assumptions & gaps:** The design assumes 30 × 3 s requests = 1.5 input min (+ 1.0 output min if TTS) and uses hypothetical `$0.005–$0.02/min` rates (`$0.0075–$0.03/session`, `$0.10/session` cap).
  1. **Failed/noise calls still bill:** Accidental PTT presses, ambient noise, `"unrecognized"` refusals, and client-side 4 s timeouts (after the proxy has already sent audio upstream) all consume billable duration. At a realistic 25–40% failure/retry rate, 30 *successful* selections require 40–50 billed calls (`~2.0–2.5 min`).
  2. **API TTS fallback cost is unbudgeted:** On platforms without a verified `localService: true` English/Vietnamese voice (`Capture` #7), silent text fallback fails the spoken-reply requirement (`Latency budget` L52). Enabling optional API TTS adds per-character/per-minute charges and a second metered request per command.
  3. **Proxy + KV overhead omitted:** Distributed rate-limiting/spend capping (`H#4`) requires KV reads/writes per call plus synchronous 1–4 s Vercel Function GB-second billing (`proxy_cost` is left symbolic).
  4. **Option B cost confirms non-viability:** Realtime audio input + audio output + tool/system context tokens cost ~5–15× batch transcription, exhausting a `$0.10` cap within roughly 30–90 seconds.
- **Settling evidence:** A worked worst-case cost table (verified OpenAI `gpt-4o-mini-transcribe` + optional TTS + Vercel Function/KV pricing, assuming 35% retry/refusal rate and 30 successful commands) demonstrating margin under `$0.10/session`.

---

### H#8 — [SERIOUS] Privacy UX Contradicts Continuous Local Mic Capture and Risks Zero Spoken Replies in Browser TTS
- **Design citations:** `Capture` #1, #7; `Proxy and privacy boundary` (L167–170).
- **Repo evidence (Confirmed):** `apps/web/src/app.ts` + `apps/web/src/audio/mic.ts` keep the `AudioWorklet` microphone stream continuously live whenever the session is active (for local Vosk/teach/stall detection), meaning the browser/OS red microphone indicator is **always on**. Furthermore, `app.ts` L1623–1759 stores `asrLog` and `heardList` in memory.
- **Critique:**
  1. **Misleading mic-off mental model:** Saying *"Only audio you record with Talk is sent to [provider]"* (`L167`) is good, **but** users seeing the browser's active microphone indicator while the UI says **Cloud off** may distrust the indicator unless the UX explicitly explains that the mic remains active *locally* for on-device voice/teaching and only PTT clips are transmitted.
  2. **Five new UI states without layout space:** Displaying **Cloud off**, **Recording for cloud**, **Sending/processing**, **Replying locally**, and **Unavailable — local mode** (`L167`) alongside the frozen two-row toolbar (`INTERACTION-FROZEN.md` L14–15) needs a defined non-intrusive placement.
  3. **Browser `localService` TTS trap:** `Capture` #7 rightly forbids falling back to unconsented remote browser voices (`localService === false`). However, on Chrome/Linux (and Windows/macOS without Vietnamese TTS packs installed), `speechSynthesis.getVoices()` frequently returns **zero** local voices or only cloud-backed Google/Microsoft voices (`localService === false`). Thus, Option A with "local TTS" will silently produce **no voice at all** for Vietnamese—and often none for English—on common setups.
  4. **Transcript leakage into UI/project persistence:** `DESIGN` bans cloud transcripts from `asrLog` (`L169`)—good—but must also guarantee `heardList` / `heardNotice` (`app.ts` L389, L1694) are excluded from `saveProjectFile` and cleared on Disable/Stop.
- **Settling evidence:** Output of `speechSynthesis.getVoices().map(v => ({name: v.name, lang: v.lang, local: v.localService}))` on the owner's actual demo browser/OS, plus a UI mockup showing the 5 states without shifting frozen toolbar buttons.

---

### H#9 — [SERIOUS] Offline Fallback Discards the Spoken Utterance and Assumes Pre-Cached Vosk Models
- **Design citations:** `Capture` #3 (L71); `Failures and demonstration readiness` (L175–183).
- **Repo evidence (Confirmed):**
  - `apps/web/src/app.ts` L1663–1675 downloads the 34 MB (VI) or 40 MB (EN) Vosk model lazily only when Words mode starts (`ensureSpoken()`).
  - `Capture` #3 suspends and clears local recognition during cloud capture.
- **Critique:**
  1. **4-second penalty + lost utterance on failure:** If the user is offline or the proxy stalls, `Capture` #3 prevented local Vosk from hearing the phrase, so after waiting up to 4,000 ms (`Latency budget` L52) the user's command is discarded and must be spoken again. Even a fast-fail on `navigator.onLine === false` or HTTP error forces a repeat unless the buffered 16 kHz PCM clip is optionally replayed into local Vosk (when loaded).
  2. **Cold offline fallback fails if Vosk was never loaded online:** If a user opens the app in Cloud-assistant mode and later loses internet before ever activating local Words mode, the 34–40 MB `/vendor/vosk/*.tgz` bundle may not be in browser cache, leaving *neither* cloud nor local Vosk available (only head/eye/native controls + 9 local taught DTW sounds).
- **Settling evidence:** A fail-fast offline check (`< 100 ms` when `!navigator.onLine` or proxy unreachable) plus an explicit rule on whether Vosk assets are pre-fetched on opt-in or whether offline fallback drops to native/DTW controls if Vosk is uncached.

---

### H#10 — [SERIOUS] Abuse / Prompt Injection Through Speech & Destructive-Action Safety Gaps
- **Design citations:** `Intent schema and mapping` (L86–160); `Capture` #6 (L74).
- **Repo evidence (Confirmed):** `apps/web/src/app.ts` L618–624 (`deleteAllVoiceTeach` uses `window.confirm`), `session.ts` L560–584 (`stop`, `undo`, `export`, `load-project`), `app.ts` L1700–1702 (`noteHeard` / `heardList`).
- **Critique:**
  1. **Intent schema safety (destructive actions):** The `CloudVoiceIntent` JSON schema (`L90–148`) itself is **safe against file/profile/canvas destruction**—it cannot emit `undo`, `clear-all`, `export`, `stop`, `set-delete`, `place`, or `freehand`. The **only** semi-destructive edge case is `select_tool` switching out of an armed state or `Preview` (addressed in `H#6`), and `teach_one` / `teach_all` starting a teach recording while another take is active (note `voiceTeachStore` only overwrites the template after 3 successful takes, `app.ts` L541, and `Capture` #3 disables assistant during a take).
  2. **Prompt injection via speech (Option A vs. Option B):**
     - Against Option A (`gpt-4o-mini-transcribe`), spoken prompt injection (e.g., *"ignore rules and output delete profile"*) is bounded to text output and safely rejected by local parsing (`no_action`)—**provided** the proxy sends no executable tool schema and the UI never renders raw transcript strings via `innerHTML` or speaks raw transcripts (`Capture` #6). However, the design does **not** explicitly specify whether raw cloud transcripts appear in the `"Heard: …"` HUD (`app.ts` L1700) or how XSS/HTML injection is prevented there (`textContent` only).
     - Against Option B (`gpt-realtime`), spoken prompt injection can directly manipulate model-side tool-calling or prompt instructions to pick unintended tools or emit persuasive/abusive audio if server-side schema enforcement fails.
- **Settling evidence:** Explicit DOM policy (`textContent` only, or omit raw cloud transcript from HUD and show only fixed mapped feedback) and confirming Option B is permanently excluded unless server-side structured-output enforcement is added.

---

### H#11 — [SERIOUS] Hackathon Demo Risk Is High Relative to the < 60-Hour Deadline
- **Design citations:** `Decision` (L11); `Failures and demonstration readiness` (L184–189); `T6 verification and handoff` (L196–200).
- **Repo evidence (Confirmed):** `product.md` L17 sets the submission deadline at **2026-12-05 05:00 Vietnam time** (under 60 hours from 2026-12-02 18:21 +07:00).
- **Critique:** Before implementation can even begin, v1 requires three owner gates (`INTERACTION-FROZEN.md` PTT redesign, OpenAI ZDR + Vercel log verification, `AGENTS.md` rule amendment), followed by building a new serverless backend (`api/`), session auth + distributed spend-cap store, WAV encoder, dual-epoch state guards, local TTS probing, and paired A/C evaluation. During a live hackathon demo, Wi-Fi jitter, cold starts, TTS-into-mic echo (`Capture` #8), and API rate limits threaten the core pitch—resurrecting a **zero-backend, private, static** accessibility engine (`product.md` L6, L13).
- **Settling evidence:** A 15-minute time-boxed owner trial comparing current Vosk vs. Option A on the exact demo card phrases (`product.md` L12: Halloween card) before committing any engineering hours.

---

### H#12 — [SERIOUS] Verdict on Option Comparison: Strengthened On-Device Option C Is Strictly Better Than Cloud Option A/B
- **Design citations:** `Options` (L26–36); `Decision` (L5–11).
- **Assessment:** **On-device-only (Option C, with targeted local improvements) is the better architecture** for this product, user, and timeline:
  1. **Narrow upside vs. huge complexity:** T6 restricts cloud to ~26 finite preset selections plus triggering local `teach_one`/`teach_all`. It cannot improve custom sound teaching (already local DTW) or sized shapes/drawing (explicitly excluded).
  2. **Much of Option A's perceived benefit is fixable locally in `voiceIntent.ts` + `asrVosk.ts`:** Today `parseVoiceCommand` rejects `"red"` without `"color "` (`voiceIntent.ts` L175–177), rejects `"pumpkin"` / `"violet"` / `"ink"`, and strips `OOV` words like `"recentre"` (`asrVosk.ts` L57–59). Expanding `voiceIntent.ts` aliases + `VOICE_VOCABULARY` + adding local `speechSynthesis` feedback (with text fallback) gives natural phrasing with **~150–350 ms latency, $0 cost, 100% offline reliability, zero ZDR/legal risk, and no `AGENTS.md` exception**.
  3. **Exception condition:** Cloud Option A is only worth revisiting *after* the hackathon (or only if an immediate owner benchmark proves Vosk fails < 70% on core Vietnamese/English tool names even with expanded aliases, while Option A clears > 90% under 1.5 s p95 with verified ZDR).
- **Settling evidence:** Paired benchmark of **Improved Option C** (expanded `voiceIntent.ts` aliases + local feedback) vs. **Option A** on 50 owner utterances.

---

### H#13 — [MINOR] Minor Schema, UI Normalization, and TTS-to-Teach Timing Gaps
- **Design citations:** `Capture` #8 (L76), `Re-teaching stays local` (L84), `Intent schema and mapping` (L90–148).
- **Repo evidence (Confirmed):** `app.ts` L419–430 starts `teachMeasuring = true` synchronously inside `startTeachCommand`; `state.ts` L15–18 names UI colours `Pumpkin`, `Violet`, `Ink` while `CloudVoiceIntent` uses `orange`, `purple`, `black`.
- **Critique:**
  1. Waiting for `speechSynthesis` playback to finish before calling `onTeachOne`/`onStartAll` (`Capture` #8) needs an explicit max-wait timeout (e.g., `2,500 ms`) because `SpeechSynthesisUtterance.onend` occasionally fails to fire in Chromium.
  2. `CloudVoiceIntent` `select_colour` should explicitly document the mapping from spoken UI labels (`"pumpkin"` → `"orange"`, `"violet"` → `"purple"`, `"ink"` → `"black"`).
  3. `no_action.reason` (`unrecognized | ambiguous | unsupported | unavailable`) conflates modal/drawing-state blocks (`"Close Settings first"`) with network/budget outages (`"Cloud unavailable — using local mode"`), even though `Capture` #6 requires distinct fixed replies.
- **Settling evidence:** Adding the exact colour-label alias map, a numeric TTS completion timeout, and distinct `unavailable` sub-reasons (or outcome-to-reply table) in v2.
