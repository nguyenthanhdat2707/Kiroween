You are an independent red-team reviewer. Read-only: do not edit any file. Do not read ~/.ssh, ~/.aws, ~/.kiro,
~/.claude*, ~/.codex, ~/.gemini, ~/.config, any .env file, and do not print environment variables.

Perspectives: (3) audio DSP and speech recognition, (4) lightweight ML and local inference, plus Vietnamese
language correctness.

Read `docs/spec-debate/INTERACTION-V3-DEBATE.md` (esp. §2, §2.3 spike results, §7) and
`docs/spec-debate/proposal-v3.md` (R22). Then review the implementation:
`apps/web/src/model/voiceIntent.ts` (closed-vocabulary Vietnamese parser), `apps/web/src/draw/model/voiceShapes.ts`
(units, validation), `apps/web/src/audio/spoken.ts` (latch from first word start, confidence gate),
`apps/web/src/audio/asrVosk.ts` (vosk-browser adapter with grammar), `apps/web/src/core/session.ts` function
`spoken`, and the wiring in `apps/web/src/app.ts` (search `ensureSpoken`).

Attack hardest:
- Choice of Vosk small-vn + restricted grammar vs alternatives (sherpa-onnx zipformer vi, Whisper via transformers.js,
  Web Speech API is banned by privacy rules). Is the grammar approach sound in Kaldi/Vosk (word list vs phrase list,
  `[unk]` behaviour, confidence meaning under grammar)? Real-world accent coverage (Northern/Southern), tones, and
  homophones in the vocabulary (e.g. năm 5 vs year, ba, li, đường vs đường kính, chấm as place vs decimal).
- Endpointing latency: Vosk emits a final result after its internal silence detection — what is the expected delay,
  and is a short command like "chốt" too slow for PLACE? Propose concrete mitigations (partial results, shorter
  endpoint rules) only if the API supports them (vosk-browser 0.0.8 exposes no endpointer config — check).
- Parser correctness: Vietnamese number grammar (mười/mươi, mốt, lăm/năm, tư, linh/lẻ, trăm, rưỡi, phẩy), ambiguity
  rules, the "rect dài/rộng/cao" mapping, refusals vs silent ignore for chatter.
- Units: 1 cm = 96/2.54 CSS px as "document units" — sound? Any better approach a user would understand?
- Latching at first word start − 100 ms: correctness of the time mapping (receivedMs of the first block vs word
  times), drift over long sessions, behaviour after setEnabled toggles.
- Resource cost: model load (~34 MB), worker CPU while idle, interaction with MediaPipe on a Ryzen 5 7535HS laptop.

Output (stdout, Markdown, ≤ 120 lines): findings with severity `block | concern | nit`; a `block` must state
location (file:line or section), evidence (quoted), trigger and consequence. Then "what I would change" as a short
concrete list. Mark claims as confirmed-from-code, literature, or inference. No praise.
