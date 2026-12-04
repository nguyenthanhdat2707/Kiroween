# Round 2 Cross Debate — CRITIC-N

Subject: `docs/spec-debate/v11/DESIGN-cloud-voice.md` (v2, 2026-12-02)  
Reviewed: `AGENTS.md`, `DEBATE-cloud-voice.md`, `DESIGN-cloud-voice.md` v2, `R1-H.md`, `R1-N.md`, `R1-K.md`, `R1-reply.md`, `TASKS.md`, `docs/INTERACTION-FROZEN.md`, `.kiro/steering/{product,tech,evidence}.md`, `vercel.json`, `apps/web/src/audio/asrVosk.ts`.

---

## 1. Cross-Review of Other Critics (Every BLOCKER / SERIOUS Point)

### CRITIC-H (`R1-H.md`)

- **H#1 [BLOCKER] (PTT contradicts hands-free user & frozen interaction) — AGREE + ADD.**  
  Matches N#1 and K1. Press-and-hold fails hands-free users (`product.md` L8), while eye-click (0.5 s) or dwell (~1 s) adds stop latency and violates `INTERACTION-FROZEN.md`. **ADD:** H#1's settling evidence asks for an owner-signed freeze amendment; deferring cloud (v2 §1) avoids breaking the freeze before the deadline, and any future trigger must also resolve local-command arbitration (OD2), not only button placement and timing.

- **H#2 [BLOCKER] (< 1.5 s latency budget optimistic) — AGREE + ADD.**  
  Agree that v1's 50 ms margin ignored endpointing, cold starts, VN-to-US RTT, and local TTS start lag. **ADD:** H#2's table sums individual stage p95 values into a total (`2,110 ms`), which is a worst-case stress sum rather than a true joint p95 (as `R1-reply.md` notes). Even without summing stage p95s, however, a single 1,200 ms provider tail plus VN→US RTT plus TTS spin-up already exceeds 1,500 ms, so the substantive blocker stands.

- **H#3 [BLOCKER] (Unverified ZDR & serverless logging) — AGREE + ADD.**  
  Agree that unverified provider retention blocks shipping Option A under T6's no-storage rule. **ADD:** Invocation metadata logs on Vercel do not by themselves prove request-body logging (v2 §9 separates these properly). Also, H#3's ZDR gate should distinguish *shipping an app feature* from *the owner privately running a 60-prompt local script on non-sensitive colour/tool words* (see §3.3).

- **H#4 [SERIOUS] (Proxy auth, distributed spend cap, media validation) — AGREE + DISAGREE (on stateless fallback).**  
  Agree on the stateless serverless spend-cap paradox, unspecified auth, and raw-media validation. **DISAGREE** with H#4's settling-evidence option of *"bounded stateless token accounting with documented residual replay risk"*: a replayable stateless token cannot prevent parallel `curl` bursts from draining the owner's balance. If shared atomic state (OD3) is not deployed, the proxy should not be deployed at all.

- **H#5 [SERIOUS] (Non-native accuracy & short-utterance ambiguity) — AGREE + ADD.**  
  Agree on short-command homophone/confusable risk (`red`/`rect`, `pink`/`ink`), single-language code-switching failure, and missing canonicalization rules. **ADD:** H#5 missed the `speakerOnly` ("Only my voice") bypass (N#5) and missed that single-language Vosk models (`asrVosk.ts` L24–25) cannot decode mixed-language prompts at all, skewing v2's benchmark (see §3.1).

- **H#6 [SERIOUS] (Eligibility guards outside `session.ts`) — AGREE + ADD.**  
  Strong codebase catch (independently confirmed in N#7): `nativeAction` lacks `stopped`/`Rest`/`Preview`/screen guards and `settingsOpen`/`teachOpen` do not advance `session` context. **ADD:** V2 §7 L158 fixes this with a shell-level predicate and monotonic epoch, but goes slightly further by also blocking `held` (cursor locked), which may frustrate a hands-free user who locks the cursor (`giữ`) to speak a colour/width safely (see §3.7).

- **H#7 [SERIOUS] (Cost model omissions) — AGREE + DISAGREE (on "mandatory" API TTS & unverified B ratio).**  
  Agree that retry/refusal amplification (~35%) and proxy/KV costs were missing in v1. **DISAGREE** on two items: (1) API TTS fallback is *not* mandatory when browser `localService` voices are absent—offline-synthesized static audio clips bundled under `public/` deliver deterministic EN/VI spoken replies at **$0 external inference cost and zero extra cloud processor**; (2) H#7's *"~5–15×"* Option B multiplier and *"30–90 seconds"* exhaustion claim are unverified priors without checked vendor pricing.

- **H#8 [SERIOUS] (Privacy UX vs continuous local mic; browser TTS trap) — AGREE + ADD.**  
  Agree on the "Cloud off" vs always-on browser mic icon confusion, the 5-state layout conflict, and missing Linux/Vietnamese `localService` voices. **ADD:** H#8 missed the `echoCancellation: false` speaker-to-mic feedback loop, which threatens spoken replies even when a valid local voice *is* installed (see §3.2).

- **H#9 [SERIOUS] (Offline fallback discards utterance; uncached Vosk) — AGREE (cache risk) + DISAGREE (auto-replay remedy).**  
  Agree that cold offline startup fails if the 32–40 MB Vosk `.tgz` is not cached. **DISAGREE** with H#9's proposed automatic replay of the buffered cloud clip into local Vosk after a cloud failure: after a 4 s timeout, canvas/cursor state may have changed and the clip was spoken under relaxed cloud phrasing, risking stale or unintended actions. Manual repeat (v2 §10) is safer. Also disagree that `< 100 ms` detection can be guaranteed for a blackholed proxy (only `!navigator.onLine` is instant).

- **H#10 [SERIOUS] (Abuse / prompt injection & destructive safety) — DISAGREE (on v1 allowlist safety) + AGREE (DOM/XSS & Option B).**  
  **DISAGREE** with H#10's claim that v1's `CloudVoiceIntent` schema was *"safe against file/profile/canvas destruction"*: arming `EraseShape`/`ErasePen` (or `Fill`) causes the next ordinary eye-click to destroy canvas work, and `teach_one`/`teach_all` can wipe an active take or overwrite calibrated templates (confirmed by N#7, K8, and fixed in v2 §7). **AGREE** on `textContent`-only rendering, hiding raw transcripts from the HUD, and permanently excluding Option B.

- **H#11 [SERIOUS] (Hackathon demo risk) — AGREE.**  
  Correctly identifies the < 60-hour deadline crunch, triple gate dependency, and live-demo fragility against the static local-first Resurrection pitch.

- **H#12 [SERIOUS] (Strengthened Option C better than A/B) — AGREE (verdict) + DISAGREE (unverified local guarantees).**  
  Agree with the strategic conclusion to ship on-device C. **DISAGREE** with stating *"~150–350 ms latency"* and *"100% offline reliability"* as established facts: `150 ms`/`350 ms` (`spoken.ts` L81–82) are quiet-tail thresholds rather than full utterance-to-reply latency, and uncached Vosk `.tgz` assets have no Service Worker persistence guarantee.

*(Note: `H#13` is rated MINOR and is omitted from this BLOCKER/SERIOUS review; v2 accepted all three items.)*

---

### CRITIC-K (`R1-K.md`)

- **K1 [BLOCKER] (PTT contradicts target user & frozen interaction) — AGREE + DISAGREE (on able-handed fallback).**  
  Agree on the core accessibility and freeze contradiction. **DISAGREE** with K1's second settling option (*"or declares that the assistant is a demo-only feature for able-handed users"*): shipping an able-handed-only cloud voice feature directly undermines `product.md` L8 and the Kiroween Resurrection accessibility story. Deferring cloud (v2 §1) is strictly better than shipping an inaccessible demo shortcut.

- **K2 [BLOCKER] (Unproven benefit; test tighter-grammar Vosk first) — AGREE + ADD.**  
  Strongest process point in Round 1: measure before changing standing policy, and require a concrete margin (≥ 15 pp). **ADD:** (1) K2 undercounts v1's scope as *"about 25 words"* (v1 had 32 action variants, now reduced to 17 in v2—which weakens cloud's ROI even further); (2) K2's claim that grammar-constrained local Vosk is *"usually at least as robust"* as open cloud transcription is itself an **unverified prior** on noisy accented speech and must be tested, not assumed; (3) single-model Vosk cannot handle mixed-language prompts (see §3.1).

- **K3 [SERIOUS] (Optimistic latency budget; drop spoken-reply gating) — AGREE (diagnosis) + DISAGREE (remedy).**  
  Agree on zero slack, unbudgeted cold starts, lazy Linux TTS init, and 160 KB raw PCM upload cost. **DISAGREE** with K3's proposal to remove spoken replies from the `< 1.5 s` target (*"visible result under 1.5 s, spoken reply not gated"*): T6 explicitly specifies spoken replies, and hands-free users focused on drawing rely on prompt audio confirmation. Lowering the bar to pass hides real latency debt—especially when bundled offline-synthesized clips could start in milliseconds.

- **K4 [SERIOUS] (Unquantified cost; unenforceable per-session cap) — AGREE (diagnosis) + DISAGREE (remedy).**  
  Agree that stateless Vercel Functions cannot enforce a per-session `$0.10` cap without shared state. **DISAGREE** with replacing code-level accounting with *"a stated global daily hard cap set at the provider account (billing limit)"*: provider billing limits are typically monthly, lagged, and account-wide—they are a secondary backstop, not a hard real-time cutoff against a scripted request flood. If a proxy is ever deployed, shared atomic reservation (v2 §5/§8) is necessary.

- **K5 [SERIOUS] (Proxy auth underspecified; "protected demo session" breaks judging) — AGREE + ADD.**  
  Critical hackathon catch that neither H nor N framed as sharply: locking `/api/transcribe` to an owner-only session makes the cloud feature **invisible to judges** on the public URL, removing any submission payoff for building a proxy. **ADD:** V2 §8 resolves K5 only because v2 *defers cloud and ships C to judges*; if cloud were ever shipped for judging, K5's own proposed remedy (*"short-lived signed demo token issued to the owner only"*) would still fail judge access.

- **K6 [SERIOUS] (Unverified retention in AGENTS.md; incomplete opt-in copy) — AGREE + ADD.**  
  Agree that `AGENTS.md` must not assert unverified ZDR, and that opt-in copy must disclose biometric voice identifiability and inability to recall uploaded audio. **ADD:** K6's *"US third party"* is an unverified regional assumption until endpoint/region docs are checked; also distinguish production ZDR from owner self-testing of synthetic command words (§3.3).

- **K7 [SERIOUS] (Second audio path vs existing 16 kHz worklet; muting frozen commands) — AGREE + ADD.**  
  Sharp catch on `AudioWorklet` (`echoCancellation/noiseSuppression/autoGainControl: false`) vs a second `getUserMedia` stream, and on suppressing frozen `oo` undo during capture. **ADD:** V2 adopts the single worklet tap and flags arbitration under OD2, **but** v2 leaves two K7-adjacent defects open: quiet non-AGC PCM16 underflow (§3.4) and `echoCancellation: false` TTS feedback (§3.2).

- **K8 [SERIOUS] (Arming destructive tools & overwriting templates) — AGREE.**  
  Spot-on critique of `EraseShape`/`ErasePen`/`Fill`, automatic template overwrite on `teach_*`, and the missing per-intent eligibility matrix. V2 properly accepted all three (narrowing to 17 selections and deferring teaching under OD5).

- **K9 [SERIOUS] (Inconsistent prompt-injection & JSON boundary) — AGREE (boundary) + DISAGREE ("A has no LLM").**  
  Agree that v1 blurred JSON ownership and correctly linked prompt hints to silence hallucinations (K10). **DISAGREE** with *"A has no LLM"*: candidate models like `gpt-4o-mini-transcribe` are multimodal generative models conditioned by text prompts, so proxy-side output-length/word guards and non-secret hint rules remain required even without a second intent-mapping LLM (v2 §6 gets this nuance right).

- **K11 [SERIOUS] (Non-native Vietnamese accuracy, tones, `xanh`, code-switching) — AGREE (problem) + DISAGREE (diacritic-free auto-mapping).**  
  Agree that Vietnamese tones, bare `"xanh"` ambiguity, and code-switching (`"chọn red"`) are the central recognition risks and must be tested explicitly. **DISAGREE** with K11's instruction that the alias table *"must handle diacritic-free output"*: broadly accepting diacritic-stripped Vietnamese (`do`, `den`) invites collisions with unrelated speech; refusing unlisted diacritic-free strings (v2 §6 L115) is safer.

- **K12 [SERIOUS] (Temporary evaluation exception before permanent rule change) — AGREE + ADD.**  
  The cleanest governance fix of Round 1. **ADD:** V2 adopts K12 in §11, **but** adds a verified-ZDR precondition to the temporary private evaluation script, which can block the owner from even running the benchmark before 2026-12-04 (see §3.3).

- **K13 [SERIOUS] (Hackathon demo risk) — AGREE.**  
  Rightly prioritizes the core Resurrection demo and highlights how a live-demo spinner or data-leaving cloud feature hurts both reliability and fidelity to the original local Vocal Joystick story.

*(Note: `K10` and `K14` are rated MINOR; v2 accepted `K10` and properly rejected `K14`'s attempt to weaken zero retention via vague wording.)*

---

## 2. Review of Author's Rejections / Partial Acceptances on R1-N and Audit of v2 Fixes

Every `R1-N` point marked `PARTLY` in `R1-reply.md`, plus verification of `ACCEPT` fixes in v2:

### Points marked `PARTLY`

1. **N#2 (Latency budget) — CONCEDE methodology; HOLD substance [SERIOUS].**  
   - **Concede:** My R1 table summed stage p95 estimates (`2,530 ms`), which is a stress sum rather than a true joint p95, and exact `iad1`/`sin1`/OpenAI timings are unmeasured here.
   - **Hold & v2 audit:** Repo evidence confirms `vercel.json` (L1–42) sets **no `regions` pin**, while `product.md` L17 places the owner in Vietnam (`+07:00`). V2 §4 honestly marks latency *"unresolved, not budget-compliant"*, which fixes v1's over-optimism. However, v2 §3's deployed timing plan (`30 warm + 10 cold`) still omits `vercel.json` region pinning (`sin1` vs default) as a recorded experimental variable.  
   - **Settling evidence:** Record the exact Vercel region and provider endpoint region alongside warm/cold p50 and p95 in any future deployed timing run.

2. **N#3 (Provider zero retention) — CONCEDE unverified vendor specifics; HOLD operational trap [SERIOUS].**  
   - **Concede:** Without live account/doc inspection, "30 days", "Enterprise only", and "US-only" are unverified priors, and Vercel metadata logs do not prove body logging.
   - **Hold & v2 audit:** V2 properly keeps `AGENTS.md` unchanged and blocks production enablement without verified retention terms (OD4). However, v2 §11 L219 carries the same verified-ZDR blocker into the **temporary private evaluation script**, potentially making the evaluation exception unusable before 2026-12-04 (see §3.3).

3. **N#5 (Non-native accuracy, aliases, `speakerOnly`) — CONCEDE unsafe homophone/diacritic guessing; HOLD benchmark bias & speaker-gate gap [SERIOUS].**  
   - **Concede:** V2's strict whole-phrase matching without `read→red`, `feel→Fill`, generic filler stripping, or global diacritic stripping is safer against false triggers than my R1 suggestion.
   - **Hold & v2 audit:** Two issues remain in v2: (a) §3's 10/60 mixed-language prompts bias the `+15 pp` bar against single-model Vosk (see §3.1); (b) §3 L57 and §6 L115 still cite `fill/feel` despite `Fill` being removed from §7 (§3.5); and (c) §6 L110 requires a *"validated local speaker gate"* when `speakerOnly` is on, without specifying whether it scores the captured PCM buffer or live frames (and how cold-start speaker confidence is handled).  
   - **Settling evidence:** Fix §3's per-stratum bar, remove stale `Fill` references, and specify the exact `speakerOnly` scoring input in §6.

4. **N#6 (Session cost model) — CONCEDE unverified price figures; ACCEPT v2 fix [MINOR].**  
   - **Concede:** My R1 Vercel Pro "$20/month" and Option B "$0.15–$0.50+/session" figures were unverified priors.
   - **v2 audit:** V2 §5 fixes retry arithmetic (`ceil(30/0.65) = 47`), 15 s rounding sensitivity, separate token accounting, remote-TTS comparison, and fail-closed atomic reservations cleanly. Minor operational note: retaining worst-case reservations on unknown upstream timeouts until manual billing reconciliation (§5 L102) is fail-safe against overspend, though repeated timeouts could exhaust the $0.10 session cap early—acceptable for a trial.

5. **N#10 (Offline fallback & static coupling) — CONCEDE Service Worker overstatement; ACCEPT v2 fix [MINOR].**  
   - **Concede:** `vercel.json` L36–37 serves `/vendor/(.*)` with `Cache-Control: public, max-age=31536000, immutable`, so lack of a Service Worker does not *prove* every offline reload fails—only that offline persistence is unguaranteed and evictable.
   - **v2 audit:** V2 §10 cleanly adds the 2-failure manual-reset circuit breaker, offline rehearsal check, local proxy fixtures, and server-side kill switch.

6. **N#12 (On-device Option C/C+ vs Cloud A) — CONCEDE unmeasured C+ latency/accuracy claims; HOLD benchmark fairness [SERIOUS].**  
   - **Concede:** My R1 ~0.4–0.6 s latency, "100% offline", and "dramatically improves" claims for C+ were unmeasured estimates, and a PTT-scoped C+ shares OD2's trigger dependency.
   - **Hold & v2 audit:** V2 adopts C for submission and adds C+ as a fair comparison arm, **but** §3's 10 mixed-language prompts still break single-model Vosk structurally (see §3.1).

7. **N#13 (`AGENTS.md` amendment) — CONCEDE & AGREE with v2 split [MINOR].**  
   - V2 splits the dense paragraph into focused bullets, discloses the proxy, recommends leaving `AGENTS.md` unchanged now, and rightly rejects disguising retention relaxation as vague approval wording. Only §11's temp-eval ZDR trap remains (§3.3).

8. **N#14 (Schema/UI/i18n/stamps) — CONCEDE on stamps; ACCEPT v2 fix [MINOR].**  
   - I agree with excluding `Square`/`Curve` until verified, requiring EN/VI fixed replies, and **not** expanding cloud scope to 13 Halloween stamps (keeping stamps local reinforces recommending C).

### Audit of `ACCEPT` fixes in v2 (`N#1`, `N#4`, `N#7`, `N#8`, `N#9`, `N#11`)

- **N#1, N#11:** Fully fixed by reversing the recommendation to C and gating any future work on OD1–OD5.
- **N#8:** Actually **improved** over my R1 proposal—rejecting transcripts > 120 chars or > 12 words (§6 L113) instead of truncating them into an executable fragment is strictly safer; I concede my R1 truncation suggestion.
- **N#4:** Core wire format (canonical 16 kHz mono PCM16 WAV ≤ 160,044 bytes) and atomic shared store are solid, but §8 misses `vercel.json`'s `form-action 'none'` / `no-referrer` constraints and single-use invite lockout risk (§3.7).
- **N#7:** Narrowing to 17 selections and adding the shell-inclusive epoch fixes the destructive and sync hazards; blocking `held` (cursor lock) warrants owner confirmation (§3.7).
- **N#9:** `spoken.setEnabled` reset bug and processor disclosure are fixed, but §9's *"owner-recorded fixed recordings"* creates a public voice-biometric leak (§3.6) and the `echoCancellation: false` TTS feedback paradox remains open (§3.2).

---

## 3. What the Whole Table Missed (Including New Problems Introduced by v2)

### 3.1 [SERIOUS — New problem in v2] §3's mixed-language stratum structurally rigs the `+15 pp` benefit gate against single-model Vosk
- **Location:** v2 §3 (L57–61); `apps/web/src/audio/asrVosk.ts` (L24–25, L57–60).
- **Problem:** V2 sets the "large benefit" bar at `≥ +15 pp` (`≥ 9/60` exact-intent wins over C/C+) across 25 EN + 25 VI + **10 mixed-language** prompts (`10/60 = 16.7%`). In `asrVosk.ts`, Vosk loads one monolingual small model at a time (`vosk-model-small-vn-0.4.tgz` OR `vosk-model-small-en-us-0.15.tgz`) and drops OOV words from its grammar. Cross-language tokens (`"chọn red"`, `"màu pink"`) are structurally OOV for single-model Vosk. Option A could therefore **tie C/C+ 100% on both monolingual EN and VI (zero accent gain)** and still clear `+15 pp` solely via the 10 mixed prompts! Conversely, if A sends the existing single `voiceLang` hint (§6 L115), the test mixes a language-hint policy decision with recognizer accuracy.
- **Settling evidence:** Update §3 to require A to clear the benefit margin on **monolingual prompts (EN and VI)** in addition to overall accuracy, and explicitly state whether C+ runs single-model or dual-model Vosk and whether A uses a fixed `voiceLang` hint or auto-detect on the mixed stratum.

### 3.2 [SERIOUS — Missed by the whole table; affects BOTH Cloud A and Local C] `echoCancellation: false` creates a TTS-into-mic self-triggering paradox
- **Location:** `.kiro/steering/tech.md` L9 (`echoCancellation/noiseSuppression/autoGainControl: false`); `apps/web/src/core/session.ts` L709–714; v2 §1 L17, §9 L201.
- **Problem:** Because browser AEC is disabled to preserve raw MFCC acoustics, playing spoken replies (`"Pencil selected; click to start"`, `"Đã chọn màu đỏ"`) over laptop speakers feeds directly into the live `AudioWorklet`. That acoustic loopback can (a) re-trigger local Vosk (`"Pencil"` → `spokenAct` → immediate `startPenDown` drawing) and (b) trigger MFCC/DTW taught sounds (`ah`/`ee`/`oo` → accidental PLACE/CLUTCH/CANCEL). Yet v2 §9 L201 states *"never silently mute every voice command for TTS"*. With `echoCancellation: false` on laptop speakers, you cannot simultaneously play spoken replies, leave local voice recognition unmuted, and guarantee zero self-triggered commands. Crucially, this hazard applies equally to **Option C's local fixed spoken guidance** (§1 L17), not only Cloud A.
- **Settling evidence:** A speaker-loopback test at normal laptop volume with `echoCancellation: false` measuring false Vosk and MFCC/DTW triggers during fixed replies, plus an explicit policy choice (require headphones for spoken replies, or approve brief non-destructive voice-event gating during playback while keeping eye/head safety controls active).

### 3.3 [SERIOUS — New problem in v2] §11's temporary evaluation exception is likely dead on arrival due to gating a private owner script on ZDR
- **Location:** v2 §11 (L219–221), §1 (OD1/OD4).
- **Problem:** V2 properly separates a temporary owner-only evaluation exception (expiring 2026-12-04 17:00 VN) from any permanent `AGENTS.md` rule. However, L219 still requires *"verifying no assistant-content retention"* **before** the owner can run a private local script testing 60 synthetic command words (`"red"`, `"circle"`, `"màu đỏ"`). If standard self-serve API accounts retain payloads temporarily for abuse monitoring and ZDR requires Enterprise approval, this precondition prevents the owner from running the 15-minute benchmark needed to settle OD1. Production user privacy and an owner's private synthetic self-test have different risk profiles.
- **Settling evidence:** Explicitly present the owner a clean split in OD1/OD4: keep verified zero content retention mandatory for **any deployed app integration**, while letting the owner decide whether verified non-training API terms are sufficient strictly for their own private 60-word benchmark script (or whether they require ZDR even for self-testing, in which case skip the eval).

### 3.4 [SERIOUS — Missed by the whole table] Raw non-AGC PCM16 (`autoGainControl: false`) risks quiet-speech underflow in cloud STT
- **Location:** `.kiro/steering/tech.md` L9; v2 §6 (L108–110).
- **Problem:** V2 commits to tapping the existing 16 kHz `AudioWorklet` without enabling browser AGC. For a quiet or motor-impaired speaker at normal laptop distance, unnormalized PCM16 can sit at -35 to -45 dBFS; cloud STT endpoints frequently treat very low-level clips as silence or hallucinate stock phrases. Normalizing gain deterministically on the **copied volatile upload buffer only** (after the local speech/energy gate passes) avoids touching live worklet/MFCC calibration while fixing SNR for cloud STT.
- **Settling evidence:** Measure peak/RMS dBFS of the owner's quiet speech from the worklet and compare cloud STT accuracy with vs. without deterministic normalization on the copied WAV buffer.

### 3.5 [MINOR — New contradiction in v2] `Fill` was removed in §7, but `fill/feel` stays in §3 positive prompts and §6 alias prose
- **Location:** v2 §3 L57 (`"red/rect, pink/ink, fill/feel"`), §6 L115 (`"feel→Fill"`), vs. §7 L142 (`Fill` excluded from `tool` enum).
- **Problem:** Because `Fill` is unsupported in v2's 17-selection allowlist, both `"fill"` and `"feel"` must now return `no_action` (`unsupported` / `unrecognized`) and belong in the 20 negative/adversarial prompts, not the 60 positive prompts.
- **Settling evidence:** Move `fill`/`feel` (alongside `erase`/`teach`) into the negative/adversarial stratum in §3 and drop the stale `feel→Fill` text from §6.

### 3.6 [MINOR — New problem in v2] Bundling *"owner-recorded fixed recordings"* conflicts with §9's voice-biometric disclosure
- **Location:** v2 §9 L186 (`"Your voice can identify you"`), L201 (`"Locally bundled owner-recorded fixed recordings"`).
- **Problem:** Committing the owner's own voice recordings into `apps/web/public/` publishes the owner's voice biometrics permanently on a public static host. Generating fixed EN/VI reply clips **offline via a local/open TTS engine at build time** solves missing browser `localService` voices without exposing the owner's voice.
- **Settling evidence:** Replace *"owner-recorded fixed recordings"* with *"offline-synthesized bundled fixed audio clips (or explicitly owner-consented recordings)"* in §9.

### 3.7 [MINOR — New gaps in v2] `vercel.json` CSP/Referrer constraints, single-use invite lockout, and `held`-state blocking
- **Location:** `vercel.json` L12 (`form-action 'none'`), L20 (`Referrer-Policy: no-referrer`); v2 §8 L172, §7 L158; `docs/INTERACTION-FROZEN.md` L13.
- **Problem:**
  1. `form-action 'none'` requires the §8 invite-exchange setup flow to use `fetch()` (not an HTML form), `no-referrer` disables `Referer` fallback, §8 does not state where the setup route lives given it is *"not a newly authorized frozen-app UI"*, and a strictly single-use invite with a session cookie locks out the owner after a browser crash/restart until a new Vercel secret is deployed.
  2. §7 L158 blocks `select_colour`/`select_width`/`select_tool` during `held` (cursor locked). Yet locking the cursor (`giữ`) to rest the head while changing colour/width is a natural hands-free workflow; blocking it silently may hurt usability.
- **Settling evidence:** Note `fetch()`-based isolated setup route + rotatable/bounded-reuse invite (still capped by the global $5 atomic budget) in §8, and confirm `held`-state eligibility with the owner in OD2/OD5.

---

## 4. Final Vote

### Vote on the Recommendation (On-Device Option C for Hackathon)
**STRONG APPROVE — Ship existing on-device Option C; defer cloud; leave `AGENTS.md` unchanged.**  
Narrowing v2's cloud allowlist from 32 intents down to 17 selections (removing erasers, `Fill`, `Square`, `Curve`, and all re-teaching) makes the cloud ROI even smaller than in v1, while OD2 (hands-free trigger + arbitration), OD4 (retention), unmeasured latency, and K5 (owner-only proxy invisible to judges) remain unresolved with < 60 hours to submission. One caution on Option C: **do not** add browser TTS replies to C before submission without first checking demo-machine `localService` voices and the `echoCancellation: false` feedback loop (§3.2).

### Vote on `DESIGN-cloud-voice.md` v2 (Design Record → v3)
**SHIP DESIGN RECORD AFTER LISTED CHANGES (do NOT ship any cloud implementation).**  
V2 is a major improvement—honest about latency, cost, scope reduction, and blockers—and is close to ready as the final v3 decision record once the minimal changes below are applied:

1. **[SERIOUS] Fix §3 mixed-language benchmark bias (§3.1):** Require Option A to beat C/C+ on the **monolingual EN and VI strata** (not only on the 60-prompt aggregate where 10 mixed prompts structurally defeat single-model Vosk), and specify `voiceLang` hint parity and `vercel.json` `regions` logging.
2. **[SERIOUS] Clarify the §11 temp-eval ZDR split (§3.3):** Separate production zero-retention (mandatory for any app integration) from the owner's explicit choice on whether their private 60-word synthetic script requires ZDR or may use verified non-training API terms.
3. **[SERIOUS] Document the `echoCancellation: false` TTS feedback paradox (§3.2):** Explicitly note in §§1 & 9 that disabled AEC (`tech.md` L9) risks self-triggering local Vosk (`spokenAct` Pencil pen-down) and MFCC/DTW commands on laptop speakers for **both** Cloud A and local Option C spoken replies, requiring headphones or tested playback-gating.
4. **[SERIOUS] Add upload-buffer normalization & `speakerOnly` scoring input in §6 (§3.4, §2 N#5):** Specify deterministic peak/RMS normalization on the copied volatile WAV buffer (post-gate, without altering live worklet/AGC) and clarify how `speakerOnly` scores the clip before upload.
5. **[MINOR] Clean up v2 contradictions (§3.5–3.7):** Move `fill`/`feel` out of §3 positive prompts and drop `feel→Fill` from §6; change *"owner-recorded fixed recordings"* in §9 to *"offline-synthesized bundled fixed audio clips"*; note `vercel.json` `form-action 'none'` / `no-referrer` and invite-lockout handling in §8; flag `held`-state selection eligibility for owner decision in §7/OD2.
