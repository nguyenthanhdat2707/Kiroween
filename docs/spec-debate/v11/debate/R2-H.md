# Round 2 Cross Debate — CRITIC-H (Gemini 4 Hydrogen High)

Subject: `docs/spec-debate/v11/DESIGN-cloud-voice.md` (v2), `docs/spec-debate/v11/debate/R1-reply.md`  
Cross-examined: `docs/spec-debate/v11/debate/R1-N.md` (`N#1`–`N#14`), `docs/spec-debate/v11/debate/R1-K.md` (`K1`–`K14`), `docs/spec-debate/v11/debate/R1-H.md` (`H#1`–`H#13`)  
Context verified against: `AGENTS.md`, `docs/INTERACTION-FROZEN.md`, `.kiro/steering/{product,tech}.md`, `apps/web/src/{app.ts,core/session.ts,audio/asrVosk.ts,model/voiceIntent.ts,draw/model/state.ts,draw/model/operations.ts,draw/model/voiceShapes.ts,draw/model/fillEngine.ts}`.

---

## 1. Cross-Examination of Other Critics (All BLOCKER / SERIOUS Points)

### A. CRITIC-N (`R1-N.md`: `N#1`–`N#12`)

- **`N#1` [BLOCKER] — PTT trigger is hands-free-infeasible and punted out of the design:** **AGREE.**  
  Matches `H#1` and `docs/INTERACTION-FROZEN.md` L10–15: every hands-free click is discrete (0.5 s eye hold or ~1 s dwell), so hold-to-talk excludes the target user (`.kiro/steering/product.md` L8), while a toggle adds endpointing or a second click delay. V2 accepts this as `OD2` (`§1`).  
  *Settling evidence:* An owner-signed `INTERACTION-FROZEN.md` decision specifying start, stop, cancel, and status placement with timed hands-free traces.

- **`N#2` [BLOCKER] — Latency budget (< 1.5 s) is unrealistic from Vietnam and omits major delay terms:** **AGREE with qualification; ADD (`SERIOUS` detail).**  
  Agree that v1's 1,450 ms budget omitted cold starts, endpointing, and VN→US WAN variance. **Disagree slightly** with stating warm p50 as `~1,520 ms` as if already settled before pinning Vercel `regions` (`sin1` vs default `iad1`) or measuring the chosen provider. **ADD:** v2 `§4` L85 exposes a direct tension with `N#4`: N's own PCM16 WAV recommendation (`160,044 B` for 5 s) forces **1,280.352 ms** of raw serialization alone on a 1 Mbit/s uplink (vs. small Opus frames), meaning `N#4`'s anti-duration-spoofing wire format itself breaks `< 1.5 s` on weak uplinks.  
  *Settling evidence:* 30 warm + 10 cold paired timing runs from the owner's demo laptop and live network measuring `speechEnd → UI` and `speechEnd → firstAudible`.

- **`N#3` [BLOCKER] — Provider "no storage / zero retention" is likely unachievable on a standard API account:** **AGREE (with scope caveat).**  
  Agree that default API accounts typically cannot satisfy strict zero content retention without verified ZDR, making T6's no-storage requirement a hard blocker until proved. Accept `R1-reply.md` L27's narrowing that exact `"30 days"` / `"Enterprise only"` claims require dated primary-source verification rather than inference.  
  *Settling evidence:* Dated primary-source provider retention terms for the exact transcription model/endpoint plus Vercel log configuration evidence (`OD4`).

- **`N#4` [SERIOUS] — Key handling, proxy auth, stateless spend caps, and audio-bomb protection are underspecified:** **AGREE; DISAGREE on fallback cap remedy.**  
  Agree on single-use/session auth gaps, Vercel Hobby Deployment Protection limits, and PCM16 WAV header validation (`160,044 B` cap). **Disagree** with `N#4`'s fallback option (`R1-N.md` L74: *"provider hard monthly budget + best-effort per-instance rate limit"*): best-effort per-instance counters fail across concurrent cold-started lambdas, and provider account budgets can lag real-time bursts (`R1-reply.md` L57). V2 `§5`/`§8` rightly requires atomic shared quota reservation (`OD3`).  
  *Settling evidence:* Design/test of the shared atomic store (`OD3`) proving pre-call reservation blocks concurrent burst overspend above `$0.10/session` and `$5` total.

- **`N#5` [SERIOUS] — Non-native speaker accuracy claims ignore parser mismatch, code-switching, and `speakerOnly` bypass:** **AGREE; ADD codebase contradiction (`SERIOUS`).**  
  Agree on `voiceIntent.ts` prefix strictness, short-clip homophones, code-switching, and `speakerOnly` gating. **ADD:** Neither `N#5` nor v2 caught that `apps/web/src/model/voiceIntent.ts` L78 **already maps bare `'xanh'` to `'blue'`** (`"màu xanh"` → `'blue'`), directly contradicting v2 `§6` L115 (`'xanh'` alone is `ambiguous`). Leaving that unresolved biases any `C` vs `C+` vs `A` test.  
  *Settling evidence:* Paired 60-positive + 20-negative owner utterance evaluation (`§3`) with reconciled `'xanh'` semantics.

- **`N#6` [SERIOUS] — Session cost model omits retries, billing rounding, prompt tokens, and hosting plan costs:** **AGREE on omissions; ADD cap contradiction (`MINOR`).**  
  Agree that retries, minimum duration rounding (e.g., 15 s), prompt/output tokens, and hosting tier traps were missing in v1. **ADD:** V2 `§5` L98's own math (`47 × 15 s @ $0.02/min = $0.23500`) exceeds v2's `$0.10/session` ceiling by **2.35×** before tokens or KV/hosting costs, showing that `$0.10/session` cannot sustain 30 successful commands if minimum rounding applies.  
  *Settling evidence:* Primary-source billing-unit verification (per-second vs minimum increment vs token pricing) and atomic worst-case reserve math under `$5` total.

- **`N#7` [SERIOUS] — Intent schema & dispatch safety (`session.ts` guards, erasers, `teach` state hazards):** **AGREE.**  
  `N#7` (with `K8`) caught a genuine blind spot in `R1-H#10`: `EraseShape`/`ErasePen` arm destructive actions that fire on the next ordinary click, and `teach_one`/`teach_all` (`app.ts` L605–614, L748–753) can wipe progress or force a 9-command loop. Confirmed directly in `session.ts` L558–574 and `operations.ts` L120–122 that `nativeAction('select-tool')` lacks `stopped`/`Rest`/`Preview`/modal guards.  
  *Settling evidence:* Unit tests on the `§7` shell+session eligibility predicate + assistant epoch (`§7` L162) and exclusion of erasers/teaching until `OD5`.

- **`N#8` [SERIOUS] — Abuse and speech prompt-injection vectors are under-defended at the proxy and STT prompt layers:** **AGREE.**  
  Agree that multimodal transcription models conditioned by a `prompt` can emit verbose or unexpected valid command words on adversarial speech, and CORS does not stop `curl` wallet drain. V2 `§6`/`§8` incorporates the 120-char/12-word rejection, no-truncation, and authenticated atomic proxy bounds.  
  *Settling evidence:* Proxy unit/integration tests rejecting >120 chars / >12 words without truncation and rejecting unauthenticated/over-quota requests.

- **`N#9` [SERIOUS] — Privacy UX gaps: incomplete processor disclosure, Linux Chromium TTS breakage, and `spoken.setEnabled` noise-floor reset:** **AGREE.**  
  Confirming `spoken.ts` `FLOOR_WARMUP_MS = 1,500 ms` (`§2` L40) proves `setEnabled(false/true)` is a destructive recalibration reset, not a pause; omitting Vercel from consent was a real gap; Linux Chromium `localService` voice absence breaks spoken acceptance.  
  *Settling evidence:* Demo-machine `speechSynthesis.getVoices()` + audible playback check, and a non-destructive buffer/event-routing design (`§6` L111) benchmarked for recovery latency.

- **`N#10` [SERIOUS] — Offline fallback lacks a circuit breaker and ignores static-hosting / dev-workflow coupling:** **AGREE; DISAGREE on absolute Service-Worker certainty (`MINOR`).**  
  Agree strongly on the 2-failure circuit breaker (`§10` L206) and local dev/Playwright fixture isolation (`§10` L209). **Disagree** slightly with stating unconditionally that *"a hard reload while offline loses Words mode completely"* (`R1-N.md` L132): HTTP cache behavior can survive some offline reloads depending on browser cache headers/flags, though without a Service Worker it is unguaranteed (`R1-reply.md` L121).  
  *Settling evidence:* Airplane-mode warm-cache reload test on the demo browser + deterministic mock-proxy E2E test.

- **`N#11` [SERIOUS] — Hackathon demo risk is disproportionately high relative to the 2026-12-05 deadline:** **AGREE; ADD (`MINOR`).**  
  With the deadline at `2026-12-05 05:00` VN, resolving `OD1`–`OD5` plus building proxy/auth/KV/WAV/epoch/tests directly jeopardizes the core Halloween-card Resurrection demo. Note also (`R1-reply.md` L127) that any go/no-go cutoff (`4 hours`) is an owner decision, though practically speaking, cloud is non-viable for this submission.  
  *Settling evidence:* Owner sign-off on `OD1` (ship C for hackathon; defer cloud).

- **`N#12` [SERIOUS] — On-device-only (`Option C+`, upgraded) is likely better than Option A for this 32-intent scope:** **AGREE on verdict; DISAGREE on unverified C+ latency (`SERIOUS`).**  
  Agree that benchmarking A against an artificially handicapped C (`color red` vs `make it red`) is invalid and that C/C+ is structurally superior for a finite command set (even narrower now at 17 intents in v2 `§7`). **Disagree** with claiming `~0.4–0.6 s` or `~200–500 ms deterministic` for `C+` (`R1-N.md` L146): `FAST_QUIET_MS = 150 ms` / `FULL_QUIET_MS = 350 ms` (`spoken.ts`) measures quiet tail only, excluding real-mic Kaldi decode variance and Linux `speechSynthesis` startup delay (`R1-reply.md` L37).  
  *Settling evidence:* Paired latency and accuracy measurements of `C`, `C+` (with Vosk OOV/lexicon verification), and `A` on the owner's demo machine.

---

### B. CRITIC-K (`R1-K.md`: `K1`–`K9`, `K11`–`K13`)

*(Note: `K10` and `K14` are rated MINOR in `R1-K.md` and excluded from Section 1's BLOCKER/SERIOUS cross-exam; `K14` is noted under Section 2 where relevant to `R1-reply.md`.)*

- **`K1` [BLOCKER] — The push-to-talk trigger contradicts the user the product is for:** **AGREE.**  
  Directly aligns with `H#1`/`N#1`. However, **DISAGREE** slightly with `K1`'s secondary fallback (*"or declares that the assistant is a demo-only feature for able-handed users"*): `.kiro/steering/product.md` L8 defines the target user as people who cannot use their hands, and shipping a headline voice feature that only able-handed testers can trigger undercuts the Resurrection pitch. Better to defer cloud until an accessible `OD2` trigger exists—which v2 `§1` does.  
  *Settling evidence:* Owner `OD2` accessible trigger decision + timed hands-free validation trace.

- **`K2` [BLOCKER] — The benefit case is not made, and the likely benefit is near zero:** **AGREE on gating order; DISAGREE on blanket grammar-vs-LLM prior (`SERIOUS`).**  
  Agree that running the evaluation *before* any permanent `AGENTS.md` change (`K12`) and requiring a large margin (`≥ +15 pp`, `0` unintended actions) is essential. **Disagree** with asserting as a general prior that *"Closed-vocabulary recognition with a grammar-constrained local model is usually at least as robust as free transcription"* (`R1-K.md` L18): `vosk-model-small-en-us-0.15` and `vosk-model-small-vn-0.4` are tiny 32–40 MB acoustic models (`asrVosk.ts` L24–25) that can suffer severe acoustic mismatch on Vietnamese-accented English phonemes, where a large frontier acoustic/multimodal model could plausibly outperform them despite open decoding. That is precisely why empirical testing (`§3`)—not prior assumption—must settle it.  
  *Settling evidence:* Paired 60-prompt owner benchmark (`C` vs `C+` vs `A` using identical aliases and normalization).

- **`K3` [SERIOUS] — The latency budget has no slack and the stages are optimistic:** **AGREE on latency optimism; DISAGREE on dropping spoken-reply latency from the target (`SERIOUS`).**  
  Agree v1's 1,450 ms budget lacked slack and omitted cold starts, WAV upload weight, and TTS init delay. **Disagree** with `K3`'s remedy (*"permit visible result under 1.5 s, spoken reply not gated"*, `R1-K.md` L28): for a hands-free user focused on the drawing canvas rather than watching a status badge, silent or arbitrarily late audio confirmation degrades the core interaction (`T6` specifically requires spoken replies). I agree with `R1-reply.md` L23's rejection of that remedy.  
  *Settling evidence:* Separate p50/p95 measurements for `speechEnd → UI` and `speechEnd → firstAudible` on the demo laptop.

- **`K4` [SERIOUS] — Cost is unquantified and the cap is not enforceable as written:** **AGREE on diagnosis; DISAGREE on remedy (`SERIOUS`).**  
  Agree stateless Vercel Functions cannot enforce a `$0.10/session` cap without shared state, and cookies alone don't stop multi-session minting. **Disagree** with `K4`'s remedy (*"a stated global daily hard cap set at the provider account (billing limit), not in code"*): provider billing limits frequently suffer enforcement lag or soft-alert delays (`R1-reply.md` L57) and cannot stop rapid concurrent lambda bursts from overshooting `$5`. Atomic pre-call reservation in a shared store (`OD3`) is required if a hard ceiling is claimed.  
  *Settling evidence:* Verified provider billing-limit enforcement lag + atomic shared store reservation test (`§5`/`§8`).

- **`K5` [SERIOUS] — Key handling and the proxy are underspecified, and "protected demo session" breaks judging:** **AGREE on v1 ambiguity; DISAGREE on judge-visibility premise (`SERIOUS`).**  
  Agree v1 failed to specify token issuance, key scoping, revocation, and origin checks beyond CORS. **Disagree** with `K5`'s dilemma (`R1-K.md` L35) that an owner-only proxy makes the feature *"worthless for the submission"* unless opened to public judges: public judges evaluate the complete local app (Option C, the primary Resurrection engine in `product.md`), whereas unauthenticated public proxy access to a paid OpenAI key is an unacceptable abuse risk. V2 `§8` L176 resolves this cleanly by scoping any cloud trial strictly to the owner while judges use the static local app.  
  *Settling evidence:* Documented owner invite-to-cookie flow (`§8`) and verification that static public builds compile with cloud disabled and route omitted (`§10`).

- **`K6` [SERIOUS] — Privacy claims depend on retention that the design cannot guarantee, yet `AGENTS.md` text asserts it:** **AGREE.**  
  Fully aligned with `H#3`/`N#3`: asserting verified ZDR in `AGENTS.md` before checking primary-source endpoint eligibility and Vercel log behavior renders the rule self-contradictory. V2 `§11` rightly leaves `AGENTS.md` untouched.  
  *Settling evidence:* Dated primary-source provider retention terms + Vercel logging audit (`OD4`).

- **`K7` [SERIOUS] — Second audio path versus the existing 16 kHz worklet pipeline:** **AGREE on tap/arbitration; DISAGREE on browser audio processing (`MINOR`).**  
  Agree v1 omitted the capture tap, left WAV vs Opus open, and broke frozen behavior by muting `spoken` via `setEnabled`. **Disagree** with `K7`'s claim (`R1-K.md` L44) that cloud STT should want browser `echoCancellation`/`noiseSuppression`/`autoGainControl`: `tech.md` L9 keeps all three `false` on the `AudioContext` because WebRTC AGC/NS distorts spectral features needed by `vj-dsp` MFCCs and Vosk, and toggling them on the shared mic risks corrupting local recognition.  
  *Settling evidence:* Integration test proving existing-worklet PCM16 WAV tap + non-destructive local-command arbitration preserves the ~43 ms local frame loop and `floorDb`/`speechDb` calibration.

- **`K8` [SERIOUS] — Intent safety: the schema allows arming destructive tools and overwriting templates by speech:** **AGREE on erasers and `teach_*`; DISAGREE on `Fill` (`MINOR`).**  
  Agree `EraseShape`, `ErasePen`, and unguarded `teach_one`/`teach_all` create second-order destructive/profile-overwriting risks missed by `R1-H#10`. **Disagree** with lumping `Fill` (`Tô màu`) with erasers as destructive (`R1-K.md` L49): `Fill` adds reversible ink operations (`operations.ts`) and already has a `> 50%` leak warning requiring a second click within 4 s (`fillEngine.ts` L327, `INTERACTION-FROZEN.md` L29). Keeping `Fill` out of v2 is fine solely as a scope reduction (`OD5`), not because `Fill` is an irreversible eraser.  
  *Settling evidence:* Adversarial test suite (`erase`, `re-teach`, `teach all`, bystander speech) verifying zero unintended mutations under `§7`.

- **`K9` [SERIOUS] — Prompt injection and abuse description is inconsistent:** **AGREE on v1 inconsistency; DISAGREE with `"A has no LLM"` phrasing (`MINOR`).**  
  Agree v1 mixed Option A and Option B threat descriptions (`"constrained JSON"` vs `"no second LLM"`). **Disagree** with `K9`'s exact wording (`R1-K.md` L56: *"state explicitly 'A has no LLM'"*): candidate transcription models like `gpt-4o-mini-transcribe` *are* generative multimodal LLMs capable of instruction-following when given a `prompt` hint. V2 `§6` L112 (`"No separate LLM maps intent... The transcription model may itself be generative"`) is technically more accurate.  
  *Settling evidence:* Proxy contract test asserting plain-text response parsing, `textContent`-only rendering, and zero `prompt` secret injection.

- **`K11` [SERIOUS] — Non-native speaker accuracy is asserted by hypothesis only, and Vietnamese is the riskier case:** **AGREE; ADD (`MINOR`).**  
  Agree on Vietnamese tone risks, code-switching (`"chọn red"`), and the `xanh` green/blue ambiguity (`§6` L115). As added in `N#5`, note that existing `voiceIntent.ts` L78 currently resolves bare `'xanh'` to `'blue'`, so `§6` L115 changes existing local semantics if applied to `C+`. Also note that modern multilingual cloud STT typically substitutes *wrong* diacritics (`đỏ` → `đó`/`đô`) rather than stripping all diacritics cleanly.  
  *Settling evidence:* Owner-spoken paired confusion matrix covering 25 EN, 25 VI (including `xanh lá`/`xanh dương`/bare `xanh`), and 10 mixed prompts (`§3`).

- **`K12` [SERIOUS] — Measurement needs a network call that the current rule forbids:** **AGREE.**  
  Separating a short-lived, private owner-only evaluation exception (`§11`, expiring `2026-12-04 17:00` VN) from any permanent `AGENTS.md` amendment fixes v1's cart-before-the-horse rule order.  
  *Settling evidence:* Owner sign-off on `OD1`/`OD4` (retention verified before running any evaluation script).

- **`K13` [SERIOUS] — Hackathon demo risk:** **AGREE; note cutoff timing (`MINOR`).**  
  Agree completely on the 2026-12-05 demo risk, Resurrection narrative alignment (non-speech vowel joystick vs generic cloud STT), and hotel/venue Wi-Fi hazards. Note that `K13`'s proposed `2026-12-03` hard cutoff is effectively moot as of `2026-12-02 20:00` VN—v2's immediate reversal to C for submission is the cleaner decision.  
  *Settling evidence:* Rehearsed offline/local Halloween-card demo using Option C (`§10` L211).

---

## 2. Audit of Author Rejections / Partial Acceptances & Verification of v2 Fixes

Below is every point in `R1-reply.md` where the author issued **PARTLY** or **REJECT** (all H points plus relevant cross-cutting rejections), noting what I **concede**, what I **still hold**, and whether v2 actually fixes what `R1-reply.md` claims.

| Point | Author Disposition | H's Stance (Concede / Restate) | Does v2 Fix What Author Claimed? |
|---|---|---|---|
| **`H#2`** (Latency budget) | **PARTLY** (`R1-reply.md` L17–23) | **Concede** that R1-H's table values (`1,025/2,110 ms` warm, `2,700–3,900 ms` cold) were unmeasured estimates (explicitly labeled inferred/unknown in R1-H L35). **Restate/Hold** the structural impossibility claim with v2's own new arithmetic (`§4` L85): a 5 s 16 kHz PCM16 WAV (`160,044 B`) requires **1,280.352 ms** just to serialize on a 1 Mbit/s uplink, and under a discrete hands-free trigger (`§1` L27: ≥ 0.5 s eye hold or 300–500 ms VAD) plus two serial HTTPS hops and non-streaming STT, `< 1,500 ms` p95 from speech end to first audio remains structurally broken. *(Support author's rejection of `K3`'s TTS waiver.)* | **Yes.** V2 `§4` drops the deceptive `1,450 ms` pass table, marks latency `"unresolved, not budget-compliant"`, includes upload arithmetic, and preserves the separate spoken-reply p95 gate. |
| **`H#3`** (Retention / ZDR) | **PARTLY** (`R1-reply.md` L25–29) | **Concede** that universal `"30 days"` / `"Enterprise only"` / `"US-only"` claims and Vercel body-logging behavior lacked dated primary-source verification in-repo. **Restate/Hold** that `OD4` blocks not only deployment, but even the temporary `§11` evaluation exception (`§11` L219–221) before the `2026-12-04 17:00` expiry, leaving zero realistic runway before `2026-12-05`. | **Yes.** V2 `§§1, 8–9, 11` cleanly isolate `OD4`, separate content retention from quota metadata, and keep `AGENTS.md` unchanged. |
| **`H#12`** (Option C vs A) | **PARTLY** (`R1-reply.md` L31–37) | **Concede** all three overstatements: (1) `FAST_QUIET_MS = 150 ms` / `FULL_QUIET_MS = 350 ms` (`spoken.ts` L81–82) is quiet-tail delay, not total TTS-confirmed latency; (2) `93.6% / ~43 ms` (`product.md` L15) is the fake-mic vowel spike, not Vosk speech accuracy; (3) `"100% offline"` is false without pre-cached/bundled Vosk assets (`app.ts` L1663–1675). **Restate/Hold** the core thesis with stronger evidence: v2 narrows the cloud scope from 32 intents down to **17 selection intents** (`§7`), cutting cloud's value proposition nearly in half while keeping every blocker (`OD1`–`OD5`). | **Mostly yes, with a §3 test flaw.** V2 `§1` reverses the recommendation to C and `§3` sets a fair `C` vs `C+` vs `A` parity bar (`≥ +15 pp`, `≥ 90%`, `0` unintended actions). **However**, v2 `§3` L57 leaves `"fill/feel"` in positive confusables despite removing `Fill` in `§7` (see Section 3). |
| **`H#7`** (Session cost) | **PARTLY** (`R1-reply.md` L49–57) | **Concede** that R1-H's `5–15×` Realtime multiplier and `30–90 s` cap-burn interval were unverified estimates, and agree local TTS failure should fail spoken acceptance rather than auto-enable remote TTS. **Restate/Hold** the cap contradiction exposed by v2 `§5` L98 itself: `47 × 15 s min @ $0.02/min = $0.23500` (**2.35×** the `$0.10` cap) *before* tokens, proxy compute, or atomic KV calls—meaning `$0.10/session` cannot cover 30 successful actions under minimum-increment billing. | **Partly.** V2 `§5` honestly labels prices hypothetical and mandates fail-closed atomic reservation (`OD3`), but the `$0.10/session` ceiling vs `50 requests/session` limit remains internally inconsistent under worst-case reservation (Section 3). |
| **`H#10`** (Schema & injection safety) | **PARTLY** (`R1-reply.md` L65–69) | **Concede** cleanly that R1-H#10 understated second-order destructive risk in v1 (`EraseShape`/`ErasePen` arming + `teach_*` template overwrite). Agree with v2 `§6` phrasing (`no separate LLM maps intent`). | **Mostly yes.** V2 `§7` drops erasers and teaching, and `§9` isolates `asrLog`/`heardList`/`heardNotice`/DOM (`textContent` only). *(See Section 3 for a subtle `select_tool` / `selectDrawStyle` nuance.)* |
| **`H#5`** (Non-native accuracy & aliases) | **PARTLY** (`R1-reply.md` L73–79) | **Clarify / Concede:** R1-H#5 raised short-command confusables (`red/rect`, `fill/feel`, `pink/ink`), single-language switching, and missing normalization—it did **not** propose guessing `read→red`, `feel→Fill`, or stripping all Vietnamese diacritics; I **agree** with v2 `§6` rejecting those. **Restate/Hold** that v2 `§6` still leaves bare 1-word phrasing (`"red"`, `"move"`) undefined and introduces a direct contradiction with `voiceIntent.ts` L78 on bare `"xanh"` (Section 3). | **Incomplete.** V2 fixes `Pumpkin`/`Violet`/`Ink` and `speakerOnly` gating, but leaves bare-word eligibility vague and conflicts with `voiceIntent.ts` on `'xanh'`. |
| **`H#9`** (Offline fallback & replay) | **PARTLY** (`R1-reply.md` L115–121) | **Concede** both rejected remedies: automatic delayed replay of a stale cloud clip into Vosk risks acting after cursor/state changes, and `< 100 ms` detection of a blackholed `navigator.onLine === true` route cannot be promised. | **Yes.** V2 `§10` adds the 2-failure circuit breaker, immediate `!navigator.onLine` check, Vosk cache rehearsal, and server+client kill switch. |
| **`N#13 / K14`** (Retention wording) | **PARTLY** (`R1-reply.md` L141–147) | *(Checking author's rejection of `K14`)*: **Agree with Author.** Replacing verified no-retention with *"owner-approved retention terms"* would silently weaken T6 without an explicit requirement change (`§11` L231). | **Yes.** V2 `§11` keeps the conditional rule strict and unamended. |

*(Audit of `ACCEPT`ed fixes in v2: `H#6` epoch/shell predicate in `§7` L162, `H#8` consent/isolation in `§9` L186–189, and `H#13` 2,500 ms TTS watchdog + distinct `no_action.reason` values in `§7`/`§9` all accurately reflect the codebase hazards we cited.)*

---

## 3. What the Whole Table Missed (Including New Problems Introduced by v2)

### M#1 — [SERIOUS] V2 §3 Eval Plan Tests `Fill` (`fill/feel`) Even Though V2 §7 Removed `Fill`
- **Evidence (Confirmed):** V2 `§3` L57 directs the 60-prompt evaluation to *"Include short confusables (red/rect, pink/ink, fill/feel)"*. Yet v2 `§7` L160 explicitly removes `Fill` from the v2 allowlist (`Teaching, erasers, Fill, Square, Curve... Always unsupported`), whereas `voiceIntent.ts` L198 currently accepts `'fill'` / `'paint bucket'` in `C` (`INTERACTION-FROZEN.md` L29).
- **Consequence:** Under v2's rules, `"fill"` would be an `unsupported` refusal in `A` and `C+`, but a valid command in `C`—corrupting exact-intent scoring in `§3`!
- **Settling evidence:** Remove `fill/feel` from positive confusables in `§3` (or explicitly move `"fill"` into the 20 negative/unsupported refusal prompts and exclude it from `C` baseline positive scoring).

### M#2 — [SERIOUS] V2 §6 Contradicts `voiceIntent.ts` on Bare `'xanh'`, Leaves Bare 1-Word Commands Undefined, and Ignores `COLOUR_LABEL` Mismatch
- **Evidence (Confirmed):**
  1. V2 `§6` L115 states `"'xanh' alone is ambiguous; 'xanh lá' means green and 'xanh dương' means blue"`. However, `apps/web/src/model/voiceIntent.ts` L78 currently defines `'xanh': 'blue'` inside `COLOUR_NAMES`, so existing `C` accepts `"màu xanh"` as `blue`.
  2. V2 `§6` L114 lists phrase examples (`color red`, `make it red`, `màu đỏ`, `chọn red`) but **never states whether bare single-word commands** (`"red"`, `"blue"`, `"move"`, `"circle"`, `"free"`) are accepted in `A` and `C+`. Since bare single-word utterances are the exact UX difference vs `voiceIntent.ts` prefixes (`N#5`, `H#12`), leaving them unspecified makes `A` vs `C+` irreproducible—and makes `§6` L115's requirement for *"explicit colour context for `pumpkin`/`ink`"* ambiguous if bare `"pink"` is allowed while bare `"ink"` is blocked.
  3. `apps/web/src/draw/model/state.ts` L15–18 labels colours `Pumpkin`, `Violet`, `Ink`, `voiceShapes.ts` L34 maps `orange: 'Pumpkin'`, `purple: 'Violet'`, `black: 'Ink'`, whereas `app.ts` L130 (`COLOUR_LABEL`) labels `#EA580C` as `'Orange'` and `#1B1B1F` as `'Black'` (while keeping `'Violet'`).
- **Settling evidence:** Explicitly tabulate in `§6` whether bare 1-word colour/tool utterances are valid or refused in `A`/`C+`, decide whether `C+` keeps `voiceIntent.ts` L78 (`xanh` → `blue`) or `§6` (`xanh` → `ambiguous`), and align reply labels with `COLOUR_LABEL` / `INK_COLOURS`.

### M#3 — [SERIOUS] Acoustic Feedback Loop in *Option C* Local Spoken Guidance Due to `echoCancellation: false`
- **Evidence (Confirmed):** `.kiro/steering/tech.md` L9 mandates `echoCancellation/noiseSuppression/autoGainControl: false` on the 16 kHz `AudioWorklet`. Meanwhile, v2 `§1` L17 recommends Option C and proposes *"Local fixed spoken guidance"* as a separate local improvement, while `§9` L201 warns against feedback only for cloud `OD2` arbitration.
- **Consequence:** Because echo cancellation is off, **even Option C's local spoken replies** (e.g., `"Red selected"`, `"Pencil selected; click to start"`, `"Đã chọn màu đỏ"`) played over laptop speakers will re-enter the live microphone, distorting `spoken.ts` `floorDb`/`speechDb` estimates and risking self-triggered Vosk commands (`"đỏ"`, `"Bút chì"`, `"chốt"`).
- **Settling evidence:** Require either wired/headphone playback for local spoken guidance in Option C or a non-destructive speech-output echo-suppression gate (muting non-safety Vosk dispatch—without `spoken.setEnabled(false)`—during playback + brief tail) tested on real laptop speakers.

### M#4 — [SERIOUS] Always-Listening Multi-Word Natural Prefixes in `C+` Bypass `OD2` Entirely, and `C+` Lexicon OOVs Are Unchecked
- **Evidence (Confirmed):** V2 `§2` L49 assumes `C+` either risks accidental triggers if always-listening or shares `OD2`'s blocked PTT trigger if windowed. Meanwhile, `apps/web/src/audio/asrVosk.ts` L56–60 silently drops any phrase containing a word missing from the small Vosk `.tgz` lexicon (`OOV` already drops `recentre`, `px`, etc.).
- **Consequence:**
  1. The table missed that multi-word natural aliases (e.g., `"make it red"`, `"switch to circle"`, `"đổi sang màu đỏ"`) preserve the anti-chatter prefix safety of `voiceIntent.ts` L54–56 **inside always-listening Option C without any `OD2` PTT trigger at all**—further shrinking cloud's exclusive territory.
  2. Conversely, any `§3` `C+` benchmark that adds English/Vietnamese words without checking `vosk-model-small-en-us-0.15` / `vosk-model-small-vn-0.4` lexicons can fail silently via Kaldi OOV stripping (`asrVosk.ts` L60).
- **Settling evidence:** Inspect the Vosk `.tgz` word lists (`words.txt`) for all candidate `C+` phrases and test multi-word natural prefixes in always-listening `C` before concluding `C+` requires `OD2`.

### M#5 — [MINOR] Local Eval Script Acoustic Mismatch & Unreconciled §5 / §7 Edge Cases
- **Evidence (Confirmed):**
  1. **Eval mic-pipeline mismatch (`§3` L59 / `§11` L219):** An owner-run native script (Node/Python) typically receives OS/PulseAudio AGC/NS unless configured for raw capture, whereas in-app `C`/`C+` runs on browser `AudioWorklet` with `echoCancellation/noiseSuppression/autoGainControl: false` (`tech.md` L9). Comparing `A` on OS-filtered audio vs `C` on raw worklet audio invalidates the `§3` test.
  2. **Unreachable `50 requests/session` vs `$0.10/session` (`§5` L98, L102):** If atomic pre-request reservation locks the worst-case 5 s / 15 s-rounded cost (`$0.005` at `$0.02/min`), the `$0.10/session` cap trips at **20 requests**, making `50 requests/session` unreachable; also, unreconciled upstream timeouts (`"retains the reservation"`) can permanently exhaust the `$5` evaluation budget during flaky Wi-Fi testing.
  3. **Behavioural divergence on active-tool toggle & `Preview` preservation (`§7` L158 vs `app.ts` L2049 / `operations.ts` L124):** Clicking an already-armed toolbar tool in `app.ts` L2049 toggles to `'Move'`, whereas `nativeAction('select-tool')` (`session.ts` L572) stays armed; and `selectDrawStyle` (`operations.ts` L124) preserves `Preview` point A natively (`R9.6`), whereas v2 `§7` L158 forbids `select_colour`/`select_width` during `Preview`. (Blocking during `Preview` is safe, just narrower than native controls.)
- **Settling evidence:** Record test utterances through the browser `AudioWorklet` (`echoCancellation: false`) in volatile memory for offline/paired replay across `A`, `C`, and `C+`, and specify an automatic reconciliation TTL (e.g. after provider request timeout + clock skew) for stuck reservations.

---

## 4. Final Vote and Minimal Change List

### Vote
1. **On v2's core recommendation (ship existing on-device Option C for the 2026-12-05 hackathon; defer cloud; leave `AGENTS.md` and `INTERACTION-FROZEN.md` unchanged):** **STRONG APPROVE.** Option C is the only path compatible with the hands-free user, the frozen interaction table, the zero-backend architecture, and the submission deadline. **Do not ship cloud voice code or amend `AGENTS.md` for this hackathon.**
2. **On `DESIGN-cloud-voice.md` v2 (as the design record / conditional blueprint for future evaluation):** **Ship v2 after listed changes** (i.e., incorporate the minimal fixes below into v3 / `FINAL-summary.md` before closing the design debate).

### Minimal Change List for v3 / `FINAL-summary.md`
1. **Fix `§3` confusable list (`M#1`):** Remove `"fill/feel"` from positive selection confusables in `§3` (either move `"fill"` to negative/unsupported prompts and exclude it from `C` positive scoring, or note the `C` vs `A`/`C+` scope difference).
2. **Reconcile `'xanh'`, bare 1-word commands, and colour labels (`M#2`):** Resolve the contradiction between `voiceIntent.ts` L78 (`'xanh': 'blue'`) and v2 `§6` L115 (`'xanh'` = ambiguous), explicitly state whether bare 1-word colours/tools (`"red"`, `"move"`) are allowed in `A` and `C+`, and align EN/VI reply colour names with `COLOUR_LABEL` (`app.ts` L130) / `INK_COLOURS` (`state.ts` L15–18).
3. **Add `echoCancellation: false` acoustic-feedback guard to `§1` and `§9` (`M#3`):** State explicitly that *both* Option C local spoken guidance and any future cloud TTS require headphones or non-destructive output-gating (without `spoken.setEnabled(false)`).
4. **Harden `§3` evaluation fairness (`M#4`, `M#5`):** Require (a) lexicon/`OOV` verification against the actual Vosk `.tgz` models before benchmarking `C+`, (b) evaluating whether multi-word natural prefixes in always-listening `C+` work without `OD2`, and (c) capturing any paired `A`/`C`/`C+` test utterances with `echoCancellation/noiseSuppression/autoGainControl: false` matching `AudioWorklet`.
5. **Tighten `§5` reservation reconciliation (`M#5`):** Clarify that worst-case atomic reservation governs over the 50-request bound whenever `$0.10/session` is tighter, and specify a bounded reconciliation TTL for hung upstream requests so the `$5` pool is not permanently bricked.
