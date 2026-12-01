Read-only review. Do not edit files. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config
or .env files; do not print environment variables.
App: hands-free drawing (head pointer + Vietnamese voice via Vosk + eye gestures). Decisions: docs/spec-debate/v4/TOM-TAT.md.
Owner guide: docs/build/OWNER-TEST-V3.md. Code: apps/web/src/app.ts, apps/web/src/core/session.ts,
apps/web/src/audio/spoken.ts, apps/web/src/pipeline/pipeline.ts, packages/vj-vision/src/eyes.ts,
apps/web/src/calibration/eyeCheck.ts, apps/web/src/ui/wordsCard.ts, apps/web/src/ui/overlay.ts,
apps/web/src/model/voiceIntent.ts.
Walk through these user journeys step by step on the code and report where a hands-free user gets stuck, confused,
or gets a wrong result: (a) first visit → "Start voice commands" → centre → eye check → first shape; (b) two-point
circle with wink to finish; (c) freehand with colour and width changes, undo; (d) lock with triple blink, move head,
spoken shape at the held point, unlock; (e) face lost mid-stroke and mid-lock; (f) chatter and laughing while drawing;
(g) reload the page (remembered Words mode, stored eye profile). For each problem: severity block|concern|nit,
file:line, the exact step sequence, what the user sees, a concrete fix. At most 25 findings, most severe first.
