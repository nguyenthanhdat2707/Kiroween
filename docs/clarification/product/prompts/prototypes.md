# W1.2 — Design system + clickable prototypes (Claude, with skill ui-ux-pro-max)

Read `docs/clarification/COMMON.md` (binding) and `docs/clarification/product/concepts.md`. Output folder: `docs/clarification/product/` — write only under `design-system/` and `prototypes/`.

1. **Design system** — use the `ui-ux-pro-max` skill to analyse and choose a design system that fits: accessibility first (WCAG 2.2 AA, large targets ≥ 70 px for dwell, visible focus/state, no colour-only meaning, reduced motion), usability for voice control, consistency, and a restrained Halloween theme that never lowers contrast. Write `design-system/DESIGN-SYSTEM.md` (rationale, alternatives considered, tokens, components, states, motion rules, voice-feedback patterns: gate/confidence/class/dwell ring/mic-live indicator) and `design-system/tokens.css` (CSS custom properties). No external fonts or CDNs.
2. **Prototypes** — one folder per concept: `prototypes/<concept-slug>/index.html` (+ optional `app.js`, `style.css` importing `../../design-system/tokens.css`). Plus `prototypes/index.html` linking all concepts with a one-line description each. Requirements:
   - Static files only, **no dependencies, no build step, no network requests**. Must work when served by `python3 -m http.server --bind 127.0.0.1` from `docs/clarification/product/`.
   - Simulate the four sounds with keys **1–4** (hold = voicing that class), **Shift** held = louder, no key = silence. Show what the real app would show (class, confidence, gate, dwell ring). Label clearly "SIMULATED INPUT" on screen.
   - Cover each concept's main journey end to end (≤ 3 screens), including hands-free undo/stop/mode switch via dwell.
   - Do **not** wire the real microphone (that is product work).
3. Write `prototypes/NOTES.md`: what each prototype demonstrates, what is faked, known gaps.
Time box 60 minutes. Verify every page loads without console errors by serving it locally and opening it headless (`chromium --headless=new --dump-dom http://127.0.0.1:<port>/...` or a short Playwright-free check); report what you verified.
