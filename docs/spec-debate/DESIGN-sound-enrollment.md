# Design: sound enrollment ("Đăng ký âm") — owner-approved 30/11 ~17:20

## Owner requirement (binding)
"Thiết kế cơ chế chọn âm: người dùng chọn từ cho mỗi chức năng (ví dụ nói 'chọn' hoặc 'select'). Lần đầu nói 'chọn', lần 2 nói một từ khác thì máy báo sai. Các lần (dạy và kiểm tra) phải giống nhau."
Today the teaching step records whatever is said and labels it with the prompted command, so "ah" taught for "ee" is silently accepted. That must stop.

## Why a new matcher
The Day-1 classifier is a per-frame diagonal Gaussian over MFCCs. It suits steady vowels but throws away the order of sounds, so a word like "chọn" (consonant → vowel → nasal) is averaged into one blob. Words need **template matching over the whole sequence**: dynamic time warping (DTW) on MFCC sequences, the classic small-vocabulary isolated-word method (Sakoe & Chiba 1978). With 3 commands × 5 takes × ~50 frames the cost is a few tens of thousands of operations per candidate — negligible.

## Mechanism
1. **Choose**: for each command (PLACE / CLUTCH / CANCEL) the user types the word or sound they will say (suggestions: "ah", "ee", "oo", or words such as "chọn", "khóa", "xóa"). The chosen text is shown in large type during every take.
2. **Record 5 takes** per command. A take is one voiced burst of 120–`ENROLL_BURST_MAX_MS` (700 ms, words are longer than vowels) found by the same rain-proof segmenter as runtime.
3. **Consistency check after every take ≥ 2**: features = MFCC c1–c12 with per-take cepstral mean normalisation; distance = length-normalised DTW (Sakoe–Chiba band 20%). The new take is compared with the takes already accepted (median distance).
   - Accept when `d ≤ max(CONSIST_ABS, CONSIST_FACTOR × median intra-distance so far)`.
   - Otherwise reject with the message **"Lần này khác các lần trước — hãy nói lại đúng ‘<từ đã chọn>’"** and ask for another take (max 3 retries per command, then offer to choose a different word).
   - Need **≥ 4 consistent takes**; an outlier among the first two is resolved by the third take (keep the pair that agrees).
4. **Distinctness check** after all three commands: for each pair of commands, the median cross-distance must be ≥ `DISTINCT_FACTOR` × the larger intra-distance. If not: **block** with "‘chọn’ và ‘khóa’ nghe quá giống nhau — hãy chọn từ khác cho một lệnh" (replaces the advisory-only R2 warning).
5. **Verification round** (required before Voice Studio): 9 prompts (3 per command, random order). Live feedback like the H1 v2 bench: what was heard, ✔ / ✘, and the reason. Pass when **≥ 8/9 correct and 0 wrong-command acceptances** (a rejection "không rõ" counts as a miss, not a wrong command). Fail → show which command was confused and offer to re-record only that command.
6. **Runtime recognition**: nearest template by DTW (k = 1 over each command's templates, or mean of the 2 nearest), accept only when (a) distance ≤ that command's reject threshold = p95 of its leave-one-out distances × `D_REJECT_FACTOR` (1.5, Tokk-style), and (b) the second-best command is at least `MARGIN_FACTOR` × further away. Voicing, energy, mouth gate and lockout stay as they are. New rejection reasons: `inconsistent-take` (enrollment), `unknown-sound` (runtime, replaces `unknown-d2`), `ambiguous` (margin).

## Initial constants (tuned in owner tests)
`ENROLL_TAKES 5`, `ENROLL_MIN_CONSISTENT 4`, `ENROLL_BURST_MAX_MS 700`, `DTW_BAND 0.2`, `CONSIST_FACTOR 1.8`, `CONSIST_ABS` (set from the first owner session, initial 0.8 per-frame normalised), `DISTINCT_FACTOR 1.5`, `D_REJECT_FACTOR 1.5`, `MARGIN_FACTOR 1.2`, `VERIFY_PROMPTS 9`, `VERIFY_PASS 8`.

## Scope
Day 2 extension. New pure modules in `@vj/dsp` (`dtw.ts`, `enrollment.ts`, `templateMatcher.ts`), enrollment + verification screens in `apps/web`, profile schema v3 (templates instead of / alongside Gaussian means). The Gaussian path stays as fallback for single-vowel profiles until the template matcher passes its tests.
