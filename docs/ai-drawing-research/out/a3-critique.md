# A3 — Critique and recommendation

Kiro (claude-sonnet-5.5) · 2026-11-30 · Inputs: `COMMON.md`, A1, A2, `BAO-CAO.md`, `03-kien-truc.md`.
Labels: **VERIFIED / REPORTED / INFERENCE / UNKNOWN**. I also fetched the MDN pages for `SpeechRecognition.processLocally` and `.start()`. They confirm the API semantics, but the text I got lists no browser versions.

## Verdict

**NO-GO for any natural-language input (spoken or typed) before 2026-12-05.** Spend the hours on P0 and on H1 (real-mic accuracy). Natural language has a long-term role in **editing and large vocabularies**. That role needs an object model the project does not have yet.

## 1. User value vs. added complexity

| Job | Approved model | With NL | Net (INFERENCE) |
|---|---|---|---|
| Choose tool or colour | Dwell on a fixed button, ≤5 buttons | Dwell to enter listening, speak, confirm | No saving. Entering listening is itself a dwell, so speech adds an error rate. |
| Line, circle | 2-point tools (D-19) | "circle here" | No saving. |
| Curves (arc) | Not available | "arc here" | **Real gain.** Four directions cannot draw a clean arc. |
| Many stamps | Deferred (BAO-CAO §4) | "bat here" | **Real gain**, but a dwell stamp tool gives the same result. NL wins only when the vocabulary outgrows one button page. |
| Edit an object ("make this orange", "delete that") | No selection or edit (BAO-CAO §7) | Verb on a selected object | **Largest gain.** The cost is the selection model, not the speech. |
| Continuous motion by words | VJ | "left… stop" | Negative: circle took 155 s vs 49 s with VJ (Harada 2006, VERIFIED via i1). |

**A second skill: yes.** The user learns a vocabulary, a clutch into and out of listening, and error recovery. The only direct evidence is Aziz et al. 2021 (ICMI): n = 6 physically impaired, SUS 85.4, 10.9 min for 9 placements (about one per minute), 6.9 % ASR errors (VERIFIED by A1). That is acceptable for creative work and no faster than the pointer.

Costs the earlier reports under-weight:

- **Vocal load.** VJ already works the voice. Throat fatigue is reported for sustained sounds (Igarashi 2001; Sporka 2006, n = 4; REPORTED). No study measures VJ plus commands (UNKNOWN).
- **Speech-impaired users.** Aziz tested native English speakers without speech impairment (VERIFIED by A1). ASR error for dysarthric speech is higher (INFERENCE). A channel that fails for part of the target group should not be a default.
- **Helper-typed input.** It avoids the privacy issue but undercuts the premise of acting alone, and the video cannot show who did what.

## 2. Evidence quality

| Claim | Status | Problem |
|---|---|---|
| Aziz 2021 numbers | **VERIFIED** (A1 read in full) | A switch started the recogniser; the study used cloud-capable Web Speech. |
| DrawTalking n = 9, on-device ASR, no LLM | Partly VERIFIED | Pen users, not motor-impaired. |
| QuickSet "3.5× faster"; PixelTone n = 14 | **REPORTED** | QuickSet figures range 3–9× across sources; PixelTone is from lecture slides. Do not quote. |
| Speech plus a **non-speech voice pointer** | **UNKNOWN** | No prior work found. We would be the first test, with n = 1. |
| `processLocally = true` forces local recognition; default `false` lets the browser choose | **VERIFIED** (MDN) | A2 says Chrome "streams audio to Google by default". That is **REPORTED** and stronger than MDN. |
| `start(audioTrack)` exists | **VERIFIED** (MDN) | MDN's example uses a track from an `<audio>` element. Sharing the live mic track with our AudioWorklet is **UNKNOWN**. |
| Chrome 139 / Edge 139 / Firefox ≥160 / Chrome 150 `quality:'command'` / Chrome 148 Prompt API | **Unverifiable as cited** | A2 cites site roots only. A1 lists Firefox as UNKNOWN; A2 says ≥160. They conflict. |
| Moonshine "v2 ~50 ms", "237 ms on RPi 5" | **Unverifiable as cited** | The cited paper is the 2024 v1. |
| A2 hours (4–6 h for Option A; 14–35 h for ASR/LLM) | **INFERENCE** | Option A omits the `DrawOp` change to strokes and undo (design.md L493–501) and the spec-debate step. Treat as ≥ 8 h. |
| "Playwright network-zero test covers R12.2" for speech | **INFERENCE: insufficient** | Page-level checks cannot see the browser's own speech-service traffic. |

## 3. Go / no-go before 2026-12-05 05:00 VN

**No-go.** In order of weight:

1. P0 is ~20 h and H1 is unmeasured. BAO-CAO §6 says an H1 failure reopens every design choice.
2. The demo gain is small. Freehand, line, circle, colour and undo already carry the Halloween card.
3. No evidence supports the combination for this group (UNKNOWN). On-device recognition depends on the demo laptop, a language-pack install, and an experimental API (REPORTED).
4. `.kiro/specs/` is owned by `vj-spec`. A new channel changes `AppMode`, R12.2 test scope and the gate, so it needs a `docs/spec-debate/` proposal and a D-xx.

**Smallest slice if the owner overrides:** a typed command bar behind `?helper=1`. Pure TypeScript, no ASR, no dependency, ≤ 8 verbs (`arc`, `star`, `moon`, `bat`, `color <name>`, `bigger`, `undo`), each with a preview, a confirm and one Undo. Start only when the P0 gate is READY, H1 passed, and ≥ 10 h remain. Do not present it in the video as the user's own input.

## 4. After the hackathon (in order)

| # | Step | Why | Exit test |
|---|---|---|---|
| 1 | Selectable objects: a `DrawOp` list, select under cursor by dwell, recolor/move/delete by button | Gives the edit benefit without speech; prerequisite for NL edits | Recolor one shape in ≤ 3 dwell steps |
| 2 | Arc and a stamp library as dwell tools | Same benefit as "arc here" with no recognition error | Card needs fewer strokes |
| 3 | Typed closed grammar (~30 words, homophone table from Aziz §5, preview, confirm, one-step Undo) | Tests the grammar before adding ASR | Faster or fewer errors than step 2 on the same card |
| 4 | Spoken input via `processLocally = true` only. Check `available()`, no remote fallback, push-to-talk by dwell, pointer frozen while listening | Hands-free commands with no dependency | ≥ 90 % accuracy on the owner's voice; no remote traffic in a **browser-level** capture |
| 5 | Recruit users, including speech-impaired ones | The largest evidence gap | Per-user VJ-only vs VJ+commands comparison |
| 6 | Moonshine in a Worker, only if step 4 is unreliable (needs a D-xx) | Cross-browser fallback | Latency and WER on target laptops |

## 5. Risks to the main project

| Risk | Mechanism | Severity | Mitigation |
|---|---|---|---|
| **Privacy (R12.2)** | Default Web Speech may go remote. A spoken transcript sent to a cloud LLM is audio-derived. Playwright cannot see browser-internal traffic. | **High** | `processLocally = true` with no fallback, or no speech. No cloud LLM in the build. |
| **Mic contention** | Spoken words are vowel-like and move the cursor. A second recogniser needs the mic. AEC/NS/AGC are off for the classifier and may hurt ASR. `stalled` fires after 500 ms of no audio. | **High** | A listening mode that freezes the pointer and lifts the pen. Test live-mic `start(track)` on the demo laptop first. |
| **Scope** | P0 is ~20 h with an unmeasured mic gate; A2 under-counts the data-model change. | **High** | No-go before 12-05. |
| **Latency (R3.7)** | In-page WASM/ONNX ASR competes with the DSP thread. | Medium | Worker only, after submission. |
| **Spec ownership** | New channel needs spec edits (`vj-spec` only) and new tests (`vj-test-builder` only). | Medium | Proposal after submission. |
| **Demo story** | A speech-heavy or helper-typed video weakens "your own sounds move the cursor". | Medium | Keep the video VJ-only. Show NL as roadmap. |

## Bottom line

The approved model already removes the need for speech when choosing tools and drawing lines and circles. NL pays off for **editing existing objects** and for **vocabularies larger than one button page**. Both depend on a selectable object model. Build that after the deadline, then a typed grammar, then `processLocally` speech, and measure each step against dwell buttons.
