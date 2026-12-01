You are the visual/UX designer-implementer. Goal from the owner: an ELEGANT, calm, easy-to-read interface that gives
a hands-free user the best experience. Read AGENTS.md (hard rules incl. "Interaction is frozen"),
.kiro/steering/{product,tech,structure}.md, docs/INTERACTION-FROZEN.md, docs/HUONG-DAN.md and
.kiro/specs/vocal-joystick/requirements.md R11 (theme: light default, measured contrast).

You may edit ONLY: apps/web/src/ui/screens.ts, apps/web/src/ui/overlay.ts, apps/web/src/ui/wordsCard.ts,
apps/web/src/ui/statusDock.ts, apps/web/src/ui/listen.ts. Do NOT edit app.ts, audio/*, core/*, layout/*, model/*,
ui/teachPanel.ts (another agent is editing those now), tests, or specs. No dependency, no network, no web fonts
(system fonts only), styles only through the existing CSSOM stylesheet strings (CSP: no inline style attributes
except the existing element.style writes). No git. Do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex,
~/.gemini, ~/.config, .env files; do not print environment variables.

Hard constraints (do not break): every head target is drawn exactly at its layout rectangle (position and size come
from layout/index.ts; do not change geometry, only how a cell looks inside its rect); labels and texts come from
app.ts faces (do not rename); hover/pressed/disabled/selected states must stay visible without colour alone (outline,
weight, icon); contrast ≥ 4.5:1 for text, ≥ 3:1 for UI parts; the canvas stays white paper; the cursor, hold bar,
dwell ring, lock ("ĐANG GIỮ"), latch and guide line must be easier to see, not harder; works at 1366×768 and larger.

Improve (pick what gives the clearest gain; be coherent):
1. One visual system: spacing scale, radius, shadows, a refined neutral palette with one accent (keep Halloween
   warmth subtle: pumpkin accent), typography scale (labels 13–14 px semibold, hints 11 px), icon size/stroke.
2. Top/bottom rows: calmer cells, clear selected state (tool, colour, width), the hovered cell unmistakable (focus
   ring + lift), disabled clearly muted; colour swatches larger and round-cornered; width cells show the stroke
   sample centred; group separators between tool groups if it fits inside the rects.
3. Guide line: elegant banner (icon, title weight, subline), smooth fade between messages (CSS transition only).
4. "Hướng dẫn" card: cleaner table (zebra or dividers, key column), collapsible sections styled, less clutter.
5. Overlay (canvas 2D): cursor with crisp outline and contrast halo on any ink; hold bar rounded with progress and
   label; dwell ring smooth; Held state badge "ĐANG GIỮ" readable; shapes panel cells (in screens) polished.
6. Status band: tidy chips and buttons in groups (devices | voice: language, Dạy giọng, Chỉ nghe giọng tôi |
   Đảo chiều | messages) with consistent button style — only styling/order of existing elements you own.
Keep it fast (no heavy effects on every frame). When done: `npm run typecheck` clean, `cd apps/web && npx vitest run
e2e/unit` once (list failures caused by your changes and fix them unless the test asserted old styling text), `npm run
build` ok. Report to stdout: what changed and why, per area.
