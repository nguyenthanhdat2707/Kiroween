You are the implementer. Read AGENTS.md, .kiro/steering/{product,tech,structure,privacy}.md, docs/INTERACTION-FROZEN.md,
docs/HUONG-DAN.md and docs/spec-debate/v5/DECISION-guide-card.md (build exactly rules 1–6).
Rules: edit only apps/web/src/** and docs/HUONG-DAN.md. Do NOT edit or add tests (Kiro owns tests and reviews). No
dependency, no network, no git. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config, .env
files; do not print environment variables. Keep apps/web/e2e/unit/imports.test.ts rules; styles only via the existing
CSSOM stylesheet strings (CSP). Keep the elegant visual system already in ui/screens.ts and ui/wordsCard.ts.
Code map: apps/web/src/ui/wordsCard.ts (the "Hướng dẫn" card: steps, Cách dùng table, eye meter, heard list, voice
examples), apps/web/src/ui/screens.ts (card placement, guide line, band buttons), apps/web/src/app.ts (wordsCard view
from overlayFeedback, guideLine, controlFaces/CONTROL_HELP, hovered, eye clicks/dwell success points for the onboarding
counter, prefs storage, the Hướng dẫn toggle setGuide).
Make the row selection a pure function (state → focused row id + visible rows) so it can be unit-tested; the card
must render the focused row visible without user scrolling (scrollIntoView with block:'nearest' or by layout).
When done: `npm run typecheck` clean, `cd apps/web && npx vitest run e2e/unit` once, `npm run build`; list tests failing
only from intended changes (with reason), fix others; at most 3 test runs. Report to stdout.
