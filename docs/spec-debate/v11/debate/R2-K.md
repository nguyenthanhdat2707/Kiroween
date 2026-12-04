# R2-K — CRITIC-K (Kiro claude-sonnet-5.5), Round 2, on DESIGN-cloud-voice.md v2

I read v2, R1-H, R1-N, R1-K and R1-reply. R1-H and R1-N were read through their headings, severity lines and the points quoted below, not line by line. Read-only, no network calls, no repo edits. I have not verified any provider fact. Where I say "evidence settles it", the evidence is named.

**Overall:** v2 fixes the main R1 objections by changing the recommendation, not by solving them. That is the right move. My vote is "ship v2 after listed changes". The changes are small and are listed in §4.

---

## 1. The other two critics

### CRITIC-H

| Id | Sev | Position | Reason and what would settle it |
|---|---|---|---|
| H#1 PTT contradicts hands-free user | BLOCKER | **AGREE** | Frozen table has only discrete 0.5 s eye clicks and ~1 s dwell, so no hold/release exists. v2 §1/OD2 correctly blocks on it. Settled only by an owner-approved trigger written into the frozen interaction doc. |
| H#2 latency omits endpointing, cold start | BLOCKER | **AGREE, with a correction** | v1 had 50 ms margin and no end-of-speech term. I do not accept H's or N's regional numbers as evidence, since they are unmeasured (the author is right). Settled by measured p95 from the demo connection: 30 warm and 10 cold runs. 10 cold runs give no stable tail, so treat them as a screen. |
| H#3 "no storage" unverified | BLOCKER | **AGREE on the blocker, DISAGREE on scope of consequence** | Without dated endpoint-specific retention evidence, enabling an integrated cloud path is impossible under the current rule. But H's conclusion (likely incompatible with default terms) is a guess. See §3.1, where I add that the retention bar is applied too bluntly to a one-off evaluation. |
| H#4 proxy auth / distributed cap | SERIOUS | **AGREE** | A stateless counter cannot enforce a global cap. v2 §5/§8 fixes it on paper. Because nothing will be deployed, this is now deferred, not resolved. |
| H#5 accent accuracy unverified | SERIOUS | **AGREE** | No measurement exists for either side. Settled by the 60+20 prompt set in v2 §3. |
| H#6 guards outside `session.ts` | SERIOUS | **AGREE** | The author inspected and confirmed it. Matters only if cloud returns. |
| H#7 cost model gaps | SERIOUS | **PARTLY AGREE** | Retries, rounding and hosting were fair omissions. H's Realtime multiplier and hosting prices are unverified, as the author says. Settled by provider price pages dated at test time. |
| H#8 privacy UX vs local always-on mic | SERIOUS | **AGREE** | A browser mic icon cannot show upload state. v2 §9 consent text handles it. |
| H#9 offline fallback loses utterance | SERIOUS | **DISAGREE with H's remedy** | Automatic local replay risks duplicate or stale execution, and the author rightly rejected it. I agree with the circuit breaker. |
| H#10 injection / destructive safety | SERIOUS | **AGREE** | v2 removes Erase/Fill/teach paths, which is stronger than schema validation. |
| H#11 demo risk | SERIOUS | **AGREE** | This is the deciding point. 3 days remain, and this feature adds nothing the owner can show that C does not. |
| H#12 "strictly better" on-device | SERIOUS | **PARTLY DISAGREE** | The recommendation is right, but "strictly better" is unproven. The 93.6% / 43 ms figure is for vowels, not for Vosk speech. The author rejects it correctly. Settled only by running the same prompts through both arms. |

### CRITIC-N

| Id | Sev | Position | Reason |
|---|---|---|---|
| N#1 PTT infeasible | BLOCKER | **AGREE** | Same as H#1. N adds the useful point that a hands-free toggle needs either VAD endpointing (+300–500 ms) or a second 0.5 s eye hold. v2 §4 uses this. |
| N#2 latency unrealistic from Vietnam | BLOCKER | **PARTLY AGREE** | The missing terms are right. "Unrealistic" is an unmeasured claim. The 1.28 s serialization at 1 Mbit/s for a 160 KB WAV is arithmetic and is the strongest part. Mobile or hotel uplinks make it plausible. |
| N#3 ZDR likely unachievable | BLOCKER | **AGREE on blocker; DISAGREE on "Enterprise only"** | Not established from supplied material. Same as H#3. |
| N#4 proxy/key/audio bomb | SERIOUS | **AGREE** | Compressed media makes a declared size insufficient, and WAV-only validation fixes that. |
| N#5 accent / code-switching / speakerOnly | SERIOUS | **AGREE** | Bare "xanh" ambiguity is real. The "speaker-only bypass" point is a good catch. |
| N#6 cost omissions | SERIOUS | **PARTLY AGREE** | Same as H#7. |
| N#7 reducer guards, arming, teach hazards | SERIOUS | **AGREE** | Overlaps K8. Removing the paths is the right fix. |
| N#8 abuse and STT prompt layer | SERIOUS | **AGREE** | Non-browser callers bypass CORS. The author's whole-phrase mapping and length reject are sound. |
| N#9 TTS on Linux Chromium, `spoken.setEnabled` reset | SERIOUS | **AGREE as a test item, not as a fact** | Whether Linux Chromium has local voices is unverified. The `setEnabled` reset of noise floor is a code fact the author confirmed. |
| N#10 circuit breaker, static hosting | SERIOUS | **AGREE** | |
| N#11 demo risk | SERIOUS | **AGREE** | Same as H#11. |
| N#12 C+ is likely better than A | SERIOUS | **AGREE on fairness, DISAGREE on prediction** | A relaxed alias table for A only is an unfair baseline. But N's "200–500 ms, 100% offline, dramatically improves accent recognition" are predictions, not measurements. Also C+ needs the same trigger as A (v2 §2 notes this). Settled by the paired run. |

**ADD to H#11/N#11 (new evidence):** the v2 allowlist is 17 selections (8 colours, 4 widths, 5 tools). All 17 are already reachable by voice on-device and by the frozen eye controls. Cloud has no function to add here beyond better recognition of the same phrases. The "benefit" can therefore only be a recognition-accuracy delta, and C+ is the way to test that.

---

## 2. Points the AUTHOR rejected or only partly accepted

- **K3, drop the spoken-reply latency from the pass criterion.** I **concede**. The author keeps two p95 targets below 1,500 ms (visible and first-audible). I add one condition: the pass/fail gate must name which one decides, so a spoken-latency miss cannot be rescued by text. v2 §4 treats text as recovery, which is consistent. MINOR.
- **K4, provider-side budget instead of per-session accounting.** I **concede**. Provider limits have unknown lag and scope. Use them as a second layer.
- **K6/H#3/N#3, retention.** The author accepts the blocker and rejects unverified conclusions. I **agree**, but I hold a narrower point: see §3.1.
- **K12, evaluation exception before a permanent rule.** The author accepted this in §11. I **still hold three problems with the text as written** (see §3.1–3.2).
- **K13, "ship nothing cloud-related unless K1/K2/K6 are resolved by 12-03".** Accepted in substance (C is recommended now). I withdraw the specific 12-03 date. v2's wording is better than mine.
- **K8, add local confirm or restore for `teach_*`.** The author removed teaching and the erase/fill arming instead. **Concede.** It is the smaller and safer fix, and it is registered as OD5.
- **K9, "A has no LLM".** I **concede** the author's correction. A transcription service can still contain a generative model, and prompt injection can still select a wrong but valid enum. My R1 wording was too strong.
- **K11, language list.** Accepted as an alias table and test set. Fine.
- **Check that v2 fixes what it says:**
  - H#1/N#1/K1: **not fixed, deferred** (OD2). That is honest, and it is the reason C is the only releasable option.
  - H#4/N#4/K5: designed on paper only, not built. Fine for a deferral.
  - H#12/N#12/K2: fixed by the C+ arm and the +15 pp / ≥ 90% / zero-unintended bar (see §3.3 for its weaknesses).
  - K7 capture tap: v2 says "existing-worklet tap", but also says the non-destructive buffer mechanism is not invented here. So it is a requirement, not a solution. Acceptable only because nothing ships.

---

## 3. What the whole table missed, and problems introduced by v2

### 3.1 [SERIOUS] The temporary exception is probably unusable as written, and the retention bar is mis-scoped for it
v2 §11 requires "recording and accepting the specific provider endpoint/account retention evidence **and verifying no assistant-content retention**" before the owner may run the script. But OD4 says that verification is exactly what cannot currently be done. So the exception is circular: it can only start after the thing it is meant to help decide. It also expires **2026-12-04 17:00**, so about 1.5 days of the remaining window.

The data in question are the owner's own recorded command phrases ("red", "thicker", "pen"). The privacy risk is the owner's voice and a handful of non-sensitive words. Requiring zero retention for that is stricter than what is being protected. The author is right that "owner-approved terms" must not silently replace "no retention" in a **permanent** rule. For the **evaluation** the exception can name the retention explicitly: "the owner accepts the provider's standard retention of these specific self-recorded command utterances, no other audio."
*Evidence that settles it:* the owner decides whether accepting standard retention for ~80 self-recorded command phrases is acceptable. If not, drop the exception from the pre-submission plan.

### 3.2 [SERIOUS] The experiment may cost more than the feature it informs
The paired evaluation needs: an 80-utterance recording set with Vietnamese and mixed-language items, a cloud script, a C+ grammar with real lexicon support (v2 §3 says a parser alias expansion alone is not enough), and scoring. That is a multi-day task with the deadline on 2026-12-05 05:00. The result decides a feature v2 already recommends deferring. Doing it before submission competes with the core demo (calibration, drawing, Fitts). **Recommendation:** put the whole experiment under "post-submission, optional". If the owner still wants a pre-submission number, run only the current-C arm against the cloud script, and label C+ as future. Settled by the owner choosing a time box (I suggest none before submission).

### 3.3 [MINOR] The benefit bar is a screen, not evidence
60 positives, +15 pp (9 more correct), 90% (54/60). With one speaker and paired outcomes, what matters is the count of discordant pairs, not the totals. State "report discordant pairs b and c" and that the bar is a go/no-go screen. v2 §3 already says it is owner-specific; add the discordant-pair requirement. "Zero unintended actions over 80 trials" does not bound the true rate below roughly 4% at 95% confidence (rule of three: 3/80). Say so.

### 3.4 [SERIOUS] "Ship C" has no stated deliverable
v2 recommends "the existing on-device option C", but C as described in v1 included local TTS spoken guidance, and v2 treats local voice availability as unverified (OD4, §9, N#9). If nothing new is built, T6 delivers nothing. If a local spoken-reply layer is wanted, it is a **new task** with its own acceptance (voice availability on the demo machine, a watchdog, no remote voices) and should be written as such, not folded into "ship C". v3 must state which of these it is.
Also: Chromium may expose non-local voices that send reply text to a remote service. The replies are fixed templates, not audio-derived, but it is still a network call. v2 notes `localService` is not an audited guarantee. Require the demo to filter to local voices or go text-only.

### 3.5 [MINOR] §11 holds an unratified permanent rule inside the design
The "permanent rule candidate" text is long, specific and written like policy. A later reader (or agent) may take it as agreed. It is already labelled "not recommended for adoption now". Move it to an appendix in v3 or to FINAL-summary only, with the heading "owner decides". It also overlaps the steering "no backend" line, which the text cannot override alone (v2 says so; keep it).

### 3.6 [MINOR] Resurrection fit was never counted as a cost
K13 raised it and v2 did not take it up. The product pitch is non-speech vowel sounds, "no backend", "no audio leaves the device". A cloud speech-to-text assistant dilutes that story even if it worked. This supports C. It is a judgment, not evidence, and the owner decides.

### 3.7 [MINOR] Documentation size
v2 is ~36 KB for a feature that will not be built. Cost: time to read, and drift from the real code (it cites internals such as `spoken.setEnabled`). Keep it as an archived design. Do not update it further before the deadline.

---

## 4. Final vote

**Ship v2 after listed changes.** On the recommendation: **I vote YES to on-device C and to deferring cloud**, with the clarification in change 1.

Minimal change list for v3:
1. State what "ship C" delivers. Either "no T6 code; existing local voice unchanged", or a named new task for local spoken replies with its own acceptance (local voice available, watchdog, no remote voice). (§3.4)
2. Fix the temporary exception so it is not circular: let the exception name an explicit owner acceptance of standard retention for the owner's own command utterances, or remove the exception from the pre-submission plan. (§3.1)
3. Move the whole evaluation, and especially the C+ arm, to "after submission, optional". If anything runs before, use current C only. (§3.2)
4. Add "report discordant pairs" and the "3/80 bound" note to the benefit bar. (§3.3)
5. Say in §4 that the visible-latency p95 is the pass gate and spoken first-audible is reported separately. (§2, K3)
6. Move the permanent AGENTS.md candidate text out of the design body into an owner-decision appendix. Leave `AGENTS.md` and steering unchanged. (§3.5)
7. Keep OD2 as the gating decision. No cloud work starts until the owner approves an accessible trigger in the frozen interaction doc.

Nothing in the list needs new measurement. Items 2 and 3 are owner decisions, and the others are text edits.
