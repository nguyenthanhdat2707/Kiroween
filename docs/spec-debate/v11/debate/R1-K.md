# R1-K — CRITIC-K (Kiro claude-sonnet-5.5), Round 1, on DESIGN-cloud-voice.md v1

Blind: I read only the brief, the design and INTERACTION-FROZEN.md. I did not read R1-H or R1-N. No network calls were made, so provider facts below are marked unverified.

Verdict in one line: do not amend the hard rule for this design. The benefit is unproven, the stated user cannot operate the trigger, and the only measurable gain (colour, width and tool selection) is already served on-device by Vosk and the existing UI.

## One thing the design got right

§Decision and §Repository evidence separate "arbitrary taught sounds stay local" from "cloud transcribes words". The cloud never sees teaching takes, MFCCs or profiles. It also says "benefit is unknown" and names C as the fallback and comparison baseline. That keeps the privacy exception small if the owner proceeds.

## Points

### K1. BLOCKER: the push-to-talk trigger contradicts the user the product is for
Design §Capture ("Frozen interaction prerequisite") admits "Press-and-hold may be unusable for the intended hands-free user" and leaves it unresolved. product.md says the user is someone who cannot use their hands, and INTERACTION-FROZEN.md forbids new gestures. Every request needs "a fresh, explicit button activation". So the feature has no valid activation path for its target user, and the design defers this to the owner. Without it, the feature works only for able-handed testers, which is exactly the population that does not need it.
Settles it: the owner names a concrete hands-free activation compatible with the freeze (not blink/dwell/lock reuse, which §Capture itself forbids), or declares that the assistant is a demo-only feature for able-handed users and says so in the UI and submission.

### K2. BLOCKER: the benefit case is not made, and the likely benefit is near zero
The assistant's whole permission set is 8 colours, 4 widths and 10 tools plus teaching (§Decision, §Intent schema). The design itself says `parseVoiceCommand` and Vosk already provide a closed bilingual grammar for this (§Repository evidence). The argument for cloud is therefore only "better accent robustness on a vocabulary of about 25 words". Closed-vocabulary recognition with a grammar-constrained local model is usually at least as robust as free transcription plus alias matching, because free transcription can output out-of-grammar words that then fail the alias table. The design supplies no data for the contrary claim (it says so: "No accuracy percentage is asserted").
Settles it: run the §Failures evidence plan *before* any policy change, but on Vosk with a tighter grammar versus A. If A does not beat C by a stated margin (suggest ≥ 15 points exact-intent agreement on the owner's accented phrases, with zero unintended actions), the exception is not justified. The design already has this gate as an acceptance target but makes it a post-authorization step. Reverse the order: the measurement needs the network, so the owner should authorize a time-boxed evaluation exception only (see K12) and decide on the permanent amendment after the numbers.

### K3. SERIOUS: the latency budget has no slack and the stages are optimistic
§Latency budget sums to 1,450 ms against a 1,500 ms target, leaving 50 ms margin, and these are allocations, not estimates. Issues:
- Provider transcription 850 ms: a non-streaming transcription call for a 3 s clip is plausible in the 500–1500 ms range for current hosted models (my prior, unverified). The allocation is near the middle, so p95 will exceed it.
- Browser → proxy → provider 250 ms plus proxy 50 ms: that is two hops with TLS. A Vercel Function cold start alone is commonly several hundred ms (unverified; measure). The design mentions cold starts as a risk but does not budget for them; the p95 target in §acceptance will fail on any cold request.
- Local TTS start 200 ms: `speechSynthesis` first utterance on Linux/Chromium often takes much longer because the voice engine initializes lazily, and the design admits `localService` voices may not exist.
- Upload time is missing as a separate item: a 5 s Opus/WebM clip is small, but if the capture is raw 16 kHz PCM from the existing AudioWorklet (see K7), 5 s is about 160 KB, which is slow on a weak uplink. Encoding to Opus adds more time than "finalize 50 ms" assumes.
A more honest budget: finalize/encode 80, upload+proxy+provider RTT 350, transcription 700–1200, parse/UI 30, TTS 200–600 → 1.4–2.3 s. The 1.5 s target is therefore likely missed at p50 for spoken reply and near-certainly at p95.
Settles it: measured release-to-visible and release-to-audio, p50/p95, warm and cold, from the demo laptop and demo network. The design should also permit "visible result under 1.5 s, spoken reply not gated" so a TTS delay does not fail the target.

### K4. SERIOUS: cost is unquantified and the cap is not enforceable as written
§Session cost model uses only hypothetical prices ($0.005 and $0.02 per minute), so the design provides no real number to compare with the "large benefit" the owner asked for. With 1.5 audio minutes, any plausible per-minute transcription price gives a fraction of a cent to a few cents per session, so cost itself is probably not the issue. The issue is the $0.10/session cap: a stateless Vercel Function cannot enforce a per-session cap without shared state (KV/DB), and the design bans content logs. A counter keyed by what? A session cookie is the only handle, and §Proxy says any cookie needs CSRF protection. Spend is global, not per session, and the hackathon exposure is a scripted loop against the endpoint.
Settles it: a stated global daily hard cap set at the provider account (billing limit), not in code, plus a per-IP or per-token request limit using platform rate-limiting. Replace "per session" with "per day per deployment".

### K5. SERIOUS: key handling and the proxy are underspecified, and "protected demo session" breaks judging
§Proxy says restrict the proxy "to the owner's protected demo session". Judges of a hackathon will open the public URL. Either (a) the feature is invisible to judges, which makes it worthless for the submission, or (b) it is public, which contradicts the "unauthenticated public endpoint is not abuse protection" paragraph. Vercel Deployment Protection would block the whole app, not only the function. The design does not say how a judge or owner is authenticated, what the token is, how it is rotated, or what happens when the demo ends. It also does not say the provider key must be a restricted, spend-limited project key distinct from any other key, revoked after the hackathon. No origin check for non-browser callers is described beyond CORS, which §Proxy itself calls insufficient.
Settles it: a one-paragraph access design: short-lived signed demo token issued to the owner only, provider key scoped to the single endpoint with a billing limit, key revoked on 2026-12-06.

### K6. SERIOUS: privacy claims depend on retention that the design cannot guarantee, yet the AGENTS.md text asserts it
§Proxy says retention is "a release blocker", but the proposed hard-rule text (last section) requires "verified no-retention processing across the proxy and provider". For most hosted transcription APIs, zero data retention is an enterprise/eligibility-controlled setting and abuse-monitoring retention (commonly up to about 30 days) is the default (unverified; this is exactly what must be checked). Vercel also keeps function invocation logs and may log request metadata by default. If verification fails, the rule text becomes unsatisfiable and the cloud mode is permanently disabled, so the amendment would exist but never apply. The owner should not edit AGENTS.md before the facts are known.
Also the opt-in copy in §Proxy ("Your teaching samples stay on this device") is true but incomplete: it does not say that the voice of the user is biometric-ish data going to a US third party, or that abort cannot recall data (stated in §Capture 2 but not in the copy). A user who cannot use their hands cannot easily withdraw.
Settles it: written provider retention terms (primary source, dated) and a test showing Vercel logs contain no body. If either fails, the correct outcome is "do not ship cloud".

### K7. SERIOUS: second audio path versus the existing 16 kHz worklet pipeline
§Capture says "capture only that activation's interval into volatile memory" but not how. tech.md states capture is an AudioWorklet at `AudioContext({sampleRate:16000})` with echoCancellation, noiseSuppression and autoGainControl off. A cloud transcription model usually performs better with browser processing or at least a standard format. Options are: tap the existing worklet (raw, no AGC, quiet, needs WAV/Opus encoding, no new dependency) or open a second `getUserMedia`/`MediaRecorder` (a second mic stream, may change device sharing and the latency of the main loop). The design chooses neither, and §Capture 3 ("suspend and clear pending local recognition ... without changing hold, Rest or gesture meanings") touches the real-time path that the frozen interaction and the 43 ms latency baseline depend on. Muting the local recogniser during PTT also means that during cloud capture the user's head/voice drawing commands such as `oo` undo are suppressed; that is a behaviour change on a frozen interaction.
Settles it: a short design addendum stating the tap point, the encoding (WAV vs Opus), and an integration test that proves local frame rate and latency are unchanged during capture.

### K8. SERIOUS: intent safety, the schema allows arming destructive tools and overwriting templates by speech
§Decision says the assistant "must not draw, click, undo, export, delete a profile". But the schema includes:
- `select_tool` with `EraseShape` and `ErasePen`, and `Fill`. Selection alone does not erase, but it arms a tool, and with the frozen interaction a following place gesture or a stray dwell/click then erases. A misrecognised "free" → "erase" is a plausible accent error (the design's own confusable-word concern). Recommend excluding the erase tools and Fill from the cloud allowlist, or requiring a local confirm.
- `teach_one` and `teach_all`: re-teaching replaces the stored template after a successful take (§Re-teaching). A misheard "teach" request, or a TV or bystander speaking in the room, can start a guided flow that overwrites a taught sound the user spent time calibrating, and the old template is replaced "until successful local completion", i.e. replacement is automatic. Speech can therefore trigger an effectively destructive change to the profile that §Decision says is out of scope ("delete a profile"). Require a second local confirmation (a button, with the text of what will be replaced), or keep a one-step restore of the previous template.
- No requirement says the Teach panel is the only trigger context, which is stated in prose in §Capture 5 but not in the schema. A validator rule list (state eligibility per intent) should live next to the schema.
Settles it: an adversarial phrase test list including "erase", "re-teach", "teach all", unrelated TV speech, other speakers; zero unintended actions required.

### K9. SERIOUS: prompt injection and abuse description is inconsistent
For option A the design says "do not insert a second general-purpose language model" and maps via the parser and an alias table. Then §Intent schema says "Transcripts and model responses are untrusted input, including instructions to ignore the schema or reveal keys", and the schema is called a "constrained JSON" returned by the proxy ("Proxy returns transcription"). It is unclear whether any LLM produces the JSON. If none does, there is no prompt injection surface beyond the transcription model's optional `prompt` vocabulary hint (§Options A), and the schema's `no_action.reason` has no producer. If an LLM does (option B), the injection surface exists and the "validator" is the only barrier. The design should pick one. Also the vocabulary hint passed to the transcription call is a minor injection/bias channel (hallucinating the hint words on silence is a known failure mode of Whisper-family models with prompts; unverified for this model). Silence or noise may thus produce "red" and select a colour, which is why K10 matters.
Settles it: state explicitly "A has no LLM; JSON is built locally"; then §Intent schema is a local type, not a transport, and the proxy returns plain text only.

### K10. MINOR: hallucination on silence and non-speech
Transcription models can output stock phrases on silence or noise. Add: a local voice-activity or minimum-energy check before upload (also saves money and avoids sending silence), and treat any transcript when local energy is below a threshold as `no_action`. Settles with a silence test in §Failures evidence plan, which already lists "silence" but without the energy gate.

### K11. SERIOUS: non-native speaker accuracy is asserted by hypothesis only, and Vietnamese is the riskier case
§Options A says "may help accented requests" for English and Vietnamese. Tonal Vietnamese colour and tool names (e.g. "đỏ", "đen", "tô màu") differ by tone, and a transcription may normalise or drop diacritics, so the alias table must handle diacritic-free output and near-homophones ("xanh" blue vs green: "xanh dương" vs "xanh lá"). The schema has "green" and "blue" separately and the transcription of bare "xanh" is ambiguous in Vietnamese; the design's rule "reject ambiguous" is right but there is no list. Also forcing one language per request (explicit selection) is a UI burden on the target user and mixed-language requests ("chọn red") are normal for a Vietnamese speaker.
Settles it: the owner's own recorded test set (the design proposes this); I would require at least 10 phrases per language including "xanh", diacritic-less output and code-switched phrases.

### K12. SERIOUS: measurement needs a network call that the current rule forbids
§Failures says the evaluation is "after policy authorization". So the decision sequence is: amend the rule, then measure, then maybe discover the benefit is small. That is the wrong order for a rule the owner wants amended only if "benefit is large". The cheaper path is a time-boxed, owner-run evaluation exception limited to the owner's own recorded phrases, not a standing amendment.
Settles it: split the AGENTS.md change into (1) a temporary evaluation allowance limited to the owner's own test utterances through a local script, expiring on a date, and (2) the permanent assistant rule only after the numbers.

### K13. SERIOUS: hackathon demo risk
Deadline is 2026-12-05 05:00 VN; today is 2026-12-02. Work needed: proxy, token auth, spend cap, capture tap, encoding, alias tables in two languages, UI states (five), TTS fallback, privacy copy, tests, plus the owner's retention verification and an accessibility decision (K1). The design itself says "optional enhancement, not a critical path". Every hour spent here is taken from the working core demo (calibration, drawing, Fitts). Also a judge on a hotel network, a quota error, or a cold start during the live demo shows a spinner, which is worse than not having it. Resurrection judging also weights fidelity to the original Vocal Joystick (non-speech vowel sounds); a cloud speech-to-text assistant moves the story toward a generic voice assistant and a data-leaving app, against the pitch "no clinical claims, no backend".
Settles it: ship nothing cloud-related in the submission unless K1, K2 and K6 are resolved by 2026-12-03; otherwise show the design and the measured comparison as a documented future option.

### K14. MINOR: wording and consistency
- §Decision calls `gpt-4o-mini-transcribe` a candidate but §Options B names `gpt-realtime`; both unverified. Fine, but the final text should name verified models with a date or none.
- The AGENTS.md amendment text bundles "no new runtime dependency ... no AWS services" from the old rule; fine, but it says "verified no-retention processing across the proxy and provider", which no one can currently verify (K6). Use "retention terms recorded in docs/evidence and approved by the owner".
- The $0.10 cap sits beside hypothetical prices, which may read as a forecast.

## Is the on-device-only option actually better?
For this product, yes, probably, for three reasons. (1) It is the only option usable by the target user without a new trigger (K1). (2) It keeps the project's distinctive claim (no audio leaves the device; the prior evidence is 93.6% on-device accuracy and ~43 ms latency) that the product statement and the Resurrection story rest on. (3) For a ~25-word closed vocabulary it is not obviously worse in accuracy (K2) and is certainly better in latency and offline behaviour. Where cloud could win is open-vocabulary phrasing ("make it a bit thicker"), which the schema deliberately forbids. The design thus pays the privacy and complexity cost while excluding the cases where cloud would add value. The better local investments are: grammar-constrained Vosk decoding for the 25-word set, a local-TTS prompt layer (option C already proposes this, and it delivers the "spoken guidance" benefit without any cloud), and the teaching UX.

## What is missing
- A decision on K1 (hands-free trigger); everything else depends on it.
- Per-intent state-eligibility table next to the schema (K8).
- Capture tap and encoding (K7).
- Deployment-level access control for judges (K5).
- Evaluation-only exception before a permanent rule change (K12).
- A rollback/kill switch: a build-time flag that removes the feature and the proxy route, so a late discovery (retention, cost) can be shut off before submission.

## Minimum changes for me to support shipping
1. Resolve K1 with a hands-free, freeze-compatible trigger, or scope the feature as able-handed-only and say so.
2. Evaluation-only exception first; measure A versus Vosk-grammar C on the owner's phrases (K2, K12).
3. Remove `EraseShape`, `ErasePen`, `Fill` from the allowlist; add local confirm or one-step restore for `teach_*` (K8).
4. Written provider and Vercel retention evidence, dated, before editing AGENTS.md (K6).
5. State that A has no LLM and the proxy returns plain text only (K9).
6. Replace per-session cap with a provider-side billing limit and a rate limit; define judge/owner access (K4, K5).
7. Rebudget latency with cold-start and encoding, and do not gate the target on spoken reply (K3).
8. Add a build-time kill switch (missing list).
