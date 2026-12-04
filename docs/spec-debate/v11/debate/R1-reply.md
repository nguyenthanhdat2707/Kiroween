# Author reply — Round 1, cloud voice debate

Date: 2026-12-02. Reviewed [R1-H](R1-H.md), [R1-N](R1-N.md) and [R1-K](R1-K.md) against v1 and the relevant repository evidence. The revised document is [DESIGN-cloud-voice.md v2](../DESIGN-cloud-voice.md); section numbers below refer to v2.

**Decision changed: recommend existing on-device C for the hackathon and defer cloud.** The cloud benefit is unmeasured, its target user has no specified accessible capture control, retention is unverified, and v1's latency allocation had only 50 ms margin. C+ is a possible future comparison arm, not implemented functionality or a guaranteed accuracy improvement. No cloud trial, implementation, policy amendment or interaction change is authorized by either document.

ACCEPT accepts the substantive objection and identifies the revision. PARTLY separates an accepted objection from an unsupported claim or rejected remedy. All numbered points are addressed below; overlapping issues retain every critic ID. Numbers are repository constants, arithmetic, explicitly attributed critic estimates or proposed evaluation criteria—not new measurements.

## Blockers and recommendation

### H#1 / N#1 / K1 — ACCEPT: inaccessible and unspecified PTT

V1's press-and-hold/release contract has no established implementation for the intended hands-free user. The frozen table provides discrete 0.5 s eye clicks and approximately 1 s dwell; neither supplies a microphone hold/release. A second eye click would add at least its 0.5 s hold after speech, before targeting/open-eye time. Naming PTT as a prerequisite does not resolve either accessibility or the capture/latency boundary.

**Changed: §§1, 4, 6, 9, 11.** OD2 explicitly blocks integration until the owner resolves accessible activation, termination, cancellation, local-command arbitration and status placement consistently with the freeze. No toggle, timed window, new toolbar button or repurposed eye gesture is proposed for implementation. A manually operated owner-only experiment can measure recognition, but cannot validate hands-free use. No freeze amendment is presumed authorized simply because T6 requests PTT.

### H#2 / N#2 / K3 — PARTLY: accept missing latency terms; reject unmeasured certainty and weakening the target

V1's 1,450 ms total left **50 ms / 3.3%** margin and omitted an accessible end-of-speech mechanism. Its allocations were not evidence of p95 compliance. The critics correctly identify transfer, cold start and local TTS as unresolved contributors, but their regional routing, provider timings and cold-start behavior were not measured here. Adding stage p95 values is not an end-to-end p95.

**Changed: §4 and measurement plan in §3.** Explicitly unmeasured stress scenarios now total **2,410 ms warm / 3,900 ms cold from speech end**, including hypothetical 300/500 ms endpointing; corresponding capture-end values are 2,110/3,400 ms. These demonstrate inadequate margin without claiming a measured failure rate. A maximum canonical WAV is 160,044 bytes; serialization alone is **1,280.352 ms at an assumed 1 Mbit/s uplink**. The upload term must not be double-counted when measuring network time.

**Rejected part of K3:** dropping spoken-reply latency would weaken the proposed acceptance interpretation merely to pass. V2 retains separate speech-end-to-visible and speech-end-to-first-audible p95 targets below 1,500 ms. Text fallback is a recovery, not a spoken-latency pass. A changed target needs an explicit owner decision. Proposed 30 warm/10 cold runs are an initial screen, with the limited cold-tail evidence disclosed.

### H#3 / N#3 / K6 — PARTLY: accept the retention blocker; reject unverified provider/account conclusions

No dated endpoint-specific retention evidence or account eligibility is available in this task. That alone prevents enablement under T6's no-storage requirement. “Not used for training” is insufficient. However, universal “30 days”, “Enterprise only”, US-only processing and definite inability to qualify before the deadline cannot be established from the supplied material. Invocation metadata also does not prove request bodies are logged.

**Changed: §§1, 8–9, 11.** OD4 requires actual endpoint/account, processor, region, retention-exception and logging evidence. Consent covers both proxy and transcription provider, voice identifiability, metadata, local microphone activity and the inability to recall delivered audio. Application content retention is separated from minimal authentication/quota metadata and existing local teaching storage. Keep the current rule unchanged; if no-retention processing cannot be verified, cloud stays disabled. An owner relaxation would be a distinct requirement change naming actual retention, not an implicit consequence of consent.

### H#12 / N#12 / K2 — PARTLY: accept the weak benefit case and fairer baseline; reject guaranteed local performance

V1's permission set contained **32 action variants**: 8 colours + 4 widths + 10 tools + 9 single teaching commands + teach-all. It did not gain cloud learning of arbitrary personal sounds or general drawing. Giving only A a relaxed alias table unfairly inflated its benefit. C is the better supported release choice for this product and deadline.

**Changed: §§1–3, 7.** Recommend C; compare any authorized A experiment with both current C and C+ using identical mapping, aliases and replies. C+ also needs actual grammar/lexicon support and authorization; its scoped capture would share OD2's trigger problem. Do not broaden always-listening aliases silently. Proposed benefit bar: **at least +15 percentage points** over the better local baseline, **at least 90%** exact-intent agreement, and **zero unintended actions**. On 60 positive prompts that means at least nine additional correct intents and at least 54 correct; add 20 negative/adversarial trials. This is an owner-specific screen, not general accuracy evidence.

**Rejected portions:** “strictly better” recognition, “100% offline”, guaranteed 150–350 ms or 200–500 ms end-to-end performance, and treating the **93.6% / approximately 43 ms vowel spike** as a Vosk speech benchmark. Grammar constraints and quiet thresholds do not establish those claims. Offline assets and real reply latency require measurement. Cloud could still win on the owner's speech; the evidence does not yet show that it does.

## Proxy, cost and abuse

### H#4 / N#4 / K5 — ACCEPT: define authentication, shared accounting and wire format

A stateless function counter or signed replayable token cannot enforce a deployment-wide spend ceiling across concurrent instances. “Protected demo session” did not explain provisioning or judge access. Compressed media also made a declared size insufficient to bound decoded audio duration.

**Changed: §§5–6, 8, 10.** The conditional architecture specifies a single-use owner invite exchanged for an opaque Secure/HttpOnly/SameSite=Strict cookie, server-side hashed session state, CSRF/Origin checks, authentication throttling and atomic shared quota reservations before forwarding. The invite/session cannot reset the global allowance. The store is acknowledged as new infrastructure under OD3, even without an SDK dependency. Validate canonical **16 kHz mono PCM16 WAV, maximum 160,044 bytes**, exact lengths, sample count and headers; reject compressed payloads and extra chunks.

Judges receive the working public local app; the cloud trial is deliberately owner-only and is not claimed as a public submission feature. Use a separate least-privilege provider credential and revoke it at evaluation expiry. No claim is made that an endpoint-scoped key or a particular Vercel protection tier is currently supported. A permanent public-cloud access design remains out of scope. The private script evaluation avoids deploying this infrastructure before benefit is known.

### H#7 / N#6 / K4 — PARTLY: accept cost omissions; reject soft limits as hard caps and unverified pricing ratios

The original sensitivity example was not a forecast but still underrepresented the retry/billing surface. A cap needs cross-instance enforcement and includes billable failures and uncertain upstream completion.

**Changed: §§5, 8.** An explicitly hypothetical 35% failure/refusal rate and 30 desired successes yields a planning count of **ceil(30/0.65) = 47 attempts**. At 3.5 s/attempt this is **2.7417 min**; a hypothetical 15 s minimum becomes **11.75 min**. At hypothetical $0.005/$0.02 per minute, audio totals are **$0.01371/$0.05483**, or **$0.05875/$0.23500** with that minimum. Hosting, quota-store charges and separately billable tokens remain additional. At an illustrative 150 input + 15 output tokens/request, account for 7,050 + 705 tokens if billed separately. A remote-TTS sensitivity is included: 1,410 characters at hypothetical $15/million adds $0.02115; remote TTS is excluded from the first trial.

The proposed controls are 50 requests/session, 5 s/request, one in flight/session, $0.10/session and $5 total evaluation exposure. These are owner decision limits, not guaranteed achieved cost. Atomically reserve verified worst-case cost before sending; fail closed if pricing or infrastructure exposure cannot be bounded. The 47-attempt figure is an expectation-based planning calculation, not a ceiling on attempts needed to achieve 30 successes.

**Rejected K4 remedy:** replacing session accounting with a provider daily/monthly “budget” does not establish a hard limit unless enforcement, lag and scope are verified. Use verified provider controls as additional protection, not the only assumed guarantee. Also reject H#7/N#6's unverified Realtime multiplier, exact exhaustion interval and current hosting-price claims as evidence. API TTS is not mandatory: unavailable local speech blocks the spoken feature rather than forcing an extra remote processor.

### N#8 — ACCEPT: strengthen transcript and endpoint boundaries

Prompted transcription can still produce an unintended valid enum; schema validation does not establish speaker intent. Non-browser callers also bypass CORS enforcement.

**Changed: §§6–8, 10.** No secret hints, tool schema or generated speech; omit hints initially or compare a fixed public hint. Reject overlong output, proposed at **120 Unicode characters or 12 whitespace-delimited words**, rather than truncating it into an executable fragment. Require exact whole-phrase mapping, independent state validation, authenticated atomic quota enforcement and adversarial trials. Use provider output bounds only when the verified API supports them; do not assume a particular `max_tokens` parameter exists. Raw transcripts never reach HTML or spoken replies.

### H#10 / K9 — PARTLY: accept clearer dataflow; reject schema-only safety and “no LLM” shorthand

The proxy returns transcription text. The browser constructs candidate JSON and its `no_action` reason. There is **no separate intent-mapping LLM**, but it would be misleading to assert that the transcription service itself contains no generative model. Prompt injection can still yield a wrong but valid selection.

**Changed: §§6–9.** Clarify the producer at each boundary, exact matching, fixed replies and exclusion of raw transcripts from the Heard HUD/logs/DOM. B is excluded from this increment; reopening it requires a separate design, not just adding server schema validation. H#10's assertion that the original allowlist was safe against destructive outcomes is too strong: an eraser can be armed before the next ordinary click, and teaching can replace templates. V2 removes those cloud paths rather than relying on schema shape alone.

## Recognition, capture and state safety

### H#5 / N#5 / K11 — PARTLY: accept missing language policy and tests; reject unsafe homophone/diacritic guessing

Closed local grammar versus open transcription is an empirical trade-off, particularly for short accented commands. Parser prefixes, mixed-language speech and UI colour labels need explicit treatment. “Only my voice” must not be silently bypassed.

**Changed: §§3, 6–7.** NFC/case/terminal-punctuation normalization, exact phrase aliases, contextual numeric-word mapping and explicit mixed-language test coverage replace vague alias expansion. Colour-context Pumpkin/Violet/Ink maps to orange/purple/black; bare Pumpkin is not assumed to mean a colour because it is also a stamp. Bare `xanh` is ambiguous; `xanh lá`/`xanh dương` distinguish green/blue. No generic filler stripping, read→red, feel→Fill or global Vietnamese diacritic removal. Unlisted diacritic-free strings are refused, not guessed. No new language-toggle interaction is introduced.

When speaker-only is enabled, require a validated local speaker check before upload; otherwise cloud is unavailable for that configuration. Energy gating is not identity verification. Proposed tests include 25 EN, 25 VI and 10 mixed positive prompts plus negative cases. We cannot claim accent superiority or code-switching success until measured.

### H#6 — ACCEPT: session guards and context revision are insufficient

Inspection confirms that native tool selection replaces the draw phase, while Settings/Teach flags live in the shell and do not reliably advance the session context. An already-open take is not protected merely by using `onTeachOne`.

**Changed: §7, with capture requirements in §6.** Define an eligibility predicate over both session and shell state at activation and immediately before synchronous dispatch. Add an assistant epoch advanced by shell panel, teaching, mic, calibration, session/drawing/hold and user-action transitions. Recheck after asynchronous preparation; stale replies and success speech are discarded, not queued for later eligibility. Explicitly require live Voice Studio, no draft/stroke/countdown/overlay/modal/teaching/calibration and no held/Rest/stopped state.

### N#7 / K8 — ACCEPT: arming and teaching can cause consequential follow-on changes

Selecting an eraser does not immediately delete, but a subsequent ordinary click can. Successful re-teaching can replace an existing template, and starting it during another take can discard progress. V1's selection-only framing did not account for those effects.

**Changed: §§1, 7, 11.** Remove EraseShape, ErasePen and Fill from the future cloud allowlist and defer **all cloud teaching mutations**, including teach-all. This avoids adding a new confirmation gesture or restore mechanism inside this task. The remaining trial is **17 selections**: 8 colours, 4 widths, 5 tools. Existing local teaching and tools remain unchanged.

This is a deliberate proposed reduction of T6 scope, openly assigned to **OD5**, not a claim that v2 fulfills cloud re-teaching. A later owner-approved confirmation/restore design and Teach-only eligibility would be needed before it returns. Even the narrowed allowlist is not proof against unintended valid selections; zero unintended actions remains an evaluation gate.

### K7 / N#9 — ACCEPT: choose the capture path, preserve recognition calibration and disclose processors

A second mic path is unnecessary for the bounded experiment. More importantly, `spoken.setEnabled` resets `floorDb`, `speechDb`, stream timing and segment state; its 1,500 ms warm-up cannot be dismissed as a harmless pause. Suppressing all local undo/rest commands would also alter frozen behavior.

**Changed: §§1, 6, 9.** Specify an existing-worklet tap and PCM WAV without changing AGC/noise settings or opening another stream. Require a future non-destructive buffer/event-routing mechanism and recovery/frame-latency evidence. Do **not** invent that mechanism here or claim the interaction conflict is solved: arbitration is explicitly part of OD2. Local safety actions must invalidate pending cloud work. Consent now distinguishes proxy/provider processing and language/request metadata. Verify local voices/audible output; locally bundled fixed recordings are a possible separate task, not an assumed installation or automatic remote fallback.

### K10 — ACCEPT: reject silence before paying/uploading

Silence and stationary noise can produce misleading transcription. A valid enum is not sufficient evidence that the owner spoke it.

**Changed: §§3, 6–7.** Add a pre-upload local speech/energy check and a `silence` refusal. Reuse documented local measurements; a cloud-specific threshold requires owner traces and quiet-speaker testing. No threshold value is invented and no existing gesture/teaching threshold is retuned. Speaker-only remains a distinct check, and both silence and bystander speech enter the negative test set.

## UX, fallback and demo scope

### H#8 — ACCEPT: local mic status, voice availability and data isolation need explicit treatment

Cloud-off does not mean the existing local microphone is off. A browser microphone icon cannot indicate upload state. A local voice may be unavailable; that is a measured platform question rather than a promise about Linux or Vietnamese support.

**Changed: §§1, 9–10.** Consent explicitly explains continuous local listening, separate cloud states, verified local playback and abort limitations. No frozen layout placement is invented; OD2 remains open. Cloud content is excluded from `asrLog`, `heardList`, `heardNotice`, export and profiles and cleared on disable/Stop/cancel. This is an isolation requirement, not an unsupported allegation that the existing project exporter currently persists those fields. No usable local audio means text recovery and failure of spoken acceptance, not silent remote TTS.

### H#9 / N#10 — PARTLY: accept lost-command/offline friction; reject automatic replay and guaranteed fast detection

A timed-out command may require repetition. A nominally connected browser may be behind a blackholed connection, and cached asset headers do not guarantee offline model availability after reload.

**Changed: §§6, 10.** Known-offline status blocks capture immediately; two consecutive network/timeout/5xx failures trip a manual-reset circuit breaker. Auth/budget/privacy failures disable immediately. Preload and rehearse needed Vosk languages; disclose when Words mode is unavailable and retain available native/taught controls. Document deterministic local proxy fixtures, static builds with cloud off, server-side disable and route removal; no AWS migration is introduced.

**Rejected H#9 remedy:** automatic local replay after failure risks duplicate/stale execution and interpretation under a different alias/arbitration context. Require an explicit repeat through existing controls. A sub-100 ms known-offline check is plausible as a design objective but cannot be promised for an unreachable proxy. Nor is absence of a Service Worker alone proof that every offline reload fails; test the actual cache path.

### H#11 / N#11 / K13 — ACCEPT: defer cloud rather than spend submission time resolving these prerequisites

The recorded deadline is **2026-12-05 05:00 Vietnam time**. An accessible capture decision, retention verification, proxy/access/quota infrastructure, capture arbitration, bilingual mapping, speech playback and tests compete with the existing drawing demo. No measured cloud gain offsets that scope today.

**Changed: §§1–3, 8, 10–11.** C is the submission recommendation now. A limited owner evaluation may inform future work; it is not a commitment to ship before an arbitrary four-hour or next-day cutoff. Judges receive the local app, not an inaccessible protected cloud dependency. The future kill switch acts server-side as well as client-side and revokes sessions/credentials; the unnumbered K “missing” rollback item is accepted here. A comparison is documented as future work unless actually performed—no measured demo benefit is claimed.

### H#13 — ACCEPT: concrete timing, aliases and refusal outcomes

Waiting forever for `speechSynthesis.onend` is unsafe, UI colour labels need explicit mapping, and a network outage should not use the same explanation as an open modal.

**Changed: §§6–7, 9.** Add a proposed **2,500 ms** playback watchdog with cancellation/text recovery, contextual Pumpkin/Violet/Ink aliases, and separate semantic refusal reasons versus operational network/budget outcomes. The fixed reply table distinguishes ineligible panels from unavailable cloud. Teaching is now deferred, so a timed-out prompt never automatically starts room-noise measurement or a take. The watchdog is recovery, not proof of physical audio cessation or spoken-latency compliance.

### N#14 — PARTLY: accept localization/display gaps; reject expanding cloud for stamps

V1 had no verified active-tool display for Square/Curve and only English example replies. These are real gaps, while adding all Halloween stamps would increase trial scope before benefit is demonstrated.

**Changed: §§7, 9–10.** Exclude Square/Curve until their UI behavior is verified; require EN/VI fixed outcome templates and give representative pairs using existing UI language. Stamps stay accessible through existing local controls and remain outside the cloud trial. The current Halloween-card demo therefore remains local; no cloud stamp coverage is claimed. A complete bilingual implementation table is still future work, not delivered code.

### N#13 / K14 — PARTLY: accept clearer policy wording and candidate status; reject weakening retention by phrasing

The old single paragraph mixed capture, retention, dependencies and AWS policy. An unverified model name or sensitivity price must not look like a verified deployment choice.

**Changed: §§2, 5, 9, 11.** Keep service categories as explicitly unverified candidates, mark every price as hypothetical, split the conditional permanent policy into focused bullets and disclose the proxy. The $0.10 figure is a proposed ceiling only. The recommended current policy is **no amendment**.

**Rejected part of K14:** substituting “retention terms approved by the owner” for verified no-retention processing silently changes T6's no-storage requirement. A real relaxation must explicitly name the changed requirement, actual period and exceptions. The conditional rule can remain unsatisfied while cloud stays disabled; it is not a statement that a compliant provider configuration already exists.

### K12 — ACCEPT: evaluate under a temporary exception, not a permanent rule change

Measuring cloud requires network authorization; it need not require approving a standing production exception first. V1 did not distinguish those decisions clearly enough.

**Changed: §§1, 3, 11.** Propose a private owner-only, aggregate-results evaluation with no app integration or public proxy, **expiring 2026-12-04 17:00 Asia/Ho_Chi_Minh**, a proposed verified **$5 exposure ceiling**, separate credential and revocation at completion/expiry. Provider retention must still be verified before this exception is used. This draft is not approved; no calls occurred. A script experiment can measure recognition benefit but cannot substitute for integrated accessibility or proxy latency evidence. Only favorable evidence could justify discussing the separate permanent rule.

## Retained strengths and outstanding decisions

All three critics credited the local/cloud trust separation. **ACCEPT and retain:** arbitrary teaching sounds/templates stay local; cloud text is untrusted; native selections require independent state checks; replies reflect applied outcomes; raw model prose never becomes application authority. V2 strengthens these boundaries while acknowledging that even an allowed intent can be the wrong intent.

Open owner decisions are OD1 (whether to run an evaluation), OD2 (accessible capture, arbitration and status placement), OD3 (backend/auth/shared quota infrastructure), OD4 (actual retention/platform evidence), and OD5 (the reduced scope and deferred teaching). The recommendation does not depend on resolving these before submission: use existing C. Round 2 should review the changed recommendation and explicit remaining gaps rather than assume a cloud implementation is ready.

## Completion and verification limits

The author deliverables are v2 and this complete point-by-point reply: **13 H points, 14 N points and 14 K points**, plus the unnumbered strengths/rollback concerns. No code, tests, policy, frozen interaction, dependency or deployment was edited. No provider/web call or account/credential inspection was performed. The mandated Orca completion message is local coordination, not an audio-data request.

Local document checks cover point coverage, JSON syntax, relative links and key arithmetic. The implementation gate is intentionally not run because this task permits only two document edits and no network calls; there is **no READY verdict**, provider-compliance result or performance measurement. Author drafting is complete; owner decisions, Round 2 and any authorized future experiment remain.
