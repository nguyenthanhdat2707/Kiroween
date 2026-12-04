# Cloud voice debate — final summary (v3)

Date: 2026-12-02. Final design: [DESIGN-cloud-voice.md v3](../DESIGN-cloud-voice.md). This is a completed **design debate**, not an implementation or release verdict.

## Decision and critic votes

**Retain the existing on-device app for submission; defer cloud and the optional comparative experiment until after submission.** T6 delivers this decision record and v3, with **no T6 app code, new spoken replies, grammar changes, proxy or audio assets**. Existing local voice/teaching remains unchanged by this task. A local spoken-reply feature would be a separate task with its own acceptance; calling the recommendation “C” does not imply it already exists.

| Critic | Recorded Round 2 vote | Scope and qualifications |
|---|---|---|
| [H](R2-H.md) | Strong approve existing C; ship the design record **after listed changes** | No cloud code or policy amendment for submission; fix scoring/aliases, feedback, fair capture and quota reconciliation |
| [N](R2-N.md) | Strong approve existing C; ship the design record **after listed changes** | Also requires monolingual benefit checks, private-evaluation retention choice, quiet-audio/speaker handling and CSP/invite corrections |
| [K](R2-K.md) | Yes to C and deferral; **ship v2 after listed changes** | Clarify no-code deliverable, defer evaluation, add statistical limits, move policy to appendix; its final latency item conflicts with its earlier concession |

These are votes on **v2 with requested changes**, not a subsequent unanimous approval of v3. V3 incorporates or explicitly qualifies them below. H/N/K agree on deferral; they do not agree on every future evaluation or implementation choice. The author's recommendation remains no cloud enablement and no current AGENTS.md amendment.

## Decisions taken and Round 2 dispositions

| Point | Final disposition and v3 change |
|---|---|
| H M#1; N §3.5 — Fill/feel scoring | **ACCEPT, §§3/6/7.** Both belong to restricted-scope negatives, not positive selections. Native C legitimately supports Fill: its recognition is projected onto the common 17-intent scope only for read-only scoring, not labeled a native defect or changed in the app. |
| H M#2 — `xanh`, bare words, labels | **ACCEPT, §6.** Source confirms `COLOUR_NAMES['xanh']='blue'` within prefixed `màu xanh`, not acceptance of every bare `xanh`. Preserve that prefixed meaning in all arms; bare colours refuse. Explicitly scoped A/C+ accepts listed bare tools, refuses bare widths/colour-label aliases, and uses whole-phrase matching. Replies follow displayed Orange/Violet/Black, while internal preset aliases remain Pumpkin/Violet/Ink. |
| H M#3; N §3.2 — TTS acoustic feedback | **ACCEPT, §§1/9.** AEC is disabled; both Vosk and MFCC/DTW can hear generated replies and calibration can be affected. No new playback without tested headphone isolation or owner-approved non-destructive arbitration and recovery. This applies equally to cloud A and local C. Offline clips alone do not fix feedback. |
| H M#4 — prefixed local C+ and lexicon | **PARTLY, §§2/3.** Evaluate multi-word always-listening aliases as a separate local path that might avoid a new trigger. Do not assume prefixes prove anti-chatter safety or actual model vocabulary coverage. Inspect loaded lexicons/warnings; scoped C+ still shares OD2. |
| H M#5 — capture comparability | **ACCEPT, §3.** Use the same pre-gain float PCM from the browser worklet; no OS-filtered script capture for A. Preserve and record native C's existing recognizer-only gain. A private harness and volatile handoff need separate authorization; the static app CSP is not bypassed. |
| H M#5; N §2 N#6 — intersecting caps/reconciliation | **PARTLY, §5.** At hypothetical $0.005/request, $0.10 funds at most 20 calls before overhead, regardless of the 50-call ceiling. After a proposed 30 s reconciliation deadline, unknown reservations become settled worst-case debits; release the in-flight lock, **not the money**. No automatic refund without billing evidence. Early budget exhaustion is an intentional safe outcome. |
| H M#5; N §3.7 — held/Preview/tool semantics | **ACCEPT as explicit restrictions, §7.** Held selection remains unresolved under OD2/OD5; native colour/width selection is not declared unsafe. The trial blocks Preview even though native styles preserve it. Re-selecting a cloud tool is idempotent selection, not a toolbar-toggle simulation. |
| N §3.1 — mixed-language benchmark bias | **ACCEPT the scoring flaw, §3.** Require +15 percentage points and ≥90% **within each** 25-item monolingual stratum, as well as the overall bar. Ten mixed prompts cannot alone establish accent benefit. Record single-model Vosk and A's preassigned language hints; auto-detection is a separate arm. Reject the unverified absolute claim that every mixed prompt is structurally impossible for Vosk. |
| N §3.4; §2 N#5 — quiet PCM and speaker gate | **PARTLY, §6.** Score the captured raw clip locally against the enrolled profile; missing/cold/uncertain evidence fails closed. Compare an optional deterministic copied-buffer gain arm after gates; constants need owner traces. -45 dBFS peak corresponds to about 184 PCM16 counts, not necessarily underflow; gain scales noise and does not improve SNR. No live audio/calibration changes. |
| N §3.6 — published owner voice | **ACCEPT, §9.** Prefer offline-synthesized licensed fixed clips. Publishing identifiable owner recordings requires separate explicit distribution consent; private evaluation consent does not cover it. |
| N §3.7 — CSP/auth/recovery | **ACCEPT, §8.** A future isolated same-origin setup route uses fetch POST under `form-action 'none'`; Origin/CSRF checks cannot fall back to Referer under `no-referrer`. Lost-cookie recovery rotates/revokes credentials while retaining the same global budget identity; no reset by new invite. |
| N §3.3; K §3.1 — private evaluation retention | **PARTLY, §11.** Withdraw the pre-submission exception; present strict versus explicit limited retention as an owner decision for later private testing. Zero retention remains the deployed requirement. Unknown “standard terms” or mundane words do not remove the identifiability of voice. H retains strict OD4 before evaluation; N/K seek a bounded alternative. |
| K §§3.2/3.4/3.7 — timing, deliverable, document upkeep | **ACCEPT, §§1/3/12.** No pre-submission experiment or TTS task. Archive this final design; revalidate it only if work resumes. The concise summary is the handoff; the detailed conditional architecture is not a backlog commitment. |
| K §3.3 — statistical interpretation | **ACCEPT, §3.** Report discordant pairs b/c, not just totals; 0/80 failures gives roughly 3.75% one-sided 95% upper bound under independent identical trials, not a zero-risk guarantee. One-speaker repeated trials are weaker than that population assumption. |
| K §3.5 — unratified policy location | **ACCEPT, Appendix A.** Exact candidate moved to a clearly unratified owner-decision appendix and reproduced below. Neither AGENTS.md nor steering is edited. |
| K §3.6 — Resurrection fit | **ACCEPT as judgment.** A cloud speech assistant may dilute the personal non-speech/local-first story; that is a product trade-off, not measured evidence. The owner decides its weight. |
| K final change 5 versus K §2 concession — latency | **REJECT automatic weakening, §4.** K first concedes both visible/audible gates, then asks for visible-only gating in its final list. H/N and the author retain both below 1,500 ms p95; the inconsistency and alternative remain explicit below. |
| H versus N/K on Fill | **PARTLY, §7.** Fill is reversible ink with an existing leak warning, not an irreversible eraser. It remains excluded for scope and follow-on effects; this does not alter the local tool. |

## What the numbers establish

The finite future trial remains **17 selections**: eight colours, four widths and five tools. It excludes cloud teaching, erase/fill arming, Square/Curve and stamps. This is a proposed scope reduction of T6's assistant concept under OD5, not delivery of cloud re-teaching.

The optional screen proposes 25 EN + 25 VI + 10 mixed positives and 20 negatives. A must gain at least **4 net correct results per 25-item monolingual stratum**, reach at least **23/25** in each, and also reach **54/60 overall with ≥9 net wins** over each baseline. These are decision thresholds, not observed scores. Discordant b/c counts and false valid intents matter; the screen cannot prove general accent accuracy or zero unintended actions.

Latency stress totals remain **2,410 ms warm / 3,900 ms cold**, explicitly hypothetical. A maximum 5 s PCM16 WAV is **160,044 bytes**, requiring **1,280.352 ms** serialization at an assumed 1 Mbit/s before RTT or inference. This shows a constrained scenario cannot fit the target once additional endpointing is included; it does not prove every shorter clip/network fails. Both visible and audible p95 below 1,500 ms remain the proposed integrated acceptance gates.

The illustrative 47 attempts under 15 s minimum billing at hypothetical $0.02/min cost **$0.235**, exceeding the proposed $0.10 session cap by **2.35×** before overhead. Limits therefore stop the trial before the desired number of successes; they are not a promise that 30 successes fit the budget. Actual billing, regions, retention eligibility, local voice availability, acoustic levels, recognition accuracy and end-to-end latency remain **unverified**. No network/provider experiment was performed.

## Exact amended AGENTS.md hard-rule text — proposed only

**NOT RATIFIED. Current recommendation: leave AGENTS.md unchanged.** If the owner later approves an integrated assistant after the gates, the following replaces the existing combined audio-network/dependency/AWS bullet. It does not override steering's backend prohibition or the frozen interaction policy; those need separate explicit owner resolution. No temporary evaluation permission is embedded here.

> - No network calls carrying audio-derived data except an owner-approved assistant that has passed the documented paired benefit, privacy, latency and interaction acceptance gates. Each upload requires a fresh explicit activation through an owner-approved accessible capture control whose start, stop and cancellation semantics comply with the frozen interaction policy. Without that approved control, cloud remains disabled. Upload only the bounded clip captured for that request; never upload ambient history, continuous microphone audio, teaching takes, MFCCs, taught templates, speaker profiles or camera data.
> - Assistant permission is limited to the eight existing colour presets, widths 3/8/16/32, and selection of Move, Line, Circle, Rect or Free, validated locally against both session and shell state. No drawing, synthetic clicks, erase/fill arming, export, undo, profile mutation or cloud-initiated teaching. Existing local teaching-template storage remains unchanged.
> - Use an owner-approved authenticated proxy with server-only credentials, atomic request/duration/spend controls and verified no assistant-content retention across every processor. Disclose the proxy, provider, metadata and exact retention terms. Never store or log assistant audio, transcripts or reply content. Only verified local fixed replies with validated feedback prevention are permitted; remote TTS needs a separate explicit policy decision. If any condition fails, disable cloud and retain available on-device controls.
> - No new runtime dependency without justification.
> - No AWS services.

## Intent JSON schema — candidate only

The proxy returns bounded transcription text. The browser constructs this candidate and independently validates state/epoch before any action. Schema validity does not establish intended speech; a wrong valid colour is still an unintended action. The full guards and exact phrase classes are in v3 §§6–7; all production controls remain unchanged.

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

## Unresolved disagreements - owner decides

| Decision | Best argument for one side | Best argument for the other | Author's default / evidence needed |
|---|---|---|---|
| Private self-test retention (OD1/OD4) | H's strict requirement protects identifiable voice consistently and prevents a temporary exception becoming a shortcut to deployment | N/K distinguish an owner's deliberate, non-integrated command test from deployed users; explicit acceptance of a verified finite retention period may enable useful evidence sooner | No pre-submission test. Later choose strict ZDR or a narrowly documented exception with exact terms, expiry and budget; unknown standard retention is insufficient |
| Experiment timing and depth (OD1) | A small A/current-C test might reveal a large real owner failure cheaply, before building C+ or a proxy | K argues even the 80-trial harness/lexicon work competes with a demo when cloud is already deferred; a missing C+ arm cannot establish optimized-local superiority | Entire experiment optional after submission; a specifically requested quick test must be labeled exploratory |
| Accessible capture, playback and held selections (OD2/OD5) | Conservative scoped capture, held-state exclusion and headphone isolation simplify duplicate-action/feedback reasoning | Hands-free users may need locked-cursor colour selection and laptop speakers; prefixed always-listening local aliases may avoid a new PTT trigger | Do not invent gestures or suppress frozen safety commands. Require owner-use traces, explicit policy decision and loopback/eligibility evidence before integration |
| Spoken latency gate | H/N/author retain both visible and first-audible p95 targets because the assistant promises spoken feedback | K's final item asks visible-only gating with audio reported separately; this could preserve useful text response despite TTS variability, though it contradicts K's earlier concession | Both gates remain; owner must explicitly change the requirement to waive one |
| Quiet-buffer normalization | N seeks gain on copied audio to avoid quiet STT failures without touching live DSP | Raw clips might already work; gain amplifies noise, adds a preprocessing confound and is not an SNR fix | Test raw versus normalized with identical original PCM and recorded native-C gain; no preset gain constants without traces |
| Fill and teaching scope (OD5) | H notes Fill is reversible and already guarded; richer tool/teaching support could make cloud useful | N/K emphasize follow-on actions and template overwrite; the reduced selection trial is easier to bound | Keep excluded pending separate scope/confirmation evidence; no claim of full T6 assistant implementation |
| Cost recovery and infrastructure (OD3) | H wants bounded reservation recovery so timeouts cannot freeze the experiment; a shared store is substantial overhead for a small feature | N/author prefer exhausted budget to unpaid risk: an upstream timeout does not prove no charge | Expire pending state into a worst-case debit, not a refund. Verify charges before restoring budget; do not deploy without atomic limits |
| Product value and code-switching | Broader mixed speech could be useful even if monolingual accuracy ties C; cloud might overcome acoustic limitations | The local non-speech Resurrection story and finite selections supply little reason for a backend/privacy exception without owner evidence | Retain local submission. Code-switching-only benefit requires a separately stated owner need rather than relabeling it accent improvement |

No consensus is forced on these choices. No critic has verified provider terms or approved v3 after its edits. Any future integrated cloud path still depends on OD1–OD5; a private offline/recognition harness does not prove accessible live interaction.

## Verification and completion limits

Only v3 and this final summary were edited for the final dispatch. Local document checks verify JSON parsing, identical schema and proposed policy text, relative links, section structure and the reported arithmetic. No app/tests/policy/frozen controls were edited, no provider call or credential inspection occurred, and no commit/push was made. The gate was not run because this task permits only two document edits and no network calls: **no READY verdict or app-release certification** is claimed. The final debate deliverables are complete; any experiment or implementation remains separate owner-authorized work.
