You are the implementer for the voice change set. Read AGENTS.md (hard rules incl. "Interaction is frozen"),
.kiro/steering/{product,tech,structure,privacy}.md, docs/INTERACTION-FROZEN.md, docs/HUONG-DAN.md.
Owner decisions (2026-12-01): (1) add ENGLISH commands next to Vietnamese, user-selectable, so the owner can compare;
(2) add VOICE TEACHING: the user records each core command a few times, and the app recognises those words from the
user's own voice; (3) "ONLY MY VOICE": commands from other voices are ignored (a simple speaker check; honest
limitation: not a biometric system; must have an on/off and a threshold).

Rules: edit apps/web/src/**, packages/*/src/**, scripts/fetch-vosk.sh, apps/web/public/vendor/SHA256SUMS only if the
build check needs it, docs/HUONG-DAN.md. Do NOT edit or add tests. No runtime npm dependency. Audio and anything
derived from it never leaves the browser (privacy.md); only small numeric templates/profiles may be stored locally,
with a delete button. No git commit/push. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini,
~/.config, .env files; do not print environment variables. Keep apps/web/e2e/unit/imports.test.ts rules.

Code map: apps/web/src/audio/{asrVosk,spoken,mic,frameSource}.ts (Vosk engine with grammar, partial/final results,
latch), apps/web/src/model/voiceIntent.ts (Vietnamese tables → VOICE_GRAMMAR, parser, anti-chatter full-phrase rule),
apps/web/src/app.ts (ensureSpoken, words mode, prefs storage, status band buttons e.g. Đảo chiều), ui/screens.ts,
ui/wordsCard.ts, packages/vj-dsp/src/{mfcc,dtw,templateMatcher,enrollment}.ts (existing MFCC + DTW template matching
used by Sounds-mode enrollment), scripts/fetch-vosk.sh (self-hosts vosk-browser and the VN model as .tgz; CSP patch).

Build:
1. English: fetch-vosk.sh also self-hosts vosk-model-small-en-us-0.15 (same .tgz packing, size check); a second
   grammar + parser table for English (shapes incl. the 13 stamps and curve, colours, widths, tools, undo/redo/cancel,
   "click"/"done" = chốt/xong, hold/release, rest/resume, guide on/off, erasers, sizes with number words one..twenty
   and "centimeters"/"millimeters"), producing the SAME intents. A language switch "Tiếng Việt / English" in the
   status band, stored locally; switching reloads the engine. Words card examples follow the language.
2. Voice teaching ("Dạy giọng", status band button): a guided panel records each core command 3 times (chốt, xong,
   hủy, hoàn tác, làm lại, giữ, thả, tạm nghỉ, tiếp tục — or their English equivalents in English mode) using the
   existing MFCC/DTW code; stores templates locally (numbers only). At runtime, for each utterance segment, if the DTW
   match to a taught word is confident it yields that intent even when the ASR result is wrong or empty; if ASR and
   DTW disagree on a taught word, DTW wins only above a confidence margin. Re-teach and delete buttons.
3. Only my voice: from the teaching recordings build a speaker profile (e.g. mean/variance of MFCC c1..c12 over voiced
   frames); each utterance's distance to it gates ALL spoken commands when the switch "Chỉ nghe giọng tôi" is on
   (default off until taught). Show "Bỏ qua: giọng khác" on the words card when gated. Threshold derived from the
   teaching takes' own spread, with a margin.
Update docs/HUONG-DAN.md (sections for language, Dạy giọng, Chỉ nghe giọng tôi). When done: tsc clean for apps/web and
packages; `cd apps/web && npx vitest run e2e/unit` once; list tests failing only from intended changes; fix others.
At most 3 test runs. Report: files, design, limits, expected failures.
