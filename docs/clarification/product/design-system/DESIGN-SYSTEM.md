# "Lantern" design system — Vocal Joystick Web (v0.1, 2026-11-29)

Files: `tokens.css` (CSS custom properties, the source of truth for values), `components.css` (reference component styles used by the prototypes in `../prototypes/`). No external fonts, CDNs, icon fonts or build steps.

## 1. Inputs and constraints

| Constraint | Source | Design consequence |
|---|---|---|
| WCAG 2.2 AA | task brief | Text ≥ 4.5:1; UI boundaries/state indicators ≥ 3:1 (1.4.11); visible focus (2.4.7); focus not obscured (2.4.11); target size (2.5.8) |
| Dwell targets ≥ 70 px, 600 ms dwell | `concepts.md` §4, spec R8 | `--vj-target-min: 72px`, `--vj-target-gap: 16px` between targets |
| Text state for every gate, every frame | spec R4.9 | Gate pills always show `OPEN`/`CLOSED` text + shape; colour only reinforces them |
| No speaker earcons (AEC off) | `concepts.md` C1 §4, `tech.md` | All feedback is visual + screen-reader text; no sound effects |
| Halloween theme in a separate layer | spec glossary "Theme" | Theme = palette hue choice + decorative SVG/canvas only; never changes contrast, size or state encoding |
| No network | `AGENTS.md` | System font stacks only |

## 2. How the system was chosen (ui-ux-pro-max)

`search.py "accessibility assistive tool dark halloween voice control" --design-system --motion 2 --density 3`, plus focused `--domain` queries (`color`, `style`, `ux`: reduced motion, colour-only, live region, focus visible).

| Skill output | Verdict | Why |
|---|---|---|
| Style **Dark Mode (OLED)**: deep background, low emission, visible focus, reduced motion required | **Adopted** as the base | Fits a Halloween look without lowering contrast; the dataset lists it as low accessibility risk |
| Style **Inclusive Design**: 7:1 text, symbol-based indicators, 3–4 px focus ring, no colour-only meaning | **Adopted** for the rules | Matches the assistive use. Every text/state token is ≥ 7.5:1 on bg and ≥ 6.1:1 on the raised surface (table §4), so above AA but not uniformly AAA |
| Palette "Podcast Platform" (indigo + orange accent, `#0F0F23` bg) | **Adapted** | Its warm accent on near-black suits the pumpkin/candle theme; indigo border `#4338CA` replaced (only 2.2:1 on bg) |
| Pattern "FAQ/Documentation Landing" | **Rejected** | Off-topic: the search matched "accessibility" docs, not a voice-controlled tool |
| Typography JetBrains Mono + IBM Plex Sans via Google Fonts | **Rejected** | External font CDN violates the no-network rule; replaced by `system-ui` and `ui-monospace` stacks |
| GSAP scroll-reveal motion snippet | **Rejected** | Adds a dependency and decorative motion; nothing on these screens needs scroll reveal |

### Alternatives considered

| Option | Pros | Cons | Decision |
|---|---|---|---|
| A. **Lantern** (dark, warm accent, inclusive rules) | Halloween mood comes from hue choices, not from effects; high contrast; text stays readable when the room is dimmed for the video | Dark UIs need care with borders (3:1) | **Chosen** |
| B. Light, neutral clinical theme | Highest familiarity; easy contrast | Weak Halloween/Resurrection fit (round 1 theme check); glare on the demo video | Rejected |
| C. Full spooky skin (textures, flicker, glow, chiller fonts) | Strong theme | Glow/flicker fail reduced-motion and reduce legibility; decorative fonts need a CDN | Rejected; decorative elements are allowed only in the `vj-decor` layer |
| D. OS high-contrast only (`forced-colors`) | Max accessibility | Not a design; judges see system colours | Supported as a mode (`@media (forced-colors)`), not the default |

## 3. Principles

1. **State is text first.** Every voice state (class, confidence, both gates, mode, pen, mic) is a word or number. Colour and shape add to the text and never carry meaning alone.
2. **Large, sparse, still.** Dwell targets are ≥ 72 px with 16 px gaps. Nothing next to a target moves, so the cursor can rest without drifting into a neighbour.
3. **Silence is safe.** Silence always means stop: the cursor, pan, lantern and pen all hold. Every hands-free action can be reversed by dwell (Undo, Undo Pin, Restart level, Recalibrate, Stop Mic).
4. **The theme never costs accessibility.** Halloween comes from hue choices (pumpkin, candle, moss, bone on night) and decorative art. It never changes contrast, target size or state encoding.
5. **One pointer gesture.** Only **Start Mic** needs a pointer, keyboard or switch. After that every control is reachable by voice cursor + dwell. Keyboard (Tab/Enter) stays available as a fallback.

## 4. Tokens (values in `tokens.css`)

### Colour — measured contrast (WCAG ratio, script in this session)

| Token | Hex | vs bg `#0B0A12` | vs surface `#16141F` | vs raised `#221F2E` | Role |
|---|---|---|---|---|---|
| `--vj-text` | `#F4F1EA` | 17.46 | 16.13 | 14.28 | body text |
| `--vj-text-muted` | `#BDB7CC` | 10.14 | 9.37 | 8.29 | secondary text |
| `--vj-border` | `#6E6884` | 3.73 | 3.45 | 3.05 | control boundaries (≥ 3:1) |
| `--vj-accent` (pumpkin) | `#FF8A3D` | 8.40 | 7.76 | 6.87 | primary action, dwell ring, pen ink |
| `--vj-on-accent` | `#1A0E05` | 8.08 on accent | | | text on accent fills |
| `--vj-focus` (candle) | `#FFD166` | 13.66 | 12.62 | 11.17 | keyboard focus ring, pan reticle |
| `--vj-state-open` (moss) | `#5EE6A8` | 12.53 | 11.58 | 10.25 | gate OPEN, OK, safe |
| `--vj-state-closed` (ash) | `#A39DB5` | 7.55 | 6.97 | 6.17 | gate CLOSED, mic off |
| `--vj-state-warn` (amber) | `#FFC24B` | 12.26 | 11.33 | 10.03 | warnings, SIMULATED banner |
| `--vj-state-error` / `--vj-mic-live` | `#FF7A7A` | 7.80 | 7.21 | 6.38 | error, stall, Stop Mic, mic live |
| `--vj-class-0..3` | `#8FB8FF` `#FFB86B` `#C9A8FF` `#6FE3D0` | 9.82 / 11.55 / 9.87 / 12.73 | ≥ 9.07 | ≥ 8.03 | sound classes ee/ah/oo/er (always with arrow + label) |

Known limit: focus (candle) on an accent (pumpkin) fill is only 1.63:1. The focus ring therefore always has a 3 px gap in bg colour (`outline-offset` + `box-shadow`), so the ring is measured against the bg (13.66:1).
Mic live and error share a hue on purpose: both mean "attention: the system is listening or failed". The text tells them apart.

### Type, space, shape, motion

| Group | Tokens |
|---|---|
| Fonts | `--vj-font-sans: system-ui…`, `--vj-font-mono: ui-monospace…` (numbers in the HUD are mono, so they do not jitter) |
| Sizes | 14 (footnotes only) / **16 body minimum** / 18 HUD + controls / 24 titles / 32 hero numbers |
| Spacing | 4 · 8 · 12 · 16 · 24 · 32 · 48 px (8 px rhythm, spacious) |
| Targets | `--vj-target-min 72px`, `--vj-target-lg 96px` (C3 tiles), `--vj-target-gap 16px`, `--vj-pointer-target 44px` (pre-mic controls) |
| Shape | radius 6 / 12 / pill; border 2 px; focus 3 px (4 px under `prefers-contrast: more`) |
| Motion | `--vj-dur-fast 120ms` (state flips), `--vj-dur-base 200ms` (screen swaps), ease-out; all 0 ms under reduced motion; `--vj-decor-motion` 1→0 |
| Dwell | `--vj-dwell-ms 600`, ring width 6 px, ring = accent over border track |

## 5. Components

| Component | Class | Anatomy | States (each with a non-colour cue) |
|---|---|---|---|
| Simulated-input banner | `.vj-sim-banner` | "SIMULATED INPUT" + key legend with live `kbd` chips | key down = filled chip. Prototype only; must be removed in the product |
| Top bar | `.vj-topbar` | product name, "Revives UW VJ", "Not a medical device", mic indicator | — |
| Mic-live indicator | `.vj-mic` | dot + text | OFF: hollow dot, "MIC OFF" · LIVE: filled dot, "MIC LIVE" |
| Pointer button | `.vj-btn` | ≥ 44 px, used only before the mic starts | default · hover (border) · focus ring · disabled (opacity + `disabled`) |
| **Dwell target** | `.vj-dwell` | ≥ 72 px button + 36 px radial ring + label + sub-label (`__state`) | idle · **hover/dwelling** (accent border, ring fills 0→1 over 600 ms) · **selected** (moss border, ~350 ms) · **latched** (dashed border: leave the target to re-arm, spec R8.1) · **toggled on** (`aria-pressed=true`, accent fill + sub-label "now: DRAW") · danger (red border, Stop Mic) · disabled |
| Voice cursor | `.vj-cursor` | 28 px ring + centre dot + tag (`↑ ee 91%`) | still (bone) · moving (accent). Halo in bg colour keeps it visible on any canvas |
| HUD | `.vj-hud` | label/value cells: Class, Confidence (+ meter with threshold tick), Voice gate, Motion gate, Level, context values | per frame; text always present |
| Gate pill | `.vj-gate` | square + `OPEN`/`CLOSED` | open: filled square, moss · closed: hollow square, ash |
| Class chip | `.vj-class` | arrow + quoted sound + direction | hue per class; silence = "— (silence)" |
| Compass | `.vj-compass` | 3×3 grid, 4 sounds around a centre | active class: 3 px outline + raised fill |
| Calibration steps | `.vj-steps` | step name · hint · status text | waiting · active (accent border) · `OK` · `retry` · `FAILED` (word + colour) |
| Alert | `.vj-alert` | icon glyph (`!` `×` `✓`) + text, `role=alert` for stall | warn / error / ok |
| Low-separability flag | `.flag` | outlined "LOW SEPARABILITY" pill next to the screen title | persists until recalibration |

## 6. Voice-feedback patterns

| Signal | Pattern | Rationale |
|---|---|---|
| **Voice gate** | HUD pill `OPEN`/`CLOSED` + filled/hollow square; updated every frame (R4.9) | Lets the user tell "too quiet" apart from "misclassified" |
| **Motion gate / confidence** | Numeric `91%` + meter with a visible **threshold tick**; the bar turns moss only when ≥ threshold | Shows *why* the cursor is not moving even though the voice gate is open |
| **Class** | `↑ "ee" (up)` in the HUD, a short tag beside the cursor, compass highlight | The cursor tag keeps your eyes on the work; the HUD is for the demo |
| **Dwell ring** | Ring inside the target, fills clockwise over 600 ms; target border switches to accent at hover; "selected" flash; dashed "latched" until you leave | Shows how close an accidental selection is; latching prevents repeat triggers (R8.1) |
| **Mic-live indicator** | Top-right; filled red dot + "MIC LIVE"; hollow + "MIC OFF" | Privacy: it is always visible whether audio is being captured |
| **Stall** | `role=alert` error banner; velocity zero | R3.10; announced once, not per frame |
| **Mode** (Draw/Move, Pan/Cursor, Blend/Cardinal) | Toggle dwell target with `aria-pressed` + "now: X" sub-label + mode word in the screen title | The mode is visible where the user's attention already is |
| **Stillness dwell** (C2 Pan→Cursor, C3 alcove pause) | The same ring visual, drawn on the reticle or around the lantern | Reuses the dwell meaning for "hold still" actions without a target |
| Screen reader | One `role=status` live region; announces **discrete events only** (screen change, selection, mode, calibration result). Per-frame values are never announced | Avoids announcement floods (skill guideline "contextual live updates") |

## 7. Motion rules

1. Functional motion (cursor, dwell ring fill, panning, game sprites) stays under `prefers-reduced-motion`, because it *is* the feedback. Only its easing transitions drop to 0 ms.
2. Decorative motion (particle trail, flicker, glow) is off under reduced motion: `--vj-decor-motion: 0`, and the C3 trail is skipped.
3. At most one decorative animation per view. Nothing flashes more than 3 times per second (WCAG 2.3.1).
4. State flips take ≤ 120 ms; screen swaps ≤ 200 ms. Nothing animates layout bounds, so targets never move under a resting cursor.
5. No parallax, no auto-scrolling, no motion next to dwell targets.

## 8. Do / don't

| Do | Don't |
|---|---|
| Pair every hue with a word, glyph or shape | Red/green-only gate dots |
| Keep 16 px between dwell targets; put destructive targets (Clear, Stop Mic) at the end of a dock | Put Stop Mic next to Undo with no gap |
| Make destructive actions undoable (Clear → Undo restores) | Add confirm dialogs (extra dwell + Midas risk) |
| Announce discrete events in one status region | Use `aria-live` on per-frame HUD values |
| Use system fonts; numbers in mono | Load Google Fonts or icon CDNs |
| Keep Halloween in hues and decorative SVG with `aria-hidden` | Use texture or glow behind text |

## 9. Open questions for the owner

1. **Dwell on moving cursors (Midas touch).** The spec's dwell (R8.1) counts time inside a target even while the cursor moves. When the headless journey moved the cursor in short bursts, it accidentally hit a Zoom+ target it was only passing (see `../prototypes/NOTES.md`). Option: count dwell only while the voice gate is closed ("silence dwell"). That is a spec change and needs a `docs/spec-debate/` proposal.
2. C2 Pan→Cursor uses a 2 s silence "stillness dwell". The concept does not say how to leave Pan mode hands-free.
3. C3 uses 96 px tiles; C1/C2 use 72 px. One size (96 px) everywhere would cost dock space on the 1366×768 demo screen.
