# Seat B — Round 1

**Verdict · needs changes**

## Findings

Costs are estimated implementation and verification hours. “Spike” refers to `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/`.

1. **block · requirements.md R5.4–R5.8 · tasks.md 12.2/12.8.** Evidence · “number of in-scope Frames whose argmax class equals the labelled class” over frames “that pass the Voice_Gate”; 12.8 “asserts that each exists.” Trigger · Correct classifications occur on closed-gate frames, the denominator is empty, or only a proxy report exists. Consequence · Accuracy can exceed 100%, become undefined, or go unevaluated while the gate passes (also flagged in `docs/spec-debate/review0.json`). **Change.** Score correct voice-open frames over voice-open frames, using sample-derived centers in half-open labelled intervals after the 100 ms exclusion. Fail empty eligible or voice-open sets. Freeze calibration, tuning and test as separate takes, with 24 balanced prompted test takes inherited from Spike `REPORT.md` §4.1. Report per-class counts. Require owner data and both thresholds for owner acceptance. **Cost · 2–3 h.**

2. **block · requirements.md R3.7–R3.9/R9.2 · tasks.md 6.2/12.2/12.4.** Evidence · “first Voiced_Frame ... (the onset Frame)” and “MFCC+classification wall time.” Trigger · A gate opens late, confidence suppresses motion, or a segment never moves. Consequence · A fast frame timer hides slow or missed responses. **Change.** Tag each frame with its sample range and closing block offset. Measure from first sample to velocity commit in a documented common timebase, including quantum remainder, delivery and all work through commit. Compute p95 of per-frame totals. Separately report labelled onset to first correct nonzero velocity within each segment, with misses and wrong initial directions. Align WAV origin with a unique marker as motivated by Spike `REPORT.md` §7. Lift pen on the gate-close update. **Cost · 3–4 h.**

3. **concern · design.md classifier decision/Property 6 · tasks.md 4.1/5.1.** Evidence · “strictly more expressive ... not expected to perform worse.” Inference · Short quiet classes can get narrow variances and lose held-out frames. **Change.** Use the spike’s equal-class average of within-class population variances plus its epsilon, with per-class means and equal-prior max-shift softmax of negative half squared distances. Bound generators to valid PCM-derived feature ranges with all classes represented. Fix tie-breaking by class index and use numerical tolerance for shuffled training and relabelling. Spike `vj-core.js` `fitGauss`/`classify`. **Cost · 1–2 h.**

4. **concern · design.md parameters · requirements.md R4.8/R5.7.** Evidence · “Tune against R5.7’s ≤ 0.2 gated-out budget.” Trigger · Confident mistakes or excessive motion abstention. Consequence · R5.7 measures voice gating alone. **Change.** Treat maximum posterior as a model score. Sweep thresholds on tuning takes and report correct and wrong moving-frame fractions and abstention, all over eligible frames. Freeze the selected threshold before held-out testing. **Cost · 1–2 h.**

5. **concern · design.md Framer/Energy · tasks.md 2.1/3.3.** Evidence · “pre-emphasised, windowed-ready frame” feeds the dBFS formula. Trigger · A bright vowel and a low vowel have equal raw RMS. Consequence · Pre-emphasis can give them different speeds or gate decisions. **Change.** Emit aligned raw and pre-emphasized windows. Gate and ramp on raw RMS, with the existing zero-at-gate linear cap. Carry pre-emphasis state across chunks, reset at recording boundaries, and preserve Float32 rounding before MFCC. Specify frame ownership and test arbitrary chunk splits against the reference, including empty pushes. Spike `vj-core.js` `Framer`. **Cost · 2 h.**

6. **concern · requirements.md R4.5–R4.7 · design.md gate parameters.** Evidence · “90th percentile ... + 12 dB.” Trigger · Ambient excursions or hovering near threshold. Consequence · A pen stroke may split, or room noise may cause motion. **Change.** Keep a fixed calibrated floor and verify both silence fixtures independently. If live testing shows chatter, give the gate a higher entry threshold and use the lower release threshold as the zero-speed point. Reset closed on stall and mode entry. Tune on ambient and voiced tuning takes. **Cost · 1–2 h.**

7. **concern · requirements.md R2.3/R2.5–R2.6 · design.md Properties 9–10.** Evidence · “2.0 is a starting point”; unrelated pairs “keep ... unchanged.” Trigger · Re-recording changes shared variance. Consequence · Every pair’s distance can change. **Change.** Recompute every pair and test monotonicity along a fixed mean-difference direction with fixed variance. Set a warning threshold using independently repeated tuning takes, or defer the threshold and show the closest pair as an advisory. **Cost · 1–2 h.**

## Cut list

Defer fifth-sound selection, smoothing and adaptive noise tracking. Keep dwell only if Fitts ships. Move Fitts to P1 if it competes with quiet-room verification and VoiceDraw. Inference from Spike `REPORT.md` §§3–4: 85% voiced accuracy and ≤20% rejection are plausible on one quiet laptop with sustained, distinct sounds. The 100 ms software p95 is plausible; physical onset and 0.8 bits/s remain unverified. Digital silence should pass; room silence needs measurement.

## Question for the owner

Which laptop, room and browser define the demo acceptance environment?
