# R4-skin — Ghostbrush Controls Skinned on Excalidraw Slots

Tags: `[measured]` (`results-r4-skin.json`, live `https://excalidraw.com` at `1280×900` empty/drawing/`#room=` collab and `1920×1080`), `[read-in-source]` (`apps/web/src/layout/index.ts`, `core/excalidrawPort.ts`, `draw/model/state.ts`, `app.ts`, `ui/screens.ts`, `docs/INTERACTION-FROZEN.md`, `poc/extension/content.js`), `[assumed]` (design). Frozen gestures (`docs/INTERACTION-FROZEN.md`: right-eye/dwell click, left-eye Back, both-eyes lock, double-blink Settings) stay unchanged.

## 1. Stable Excalidraw Slots (`[measured]`, always mounted in empty & drawing scenes)
Top toolbar `.Island.App-toolbar` (`w:542, h:44, y:16`, `4 px` gap inside stack). In `#room=` collab, conditional `toolbar-LaserPointer` (`32×32` at `901,22`) mounts inside `.App-toolbar`, widening it to `w:586` (`x:347`) and shifting all top toolbar buttons `-22 px` X. **Exclude conditional/hidden nodes:** `.Island.App-menu__left` (`null` empty, `(16,76,195×610)` only while drawing/selected) and `button.disable-zen-mode`.

| Region | Selector (`[data-testid=...]` unless noted) | `1280×900` (`x,y,w×h`) | `1920×1080` (`x,y,w×h`) | Notes |
| --- | --- | --- | --- | --- |
| Top-left | `button[data-testid="main-menu-trigger"]` | `16,16,36×36` | `16,16,36×36` | Clear run `60..347` @1280 before toolbar |
| Toolbar | `button[data-testid="toolbar-lock"]` | `373,20,36×36` (`351` collab) | `693,20,36×36` | `13 px` gap before `hand`; padlock icon |
| Toolbar | `toolbar-hand` · `toolbar-selection` | `422` · `462`, `20,36×36` | `742` · `782`, `20,36×36` | Collab `-22 px`; `40 px` center pitch (`4 px` gap) |
| Toolbar | `toolbar-rectangle` · `toolbar-diamond` · `toolbar-ellipse` | `502` · `542` · `582`, `20,36×36` | `822` · `862` · `902`, `20,36×36` | `diamond` inert → `44 px` edge gap `rect..ellipse` |
| Toolbar | `toolbar-arrow` · `toolbar-line` · `toolbar-freedraw` | `622` · `662` · `702`, `20,36×36` | `942` · `982` · `1022`, `20,36×36` | `arrow` inert → `44 px` edge gap `ellipse..line` |
| Toolbar | `toolbar-text` · `toolbar-stickynote` · `toolbar-eraser` | `742` · `782` · `822`, `20,36×36` | `1062` · `1102` · `1142`, `20,36×36` | Unused slots covered by toolbar blocker |
| Toolbar | `button[data-testid="dropdown-menu-button"]` | `871,20,36×36` (`849` collab) | `1191,20,36×36` | `13 px` gap after `eraser` |
| Top-right | `button.collab-button` · `button.sidebar-trigger__label-element` | `1180,16,36×36` · `1228,16,36×36` | `1802.1,16,53.9×36` · `1868,16,36×36` | `a.plus-banner` (`146.9×36`) promo link; avoid |
| Footer-L | `zoom-menu-trigger` · `button-minimap` | `16,848,60×36` · `76,848,36×36` | `16,1028,60×36` · `76,1028,36×36` | `0 px` zoom–minimap; `9.6 px` gap to undo |
| Footer-L | `button-undo` · `button-redo` | `121.6,848,36×36` · `157.6,848,36×36` | `121.6,1028,36×36` · `157.6,1028,36×36` | **`0 px` seam** at `x=157.6` |
| Footer-R | `button.help-icon` | `1228,848,36×36` | `1868,1028,36×36` | `a[aria-label*="encryption"]` `19×19` avoid |

## 2. Hosted Control Mapping & Custom Excalidraw-Styled Islands (`[read-in-source]`, `[assumed]`)
Excludes `excalidrawPort.ts` `BLOCKED` controls (`Shapes`, `Export`, `Fill`, `Edit`, `EraseShape`, `ErasePen`). Hosted entry auto-starts (`app.ts`). Mapped Excalidraw buttons run VJ handlers ONLY; native Excalidraw click handlers never fire.

| Hosted Control (`layout/index.ts` / frozen table) | Visual Slot / Injected Island | Notes & Placement Geometry (`1280×900` safe margins) |
| --- | --- | --- |
| `control:tool:Rect` · `Circle` · `line` · `Free` | `toolbar-rectangle` · `ellipse` · `line` · `freedraw` | 1:1 semantic icons; unused `diamond`/`arrow` stay inert blockers |
| `control:tool:Move` | `button[data-testid="toolbar-selection"]` | Pointer arrow = no-draw cursor; keeps `toolbar-hand` unused |
| `control:undo` · `control:redo` | `button[data-testid="button-undo"]` · `button-redo` | Semantic match; `undo` swaps badge to `Cancel` while draft open |
| `control:clutch` (Khoá) · `control:help` (Hướng dẫn) | `toolbar-lock` · `button.help-icon` | Semantic lock & `?` icons (fallback: render in Utility island) |
| `control:recentre` (Căn giữa) · `control:pause` (Nghỉ) · `Settings` (Cài đặt) · `control:stop-camera-mic` (`Stop`) | **Utility `.Island`** at `(60, 16, w:184, h:44)` | Classes `.Island` + `.ToolIcon.ToolIcon_size_medium` (`--island-bg-color`, `--shadow-island`, `--button-hover-bg`); `3×36 px` (`4 px` gap) + **`16 px` guard** + `Stop` (`44×36`, mouse-only). Ends `x=244` (`103 px` clear of `x=347` collab toolbar) |
| `control:colour:<hex>` (8 `INK_COLOURS`: `#EA580C`, `#7C3AED`, `#16A34A`, `#1B1B1F`, `#DC2626`, `#2563EB`, `#CA8A04`, `#DB2777`) · `control:width:<px>` (`INK_WIDTHS_PX`: `3,8,16,32`) | **Style `.Island.App-menu__left`** at `(16, 76, w:195, h:196)` | Always mounted (hides Excalidraw's conditional `.App-menu__left:not(.vj-style-island)` via CSS): 2×4 `.color-picker__button` (`22×22`) + 1×4 `.ToolIcon` width cells (`32×32`) centered on **`44 px` pitch** (`cx=46,90,134,178`, `cy=124,168,232`); ends `y=272` (`576 px` clear of footer) |

## 3. Per-Slot Hit Rects & Scaled Magnet Numbers (`[read-in-source]`, `[assumed]`)
Frozen `CONTROL_PULL_PX=56`, `CONTROL_LOCK_PX=14`, `HOVER_EXIT_PX=12` (`layout/index.ts`, `app.ts`) trap adjacent `36×36` and `22×22` cells. Use hosted radii when `excalidrawModeSearch`:
- **Non-overlapping `hit` rects:** pad each mapped slot up to `±10 px` X/Y, **strictly clamped to midpoints between mapped neighbours** (`+2 px` seam on `Move↔Rect` & `Line↔Free` → `40×64`; **`0 px` seam on `Undo↔Redo`** at `x=157.6` → `46×63`; `11 px` expand around `22×22` swatches on `44 px` grid → `42×42` hit, `2 px` gap, zero overlap). Top row & Utility extend `hit.y=0..64` (keeps `12 px` clear above Style `hit.y=76`); footer extends `hit` to `bounds.height+1`; `help-icon` extends to `(bounds.width+1, bounds.height+1)`; **`control:stop-camera-mic` keeps `hit = rect`** (strict, no overshoot).
- **Scaled magnet & hysteresis:** **`CONTROL_PULL_PX = 14`**, **`CONTROL_LOCK_PX = 4`**, **`HOVER_EXIT_PX = 3`**. Disable magnet pull while `penDown` is active and never pull toward `control:stop-camera-mic`.

## 4. Visual Feedback Over Unchanged Excalidraw Buttons (`[measured]`, `[assumed]`)
Because commits paste into Excalidraw without clicking Excalidraw tool buttons, Excalidraw's `.ToolIcon--checked` stays on Selection. Draw VJ feedback in `#vj-excalidraw-overlay` (plus active class on our injected `.Island`s):
- **Selected / Armed:** `2.5 px` ring in `--color-primary` (`#6965db`) + `--color-primary-light` (`#e3e2fe` @ `35%`) fill + `6 px` top-right dot; open-draft `undo` shows a **"Cancel"** chip (`11 px`, `#6965db`). Disabled slots (`Redo` empty) draw a `45%` translucent veil.
- **Hover (`hovered === id`):** `3 px` focus ring in `--color-primary-darkest` (`#4a47b1`) `+3 px` outside `slot.rect` (omit `1.3×` dock-zoom on tight `40 px` toolbar; allow subtle `1.08×` only on `44 px`-pitched swatches).
- **Hold & Dwell:** frozen cursor, eye-hold progress bar (`0.5 s` click/back, `1.5 s`/`1 s` lock), and dwell ring paint unaltered above overlay slots (`z-index: 2147483646`).

## 5. Data Flow, Slot Fallback, Event Isolation & Paste Gate (`[read-in-source]`, `[assumed]`)
1. **`content.js` → iframe:** Mounts Style & Utility `.Island`s into `.excalidraw-container` (inheriting Excalidraw CSS vars/dark theme & enabling mouse clicks on `Stop`); attaches capture-phase `pointerdown`/`click` blocker on mapped Excalidraw slots (`stopImmediatePropagation` + `preventDefault`, forwarding mouse clicks as `{ kind: 'control', id }` to VJ); runs `ResizeObserver` + `MutationObserver` + `resize` (rAF-throttled) posting `{ channel:'vj-excalidraw', version:1, kind:'slots', revision, viewport:{width,height}, slots:[{id,rect}], blockers:[Rect] }` (`blockers` covers toolbar, top-right, footer, Style, Utility, open dialogs/menus).
2. **`app.ts` / `layout/index.ts`:** `hostedLayoutSnapshot()` populates `targets` from `slots` + computed `hit` rects on real `sameGeometry` changes; `canvas = viewport`; `hitTest()` rejects points inside `blockers` when not inside a mapped `target.hit` so unmapped buttons stay dead.
3. **Missing-slot fallback:** Before first `slots` frame, seed from viewport formulas (`toolbar` centered `w=542`, footer-L `x=16`). If `toolbar-lock` or `help-icon` unmounts dynamically, expose it in Utility `.Island`; if toolbar collapses (`width <= 700` or Zen mode), restrict head targets to Utility `.Island` + `blockers` and warn cleanly.
4. **Paste gate (`excalidrawPort.ts` + `content.js`):** Pre-commit check and `apply()` test `convert(op).center` against both `document.elementFromPoint(center.x, center.y) === canvas()` **and** all reported `slots`/`blockers` rects (`+4 px` pad); reject before pasting & register in `rejectedOps` with status warning if center falls inside any slot/blocker.
