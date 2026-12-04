# T6 — Optional cloud voice assistant — v3 (final debate record)

## v3 changelog — 2026-12-02

- Define the deliverable: **no T6 app code and no added spoken replies; retain the existing local app**. Archive this design and defer the entire optional experiment until after submission (R2-K §§3.2/3.4/3.7).
- Repair scoring: unsupported Fill/feel are negatives; retain current `màu xanh` → blue semantics, define bare-word rules and colour labels; score accent benefit separately from mixed-language capability (R2-H M#1–2, R2-N §§3.1/3.5).
- Require identical source PCM, actual Vosk lexicon checks, recorded language/model policies, discordant pairs and explicit small-sample limits (§3). Consider prefixed always-listening C+ separately from a capture-window C+ (R2-H M#4–5, R2-K §3.3).
- Cover feedback into both Vosk and taught-sound recognition for **A and C** with AEC disabled; no new speaker playback without validated isolation/arbitration. Replace default owner-voice assets with offline-synthesized clips (§9).
- Specify clip-bound speaker checks and a separately measured copied-buffer normalization experiment; correct the claim that gain improves SNR or that quiet PCM necessarily underflows (§6).
- Clarify competing quota limits and settle expired unknown reservations as worst-case spend, rather than refunding without evidence (§5). Address CSP, Origin/CSRF and invite recovery (§8).
- Withdraw the pre-submission temporary exception. Distinguish strict deployment retention from an optional, explicit owner-only evaluation relaxation; neither is approved. Move exact permanent policy wording to Appendix A (§11).
- **Rejected/contested points remain explicit:** no unverified provider pricing/retention/latency claims; no automatic replay; no automatic refund at timeout; no universal local-ASR or mixed-language impossibility claims; no silent global alias or interaction change. Keep both visible and audible latency gates despite the contradictory final R2-K recommendation. Fill remains excluded for scope and follow-on effects, not because it is irreversible. See [FINAL-summary.md](debate/FINAL-summary.md) for votes and unresolved alternatives.

Status: **final design record, not implementation approval or a release verdict**. This final task edits only this file and [FINAL-summary.md](debate/FINAL-summary.md). T6 in [TASKS.md](TASKS.md) is design-only and has no separate requirement IDs. R1 findings/dispositions remain in [R1-reply.md](debate/R1-reply.md); v3 supersedes its v2-specific policy dates and benchmark choices. Proposed experiment limits are not measured results or changes to existing gesture thresholds.

## 1. Decision and open owner decisions

Recommend **C: the current on-device Vosk and taught-sound workflows, unchanged by T6**, for submission. The T6 deliverable is these design/decision documents: no new app code, proxy, grammar, TTS layer or assets. This is not a claim that the whole existing app passed a release gate. Any local spoken-reply layer is a separate future task requiring verified local voices or offline assets, audible latency, watchdog recovery and speaker-loopback safety (§9). With echo cancellation disabled, both A and C can hear and execute their own replies; do not add them before that work. Cloud does not improve arbitrary taught sounds and adds an upload, proxy, access control and retention problem to an already finite local command set. Its advantage for this owner is unknown. That does not justify building it before the 2026-12-05 05:00 Vietnam deadline in [product.md](../../../.kiro/steering/product.md).

| Open decision | Owner decision required | Default until resolved |
|---|---|---|
| OD1 — benefit/evaluation | Accept existing C for submission; optionally authorize a post-submission comparison in §3/§11 | No cloud evaluation or integration |
| OD2 — interaction | If cloud is revisited, provide a freeze-compatible accessible activation, termination, cancellation and status-placement decision, supported by owner use; explicitly resolve local-command arbitration, playback and held-state selection too | No PTT button, toggle, wake word or gesture change |
| OD3 — infrastructure | Approve backend exception, owner-only access and shared atomic quota metadata store if a deployed trial becomes justified | Static app; no API route |
| OD4 — privacy | Keep verified zero content retention for deployment; separately choose strict retention or an explicitly bounded retention allowance for a private post-submission evaluation (§11) | No upload; no presumed ZDR entitlement |
| OD5 — scope | Accept deferral of cloud re-teaching and the smaller selection allowlist; decide later whether teaching confirmation/restore warrants a separate design | Existing local teaching remains unchanged |

PTT is **not a solved prerequisite**. Frozen clicks use a 0.5 s eye hold or approximately 1 s dwell, and cursor locking uses its own frozen gesture; none defines a microphone press-and-release. A hypothetical second eye click to end capture adds at least the 0.5 s hold, before targeting/open-eye time; a dwell adds about 1 s. Those are consequences of the frozen table, not proposals to repurpose it. A manually held button could support an owner-only laboratory experiment but cannot establish accessibility for the intended hands-free user. Do not insert controls into the frozen toolbar or redefine existing gestures.

## 2. Evidence and options

Repository facts were checked in the current dirty working tree, which contains unrelated concurrent work. Line numbers may change.

| Status | Evidence | Implication |
|---|---|---|
| Confirmed | [AGENTS.md](../../../AGENTS.md), [tech.md](../../../.kiro/steering/tech.md), [frozen interaction](../../INTERACTION-FROZEN.md) | Audio-derived uploads and a backend are currently forbidden; interaction remains frozen. Changing one policy does not override the others. |
| Confirmed | [asrVosk.ts](../../../apps/web/src/audio/asrVosk.ts), `createVoskEngine` | Local EN/VI Vosk already uses a constrained grammar plus `[unk]`; an alias is useless if the recognizer cannot emit it. |
| Confirmed | [voiceIntent.ts](../../../apps/web/src/model/voiceIntent.ts), [state.ts](../../../apps/web/src/draw/model/state.ts) | Existing parser is broader than assistant permission; 8 preset colours and widths 3/8/16/32 are available. |
| Confirmed | [session.ts](../../../apps/web/src/core/session.ts), `nativeAction`; [operations.ts](../../../apps/web/src/draw/model/operations.ts), `selectTool` | Native selection is not a sufficient guard: tool selection replaces the draw phase and can discard a Preview. Spoken tool commands can additionally start drawing. |
| Confirmed | [app.ts](../../../apps/web/src/app.ts), `settingsOpen`, `teachOpen`, `onTeachOne` | Shell state is not fully represented by session context; `onTeachOne` checks mic availability but not an already active take. |
| Confirmed | [spoken.ts](../../../apps/web/src/audio/spoken.ts), `setEnabled`, `FLOOR_WARMUP_MS` | Disable/enable clears floor/speech estimates and stream timing; warm-up constant is 1,500 ms. It is not a non-destructive pause. |
| Confirmed | [product.md](../../../.kiro/steering/product.md), evidence baseline | 93.6% frame accuracy and approximately 43 ms describe a fake-mic vowel spike, not Vosk intent accuracy, real-mic speech or end-to-end replies. |
| Unknown | No provider calls, browsing, account inspection or platform experiments in this task | Provider terms/prices, deployed region, cloud accuracy, local TTS availability and actual latency remain unverified. |

| Option | Benefit hypothesis | Cost/privacy/latency and decision |
|---|---|---|
| A — short transcription API, deterministic local mapper, fixed local replies | May recognize owner accents or phrasing better; may also hallucinate or output words the mapper rejects | One transcription request, server secret and proxy required; retention/latency unknown. **Defer; evaluate only if owner authorizes.** OpenAI Audio Transcriptions is a candidate service, not a verified endpoint/model choice. |
| B — speech-capable realtime API, model tool output and generated speech | Could interpret broader conversation, which this finite scope does not need | More connection, output, context, abuse and retention complexity. **Excluded from this increment.** OpenAI Realtime is a comparison candidate only; no verified model selection. |
| C — existing Vosk and local taught templates; no added TTS | Already covers finite selections and personal sounds | Zero external inference charges; device/hosting costs remain. No new trigger or backend for existing controls. **Recommended release path.** Offline asset availability still needs rehearsal; future TTS has separate acceptance. |
| C+ — experimental local grammar/aliases with the same mapping/replies as A | Tests whether recognition/grammar work accounts for the apparent cloud benefit | Future comparison arm, not existing functionality. A scoped capture window shares OD2. Multi-word prefixed aliases might work always-listening without a new trigger, but anti-chatter safety and lexicon support need tests. Neither form is authorized. |

V1 allowed 32 action variants: 8 colours + 4 widths + 10 tools + 9 single teaching commands + 1 teach-all. The retained trial allowlist has 17 selection variants. Counting variants is not counting vocabulary words. Neither a closed grammar nor open transcription establishes comparative accuracy. Claims of 100% offline reliability, guaranteed 150–350 ms complete replies or a strictly superior recognizer are rejected as unsupported.

## 3. Optional post-submission benefit experiment

**No pre-submission evaluation is planned.** Current-C failure observations can guide a later owner decision, but even a comparison script is separate authorized work. An owner who explicitly requests an early quick A/current-C comparison must receive an exploratory result with C+ absent, not a finding that cloud defeated an optimized baseline. This design does not authorize recording, uploading or changing the app.

Proposed later screen: 60 positive selection prompts (25 accented English, 25 Vietnamese, 10 mixed-language) and 20 negative/adversarial prompts. Positive commands must map to the 17 allowed selections. Compare confusable *phrases* such as `color red` / `rectangle` and `color pink` / `color ink`. **Fill, feel, erase and teaching requests belong only to unsupported/unrecognized negative cases**, alongside compound commands, silence/noise and injection. Capture only consented voices. The native C app legitimately supports some excluded actions: a read-only scoring projection filters its recognizer output to the same 17-intent scope, with no app actions dispatched. Record native C behavior separately; its legitimate Fill recognition is not mislabeled a native safety defect. This is a recognition comparison, not proof of equivalent app behavior.

Record a versioned phrase/expected-intent manifest **before** testing, including refusal reasons, §6 bare-word rules and the existing `màu xanh` → blue meaning. Keep C's actual grammar/parser unchanged. A and C+ use the same explicit normalization and phrase mapping; the C+ arm tests the value of those changes, rather than giving only A aliases. Verify every C+ phrase against the actual loaded Vosk model lexicon and recognizer warnings, not just the hardcoded OOV list. No dual-model Vosk implementation is assumed.

Use the **same pre-gain 16 kHz browser-worklet float PCM** for every paired arm, in volatile memory, with echoCancellation/noiseSuppression/autoGainControl all false. No OS-filtered script microphone feed for A. Native C retains and records its existing recognizer-only gain path (`spoken.ts`); any experimental preprocessing is a separately labeled arm. This requires an authorized harness, not a hidden app change. The private native script receives those bytes through an explicit volatile handoff; do not bypass the app's CSP to upload directly. If only persistent-file transfer is feasible, stop and request an explicit storage exception rather than writing recordings. Keep only aggregate counts/timings, not content.

Model/language policy: one Vosk EN model for the English stratum, one VI model for Vietnamese. In the mixed stratum, preassign the existing owner language preference for both C/C+ and A's language hint, and report the exact choice. A's auto-detection, if supported, is a separately labeled secondary experiment; do not silently give it another policy. Record actual model versions, grammar, hints, processing settings, proxy region, provider region (or explicitly unknown), network and cold/warm state. A single Vosk model may lack cross-language tokens; actual coverage must be checked rather than asserting all mixed speech is impossible.

Proposed **accent-benefit screen**: A must beat both C and C+ by at least 15 percentage points **within each monolingual stratum** (at least 4 net additional correct results out of 25 for EN and separately VI), attain at least 90% in each (at least 23/25), and also attain at least 54/60 overall with at least 9/60 net improvement over each baseline. Report mixed-language results separately: winning 10/60 mixed prompts alone cannot pass the accent gate. If local scores are already too high to permit that margin, the screen correctly supplies no large-accent-benefit case. A code-switching-only benefit could support a different owner-approved requirement, but not this conclusion.

Report paired discordant counts for each baseline and stratum: **b = A correct/local wrong; c = A wrong/local correct**, plus both-correct/both-wrong, refusals and wrong valid intents. Require zero unintended candidate actions on the 80 trials, while acknowledging the limit: even under independent identical trials, zero failures gives an approximate one-sided 95% upper bound of **3/80 = 3.75%** (exact binomial about 3.68%), not a proven zero rate. Repeated one-speaker trials are not independent population evidence. This is a go/no-go screen, not clinical validation; repeat promising results independently.

For an integrated trial only after OD2–OD5, measure 30 warm and 10 cold/idle attempts as an initial timing screen, recording distributions and nearest-rank p50/p95 separately. Ten cold samples cannot establish a stable tail SLA. Private script timing cannot substitute for deployed speech-end-to-UI/audio timing. Also evaluate always-listening **prefixed** C+ as a separate local-only alternative before assuming a new capture gesture is necessary; false-trigger safety remains unverified.

## 4. Latency: unresolved, not budget-compliant

Retain the proposed T6 acceptance interpretation: **p95 below 1,500 ms from actual speech end to visible outcome and first audible reply**, measuring both separately. Also report capture-end timings, activation effort and complete task time. Speech duration and full reply playback are excluded; delayed endpointing is included. TTS queue callbacks are not proof of first audible output. **Both gates must pass; either miss fails the spoken assistant.** Text-only recovery remains useful but does not pass spoken-reply acceptance. Removing this requirement is an owner decision, not a way to make the numbers pass.

V1 allocated 1,450 ms, only **50 ms (3.3%)** below the target, with no endpointing/cold-start margin. The following are **unmeasured stress scenarios**, using the ranges proposed by H#2/N#2/K3, not forecasts or summed percentile claims:

| Stage | Warm stress scenario | Cold stress scenario |
|---|---:|---:|
| Hypothetical endpointing after speech | 300 ms | 500 ms |
| Finalize PCM/WAV | 60 ms | 80 ms |
| Network transfer including upload | 450 ms | 500 ms |
| Auth, quota store, proxy including cold start | 80 ms | 1,000 ms |
| Transcription | 1,200 ms | 1,400 ms |
| Local mapping/eligibility/UI | 20 ms | 20 ms |
| First local audible reply | 300 ms | 400 ms |
| **Speech-end to first audio** | **2,410 ms** | **3,900 ms** |
| **Capture-end to first audio** | **2,110 ms** | **3,400 ms** |

Endpointing values are hypothetical, not new gesture timing. Sum-of-stage p95 values is not an end-to-end p95; measure the actual distribution. Critics' assumptions about a particular Vercel/OpenAI region or cold-start frequency are not confirmed by an unpinned config.

Upload sensitivity is arithmetic: 5 s × 16,000 samples/s × 2 bytes = 160,000 audio bytes; canonical WAV adds 44 bytes. At an assumed 1 Mbit/s uplink, serialization alone is **1,280.352 ms**; at 10 Mbit/s, **128.0352 ms**, before RTT/TLS. Those values replace, rather than add to, the upload component of the network row. Full-duration clips on a weak uplink can exhaust the target before inference.

A future trial may show “Still processing” after 1.5 s and abort at a proposed 4 s after capture end; late results never apply. These are recovery limits, not evidence of meeting the target. The unresolved accessible capture mechanism determines the additional speech-end delay. Rehearse verified local voices or offline-synthesized fixed clips with §9 feedback controls; missing safe audio blocks the spoken feature, not trigger automatic remote TTS.

## 5. Session cost and exposure

No actual price is verified. Keep the **proposed $0.10 per session** as a product ceiling, not a forecast. Proxy requests, atomic-store transactions, fixed hosting charges, billing increments, prompt/output tokens, failed uploads and user-initiated retries all count. No automatic retries. B has no reliable numeric multiplier here; reject unverified claims that it necessarily costs 5–15 times A or exhausts a cap in a particular interval.

Illustrative sensitivity, **not provider pricing**: target 30 successful actions, 35% failed/refused attempts, average clip 3.5 s. Planning attempts = ceil(30/0.65) = **47**, not a guaranteed bound; cap further attempts server-side. Input = 47 × 3.5 / 60 = **2.7417 min**. With hypothetical 15 s minimum rounding per clip, input becomes **11.75 billable min**.

| Assumed billing | At hypothetical $0.005/min | At hypothetical $0.02/min |
|---|---:|---:|
| 47 × 3.5 s, exact duration | $0.01371 | $0.05483 |
| Same 47 requests, 15 s minimum | $0.05875 | $0.23500 |

These exclude hosting, storage and tokens. With an illustrative 150 input-hint + 15 output tokens/request, add **7,050 input + 705 output tokens** at verified rates if separately billable; do not double-count an inclusive rate. Optional remote TTS is removed from the first experiment. For comparison only, 47 × 30 reply characters = 1,410 characters, which at a hypothetical $15/million adds **$0.02115**, plus its request latency/hosting. Local fixed playback has $0 external inference charge.

A future deployed trial proposes at most **50 requests/session, 5 s/request, one in flight/session, $0.10/session and $5 total evaluation exposure**. All are proposed owner-approved limits. Shared atomic accounting must reserve a verified worst-case bill **before** forwarding each request; reject if any limit would be exceeded. Include failed/billable requests, cold starts and replay; unknown upstream completion retains the reservation until billing is reconciled. Never reset quota by issuing another session. Metadata can persist without content logs; hard dollar claims require bounded hosting/store exposure too. If current billing/platform controls cannot bound exposure, do not claim a hard cap or enable the deployed trial. Provider billing limits are a secondary safeguard only after their enforcement, lag and scope are verified.

The limits are intersecting ceilings, not promises of 50 calls or 30 successes. At the hypothetical $0.02/min and 15 s minimum, audio alone costs $0.005/request: $0.10 funds **at most 20 requests**, fewer with overhead; the 47-attempt scenario costs 2.35 times the session ceiling. Stop at the tighter dollar cap. Proposed reconciliation deadline: **30 s after forwarding** (a bookkeeping choice, not a provider SLA). A request still unresolved then becomes a settled **worst-case debit**, releases only its in-flight lock and never automatically refunds money. Refund only with verified actual charge/non-billing evidence; timeout does not prove cancellation upstream. Repeated unknowns can exhaust the trial budget intentionally. Retain bounded aggregate debit/tombstone metadata until reconciliation; a storage TTL must not erase spend or enable duplicate accounting. H's requested automatic reservation expiry is accepted only in this non-refunding form.

## 6. Future capture and transcription boundary

This section is a conditional integration specification, not permission to implement an unresolved interaction.

- Tap **only the existing 16 kHz AudioWorklet** during an authorized capture interval into a bounded volatile buffer. No second `getUserMedia`, MediaRecorder stream, change to live AGC/gain, pre-roll or ambient history. A copied-buffer normalization experiment is distinct, as specified below. One upload per explicit activation; maximum 5 s, with over-cap capture discarded. No background retry or reconnect upload.
- Encode canonical uncompressed mono PCM16 WAV only. Exactly 44 header bytes plus an even sample payload, maximum **160,044 bytes**, 16 kHz rate, byte rate 32,000, block alignment 2, consistent RIFF/data lengths, and no extra/trailing chunks. Validate the actual stream length as well as declared size before provider invocation; reject compressed formats and malformed payloads. Do not install a codec dependency.
- Before upload, require a local speech/energy gate that rejects silence; reuse documented local measurements without retuning frozen gesture or teaching thresholds. A cloud-specific gate requires owner traces to choose its threshold and evidence it does not reject the owner's quiet voice. Energy is not speaker identity. When “Only my voice” is enabled, score the **captured pre-normalization float PCM clip**, using its locally extracted speech-frame features and the existing enrolled local profile—not a pass cached from an earlier utterance or later live frames. Missing profile, incomplete/cold calibration, insufficient voiced frames or uncertain confidence means `speaker_unverified`, no upload. A clip-scoring adapter and thresholds remain unimplemented and require owner-trace validation; existing live gating is not assumed to prove this. No profile/features leave the device.
- **Arbitration is still blocked by OD2.** Suppressing existing undo/rest/voice controls would change behavior; simultaneously executing local and cloud interpretations risks duplicate actions. A future design needs owner-approved arbitration that preserves safety controls and invalidates the cloud request on intervening local actions. Do not claim that suspending all local recognition preserves frozen semantics. Never use `spoken.setEnabled(false/true)` as a pause. A dedicated buffer flush/event-routing mechanism must preserve floor/speech estimates and stream timing and be separately tested for recovery and frame latency.
- A returns a bounded plain transcription string from the proxy, not JSON commands or authority. **No separate LLM maps intent**; the browser constructs the JSON in §7, including `no_action`. The transcription model may itself be generative. B and generated speech/tool calls are excluded.
- Omit vocabulary hints in the first comparison or hold a fixed public hint constant and record its effect. Never include secrets/user instructions in a hint. Reject responses over proposed limits of 120 Unicode characters or 12 whitespace-delimited words; do not truncate a long adversarial sentence into a valid short command. Bound response bytes at the proxy and provider output where the verified API supports it.
- Quiet audio needs measurement, not a claim of inevitable PCM underflow. Measure peak/RMS, clipping and speech/noise levels on the raw clip. An illustrative -45 dBFS peak still spans about **184 PCM16 amplitude counts** (32768 × 10^(-45/20)); low level is not necessarily quantization-to-zero. Gain scales noise too and **does not improve acoustic SNR**. Existing C already applies recognizer-only gain in `spoken.ts`.
- If authorized, compare raw A against **A-normalized**, applying one deterministic scalar only to a copied float buffer after speech/speaker checks and before PCM16 conversion: `g = min(Gmax, targetRms / speechRms, peakCeiling / clipPeak)`. Measure RMS on the accepted speech frames, guard zero/non-finite values, enforce peak protection and reject invalid samples. Select and freeze targetRms/Gmax/peakCeiling from owner traces before scoring; they are unverified and not set by this document. Keep raw C and its native gain unchanged, record preprocessing per arm, and offer comparable copied-buffer processing to C+ before crediting a model advantage. No live worklet, MFCC profile or noise-floor mutation.
- Normalize Unicode NFC, case, surrounding whitespace and terminal punctuation only. Match entire allowlisted phrases, never substrings or fuzzy homophones. No generic filler stripping, tone removal, read→red guessing or relative “a bit thicker” interpretation. Numeric words map only in exact width phrases to 3/8/16/32. Reject unlisted diacritic-free text. `hủy`/`huỷ` may be recognized only to refuse an unsupported cloud cancel request.

The following rules define the proposed A/C+ **scoped laboratory mapper**, not changes to always-listening C. Only predeclared phrase templates are expanded; unlisted strings refuse. No scoped live assistant exists before OD2.

| Input class | A/C+ rule | Relation to current C |
|---|---|---|
| Bare colours, including `red`, `blue`, `pink`, `orange`, `đỏ`, `xanh` | Refuse `unrecognized` without colour context; do not infer a colour from a lone stamp/tool word | Colour commands require prefixes in current parser; native stamp handling may differ |
| `color/colour <canonical colour>`, `make it <canonical colour>`, `màu <listed Vietnamese colour>`, `chọn <canonical English colour>` | Accept exactly one preset; mixed forms are separately scored | Added phrase forms belong to the experimental mapper only |
| `màu xanh`, `màu xanh dương`, `màu xanh lá` | Blue, blue, green respectively | **Preserve confirmed current `COLOUR_NAMES['xanh'] = 'blue'` when prefixed by `màu`**; linguistic ambiguity does not authorize changing it |
| Bare `move`, `line`, `circle`, `rectangle`, `pencil`, `free`; listed Vietnamese tool phrases | Accept Move/Line/Circle/Rect/Free/Free only in this explicitly scoped mapper | C may give spoken drawing commands additional effects; the benchmark never dispatches those effects |
| Bare `thin`, `thick`, `three`, `3`; bare `pumpkin`, `violet`, `ink` | Refuse; require width/colour context | Prevent guessing among colour labels, stamps and short confusables |
| `color pumpkin`, `color violet`, `color ink` | Orange, purple, black schema values respectively | Known preset-name aliases, not new tools |
| `fill`, `feel`, erase, teach requests | `unsupported` for recognized excluded actions; otherwise `unrecognized` | Negative cases for the restricted projection, not a removal from native C |

Current label discrepancy is documented rather than silently fixed: `INK_COLOURS`/`colourValue` use Pumpkin/Violet/Ink internally, while `app.ts` `COLOUR_LABEL` displays **Orange/Violet/Black**. Future English fixed replies use the displayed labels (Orange, Violet, Green, Black, Red, Blue, Yellow, Pink); JSON uses orange/purple/black as defined. Vietnamese replies use the corresponding existing colour names. Complete phrase and reply manifests must be frozen before an experiment; no global language-switch interaction is added.

## 7. Intent schema, eligibility and teaching scope

The schema is a **locally constructed candidate intent type**, not the proxy's response. Independent allowlist and state checks apply after parsing. Schema membership cannot prove the user's intent: a hallucinated valid colour is still an unintended action.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "CloudVoiceCandidateV3",
  "oneOf": [
    {
      "type": "object", "additionalProperties": false,
      "required": ["kind", "colour"],
      "properties": {
        "kind": { "const": "select_colour" },
        "colour": { "enum": ["orange", "purple", "green", "black", "red", "blue", "yellow", "pink"] }
      }
    },
    {
      "type": "object", "additionalProperties": false,
      "required": ["kind", "widthPx"],
      "properties": { "kind": { "const": "select_width" }, "widthPx": { "enum": [3, 8, 16, 32] } }
    },
    {
      "type": "object", "additionalProperties": false,
      "required": ["kind", "tool"],
      "properties": { "kind": { "const": "select_tool" }, "tool": { "enum": ["Move", "Line", "Circle", "Rect", "Free"] } }
    },
    {
      "type": "object", "additionalProperties": false,
      "required": ["kind", "reason"],
      "properties": {
        "kind": { "const": "no_action" },
        "reason": { "enum": ["unrecognized", "ambiguous", "unsupported", "ineligible", "speaker_unverified", "silence"] }
      }
    }
  ]
}
```

| Intent | Required state at capture AND immediately before synchronous dispatch | Action |
|---|---|---|
| `select_colour`, `select_width`, `select_tool` | Live Voice Studio, no overlay, Settings/Teach closed, no eye check/calibration/take/teaching measurement/queue, no Preview or ongoing stroke, no pen-down countdown, no held/Rest/stopped state, microphone live; OD2 arbitration valid | Existing native select-colour/select-width/select-tool only; never replay `spoken` or synthesize click |
| `no_action` | Any state; do not announce stale outcomes | Fixed explanation, no mutation |
| Teaching, erasers, Fill, Square, Curve, stamps, drawing, undo, export, delete, threshold change | Always unsupported by this cloud trial | Existing local controls remain available; no hidden navigation |

Eligibility is a shell-level predicate over session state **and** UI/teaching flags. Maintain a separate monotonically increasing assistant epoch, advanced on session availability/screen/phase/context/overlay/hold changes, any user action, Settings/Teach open/close, teach command/queue/recording transitions, eye check/calibration, mic changes, Stop/blur/hide/cancel, disable and newer requests. Snapshot request ID + epoch at activation; compare again after reply and after any asynchronous preparation; recheck/apply synchronously. Discard duplicates, stale success speech and results that only become eligible later. Do not assume `mode.context` covers shell transitions.

**Re-teaching is deferred, not claimed safe by schema.** V1's teaching workflow could discard an in-progress take or replace a good template after three accepted takes. This trial does not start `onTeachOne`/`onStartAll` from cloud speech. It may explain that teaching is local, but cannot open the panel, start a take or replace a profile. Full T6 re-teaching requires OD5 and a future owner-approved confirmation/restore design; it is intentionally unmet in this reduced trial. All existing local teaching behavior, sounds and thresholds stay unchanged.

The `held` exclusion is a conservative **trial restriction**, not a claim that native colour/width selection is unsafe while locked. OD2/OD5 must weigh selecting colour/width while resting the head; keep it blocked pending that decision. Likewise the no-Preview rule is narrower than native style selection, which preserves a draft. Tool commands mean idempotent selection, not simulating a toolbar click that may toggle an already-armed tool back to Move. These differences must be disclosed and tested before integration.

Fill adds reversible ink and has an existing leak warning; it is not an irreversible eraser. Exclusion remains a scope/follow-on-action decision, disputed by H versus N/K, without changing native Fill. Square/Curve HUD behavior remains unverified and those tools are excluded. Stamps remain through existing local controls, including the Halloween demo; no cloud stamp benefit is claimed.

## 8. Conditional proxy, authentication and quota architecture

A same-origin Vercel Function is a possible **future owner-only deployment**, not a dependency for booting the static app. No automatic external fetches in local/offline builds. No new SDK is necessary for HTTPS, but a shared atomic store is still new infrastructure requiring OD3; hiding it behind platform APIs does not eliminate that decision.

Proposed access: owner provisions one expiring high-entropy invite through deployment secrets; a separate authenticated setup flow exchanges it over HTTPS for an opaque `Secure; HttpOnly; SameSite=Strict` session cookie, with only a hashed session identifier and expiry stored server-side. Never put credentials in query URLs, bundles, `VITE_*`, local storage or source maps. Authentication requests must also exclude content/secret logging and have platform throttling. Validate exact Origin/CSRF token on cookie mutations; these supplement authentication and do not stop authenticated non-browser abuse by themselves. Single use and session issuance must be atomic with the same global budget; no reset via relogin. The proposed setup UI lives at an isolated same-origin owner route such as `/assistant-setup`, outside the frozen drawing toolbar, and is not authorized for construction here. Under current `vercel.json`, use same-origin HTTPS `fetch` POST, not HTML form submission (`form-action 'none'`); `connect-src 'self'` permits that destination, not a direct browser provider call. Validate Origin and a CSRF token; `no-referrer` means Referer is not an authentication fallback. After a lost cookie/crash, the owner can rotate the invite through deployment administration and revoke the old session; reissue binds to the **same evaluation budget identity** and cannot reset spend. This deliberate recovery step is preferable to reusable unbounded credentials.

Before forwarding: authenticate, validate bounded WAV, atomically reserve count/duration/worst-case cost against session and deployment totals, enforce one in-flight request and bounded expiry, then call a fixed provider/model destination. Fail closed on quota-store error. Retain only non-content quota metadata with documented TTL through billing reconciliation. A signed stateless token, CORS, an instance-local counter or a provider soft alert is insufficient against replay/concurrency.

Use a separate provider project credential with the least privileges and enforceable budgets actually supported; do not assume endpoint-scoped keys exist. Revoke the evaluation key/invites at evaluation expiry. Generic errors must not expose upstream bodies or secrets. Public judges get the fully working local app; cloud is an owner experiment, not a public judging feature. A public cloud release would need a separate access design.

## 9. Privacy, indicators and fixed spoken replies

Strict no **content retention** covers assistant recordings, transcripts and reply content across browser persistence, proxy files/logs/analytics/error traces and provider handling. Transient processing memory is necessary; buffer disposal is not physical-erasure proof. Separate local teaching storage from assistant content and separate minimal security/billing metadata from content. Neither metadata logging nor an immutable static-asset cache proves that audio bodies are logged; inspect actual configuration later.

No default-retention period, ZDR eligibility, hosting plan entitlement or processing country is established here. Critics' “30 days”, “Enterprise only”, “US” and specific plan restrictions require dated endpoint/account-specific primary evidence. Neither “not used for training” nor owner acceptance of vague terms satisfies zero content retention. If verified no-retention processing is unavailable, cloud remains disabled unless the owner explicitly changes the requirement with the actual retention period/exceptions. No relaxation for deployed integration is proposed here. A separately explicit private-evaluation retention choice is discussed in §11; it does not weaken deployment requirements.

Before any evaluation, record the exact service/model, proxy/processor path, regions/subprocessors, retention exceptions, logging controls and deletion limitations without exposing credentials. A local-script test discloses its actual direct-provider path; a later proxy test must disclose that additional processor. No credential/account inspection occurred in this task.

Conditional consent copy must explain: “The microphone also listens locally for your existing controls. Cloud off means no assistant audio is uploaded; it does not mean the microphone is off. Only this explicitly captured clip goes through [proxy host] to [provider], with [language hint, request metadata and other verified fields]. Your voice can identify you. Teaching samples and profiles stay on this device. Retention: [verified exact terms]. Cancel stops further work but cannot recall audio already delivered.” No placeholder copy may ship. Accessible withdrawal/status placement remains OD2; do not move toolbar buttons.

Show text plus a non-colour-only indicator for Local microphone / Cloud off, Recording for cloud, Sending/processing, Replying locally, and Unavailable/local mode. Status is separate from the browser's microphone icon. Never display or speak raw transcripts; fixed text uses safe text rendering. Cloud content must never reach `asrLog`, `heardList`, `heardNotice`, project export or profile persistence. Clear assistant buffers/pending replies on disable, Stop and cancellation, without deleting the user's local project/templates.

Replies come from **applied outcome**, in the existing UI language. A future implementation needs the complete EN/VI table; these are representative fixed pairs:

| Outcome | English | Vietnamese |
|---|---|---|
| Applied red | Red selected | Đã chọn màu đỏ |
| Applied Free | Pencil selected; click to start | Đã chọn Bút chì; chốt để bắt đầu |
| Ineligible panel | Close Settings first | Đóng Cài đặt trước |
| Ambiguous | Say one selection | Nói một lựa chọn |
| Network/budget failure | Cloud unavailable; use local controls | Đám mây không khả dụng; dùng điều khiển trên máy |
| Teaching request | Teaching remains local | Dạy giọng vẫn thực hiện trên máy |

Verify actual local voice availability and audible output on the demo machine; `localService` alone is not an audited privacy guarantee. Prefer **offline-synthesized bundled fixed audio clips** as a separate, license-checked asset task. Publishing owner recordings requires explicit consent to public distribution of their identifiable voice; evaluation consent is not publication consent. Remote TTS is excluded from the first trial. Proposed playback watchdog: **2,500 ms** then cancel playback, clear pending reply and recover to visible text; this is a failure path, not proof that audio has stopped. No automatic teaching take follows a prompt. Feedback prevention applies equally to **A and local C spoken guidance**. With echoCancellation/noiseSuppression/autoGainControl false, laptop-speaker replies may feed Vosk **and** MFCC/DTW, trigger drawing or alter floor/speech estimates. Neither a fixed template nor offline synthesis prevents acoustic feedback. Default: no new spoken-reply layer. A separately authorized implementation must either validate headphone/isolation playback at actual volume, including leakage, or validate owner-approved non-destructive output arbitration covering both recognizers and calibration through playback and its measured acoustic tail. Test cancellation, missing end events and recovery with head/eye safety controls still working; do not toggle `spoken.setEnabled` or silently suppress frozen voice safety commands. A watchdog alone is not an echo solution. If isolation/arbitration fails, use text and fail spoken acceptance. Selecting a `localService` voice is necessary but not sufficient to verify no remote requests. Fixed replies chosen from recognized commands are audio-derived even if their vocabulary is static.

## 10. Failure recovery and demonstration

- Known offline status prevents capture/upload immediately; `navigator.onLine === true` is not proof of internet access. Do not promise sub-100 ms detection of a blackholed endpoint.
- One 4 s deadline per request; proposed circuit breaker after **two consecutive** network/timeouts/5xx failures. Return to local mode until explicit manual re-enable; no automatic microphone health probes or backlog upload. Auth/budget/retention failure disables cloud immediately.
- Do not automatically replay a failed cloud clip into Vosk: the user may have acted meanwhile, and the clip's relaxed alias/arbitration context may differ. Explain that the request was not applied and a repeat through local controls is needed. A replay design requires separate duplicate/staleness analysis.
- Load and rehearse required Vosk languages before a demo, verifying actual offline survival; cache headers do not guarantee persistence or offline cold reload. If assets are absent, disclose unavailable Words mode and preserve whatever head/eye/native/taught-sound controls are available. No “100% offline” claim.
- Future dev/tests use deterministic local proxy fixtures and never provider credentials. Static builds default cloud disabled and omit the route; no S3/AWS work is introduced here.
- Future deployment kill switch must reject cloud at the server as well as hide/disable the client feature; revoke sessions/key and remove the route on rollback. A client-only build flag cannot stop a leaked endpoint.
- Rehearse the local Halloween-card demo independently. Do not add cloud to the submission merely because infrastructure becomes available; benefit, accessible interaction, latency and privacy must all pass. Existing C is the current recommendation, not a fallback waiting for cloud completion.

## 11. Policy decision and evaluation retention

**Leave AGENTS.md and steering unchanged.** The v2 temporary exception expiring 2026-12-04 is withdrawn from the pre-submission plan, not silently extended. The entire optional experiment moves after submission, avoiding a deadline-driven retention decision. Appendix A preserves exact conditional permanent wording for review, not adoption.

OD1/OD4 have two honest private-evaluation options:

- **Strict:** verify zero content retention for the selected endpoint/account before sending even the owner's test voice. If unavailable, skip the cloud comparison. This preserves the same privacy standard for all uploads.
- **Explicit limited exception:** after verifying the actual provider non-training terms **and actual content-retention duration/exceptions**, the owner may separately authorize retention of only their deliberately recorded command phrases for a time-boxed, private non-integrated experiment. Voice remains identifiable even if the words are mundane. This is an explicit relaxation for this evaluation alone, not compliance with zero retention and not an authorization to deploy.

N/K favor presenting the limited option; H retains strict OD4 before evaluation. No option is selected for the owner. Before any exception becomes actionable, record the exact provider/model/account terms, accepted retention duration, data scope, expiry, request/spend ceiling and revocation in a separate owner-approved decision. Unknown “standard retention” is insufficient. No new date or upload permission is supplied here. Deployment still requires verified no content retention unless the owner later changes that requirement separately.

A private script may test recognition before accessible app capture is designed, with explicit owner-only manual capture and no app mutation; it cannot claim to solve OD2. App integration must wait for OD2 and any necessary owner action under the frozen policy, plus backend approval under steering. This distinction resolves the sequencing problem without assuming privacy verification or accessible interaction has already happened.

## 12. Verification and handoff

[FINAL-summary.md](debate/FINAL-summary.md) records the H/N/K votes, Round 2 dispositions and unresolved owner decisions. R1 replies remain historical and are not rewritten. This is the final archived debate record, not a maintained implementation specification; revalidate code references if work resumes.

Local checks cover JSON syntax, schema equality across the two final documents, relative links and decision/arithmetic consistency. No audio experiment, provider lookup, account inspection or application test was performed. `scripts/gate.sh` is not run because this task permits only two document edits and no network calls. There is no READY verdict, implementation approval or app-release certification. No further pre-submission cloud work is recommended.

## Appendix A — owner decides: exact permanent AGENTS.md amendment candidate

**PROPOSED ONLY — NOT RATIFIED. Recommended current action: no amendment.** If later approved, replace the existing combined audio-network/dependency/AWS bullet with exactly these bullets. This text cannot independently authorize a backend or change frozen interaction; steering and owner decisions must be reconciled separately.

> - No network calls carrying audio-derived data except an owner-approved assistant that has passed the documented paired benefit, privacy, latency and interaction acceptance gates. Each upload requires a fresh explicit activation through an owner-approved accessible capture control whose start, stop and cancellation semantics comply with the frozen interaction policy. Without that approved control, cloud remains disabled. Upload only the bounded clip captured for that request; never upload ambient history, continuous microphone audio, teaching takes, MFCCs, taught templates, speaker profiles or camera data.
> - Assistant permission is limited to the eight existing colour presets, widths 3/8/16/32, and selection of Move, Line, Circle, Rect or Free, validated locally against both session and shell state. No drawing, synthetic clicks, erase/fill arming, export, undo, profile mutation or cloud-initiated teaching. Existing local teaching-template storage remains unchanged.
> - Use an owner-approved authenticated proxy with server-only credentials, atomic request/duration/spend controls and verified no assistant-content retention across every processor. Disclose the proxy, provider, metadata and exact retention terms. Never store or log assistant audio, transcripts or reply content. Only verified local fixed replies with validated feedback prevention are permitted; remote TTS needs a separate explicit policy decision. If any condition fails, disable cloud and retain available on-device controls.
> - No new runtime dependency without justification.
> - No AWS services.

No private-evaluation retention exception is embedded in this permanent candidate. Any such exception needs the separate explicit owner decision in §11 and cannot authorize app integration.
