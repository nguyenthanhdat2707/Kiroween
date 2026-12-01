You fix review findings in the voice code you wrote (commit 1d5c7d7). Read docs/build/v5/out-agyrevvoice.md (the
review; findings 1-10) and docs/build/v5/out-t11.md (test builder notes). Interaction is FROZEN; do not change UI
behaviour beyond what is listed. Rules as before: edit apps/web/src/**, packages/vj-dsp/src/**, docs/HUONG-DAN.md only;
do NOT edit tests; no network; no git; do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config,
.env files; do not print environment variables.

Required behaviour:
A. ONE action per utterance. Introduce an explicit utterance/segment token: whichever path acts first (fast path,
   onResult, onSegment) marks that utterance handled; every other path for the same utterance does nothing. A longer
   final result of an utterance whose fast path already acted (e.g. "chốt" then "chốt nhé") never acts again.
B. DTW never turns chatter into a command:
   - DTW acts only when the ASR final for that utterance is empty/[unk]/unparsable (or never arrives within 1200 ms
     after the segment ended), never before the ASR final otherwise; it never overrides an ASR result of more than
     2 words.
   - Confidence: distance ≤ 0.8 × rejectThreshold AND (second best ≥ 1.3 × distance, or, with fewer than 2 taught
     commands, distance ≤ 0.6 × rejectThreshold); and the segment duration within 0.5×–1.8× the taught takes'
     median duration.
C. While "Dạy giọng" is open no live command of any kind acts: also stop the Sounds-mode pipeline decisions (do not
   dispatch pipeline command decisions while teaching).
D. Speaker gate fails CLOSED when "Chỉ nghe giọng tôi" is on: fewer than 2 voiced frames → ignored with feedback
   "Không đủ tiếng để nhận giọng — nói rõ hơn"; use the held voicing (voicingHold), not the open flag; when the gate
   is on, the fast path waits for the segment (no acting before the speaker check).
E. Teaching robustness: measure the room for 500 ms before each take (floor from that), start a take only at
   floor + 12 dB with ≥ 3 voiced frames, reject takes with too few voiced frames ("Chưa nghe rõ — đọc lại"); a take
   longer than 1.6 s is rejected, not stored.
F. "Chỉ nghe giọng tôi" can be switched on only after at least 4 commands are taught (the profile needs several
   vowels); the panel says why when it is disabled.
G. Stop while the model loads or while teaching: advance the load sequence and cancel teaching. A failed English load
   keeps the Vietnamese words-mode preference. Guard speakerMargin against NaN.
When done: tsc clean (npm run typecheck), `cd apps/web && npx vitest run e2e/unit` once and packages/vj-dsp once;
list tests failing only because of these intended changes (with reason); fix anything else. At most 3 test runs.
Report to stdout: what changed per letter, expected test failures.
