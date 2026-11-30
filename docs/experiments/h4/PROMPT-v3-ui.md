# H4 v3 — UI redesign: full-screen drawing app (Kiro). Behaviour stays; layout and look change.

ROOT = `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen`. Edit only `ROOT/docs/experiments/h4/{index.html,style.css,app.js,tests.js,README.md}` (+ you may add `icons.js`). **Do not change** `vendor/`, `vj-core.js`, `voicing.js`, `tap-worklet.js`, `run-h4.cjs`, logs, or any algorithm/constant values in `C`. No CDN, no web fonts, no external URLs, no new dependencies.

## Owner feedback (binding)
"Giao diện quá tệ" — redesign it like **drawing apps (Excalidraw / tldraw)**. "Cái test phải cân bằng fit với màn hình, đang tràn, không kéo được." The page must **never overflow the viewport**; every panel that can grow scrolls **inside itself**.

## Design system (use it, do not invent colours)
Reuse the project's "Lantern" tokens: `ROOT/docs/clarification/product/design-system/{tokens.css,components.css,DESIGN-SYSTEM.md}` (dark night background, bone text, pumpkin accent, candle focus ring, moss ok, blood error; contrast already measured ≥4.5:1). Copy the token block into `style.css` (do not link outside `h4/`). System font stack (no web fonts). Spacing on a 4/8 px rhythm; radius 8–12 px; one subtle shadow level for floating panels; transitions 150–200 ms, disabled under `prefers-reduced-motion`.
Icons: **inline SVG**, one consistent outline family (24 px viewBox, 1.75–2 px stroke, round caps) — draw simple glyphs yourself (cursor/move, line, circle, undo, image/export, palette, mic, camera, pause, play, stop, target/recenter, sliders, gauge, chevron). **No emoji as icons.** Every icon-only button has `aria-label` + `title`; decorative icons `aria-hidden="true"`.

## Layout (Excalidraw-like)
- `html, body { height: 100%; margin: 0; overflow: hidden; }`. The drawing canvas fills the whole viewport behind floating UI (resize with the window; keep drawing coordinates correct — map pointer/targets to the canvas's current CSS size; redraw shapes on resize; T3 target positions must be computed from the current canvas size).
- **Top-centre floating toolbar** (pill): tools Move · Line · Circle | 4 colour swatches | 2 stroke sizes | Undo | Export PNG. Under/next to each tool a tiny hint of its voice command (e.g. `ee → menu`, `oo → undo`, `ah → đặt điểm`). Selected tool clearly highlighted (accent fill + icon, not colour alone).
- **Top-left floating group**: Start / Pause / Stop (camera+mic), mode switch **Có tiếng ↔ Nghỉ giọng** (segmented control), Recenter, Download JSON, and a compact status pill (camera, mic, face detected, calibrated yes/no).
- **Top-right floating card "Máy đang nghe"** (≈280 px wide): big state (voiced label / unsure / silent), last command, last rejection reason, small level bar vs floor, voicing bar, SFM; small mirrored webcam thumbnail (≈120×90) with face indicator. Collapsible to a single pill.
- **Right drawer** (collapsible, width `clamp(300px, 26vw, 380px)`, height = viewport minus margins, `overflow-y: auto` inside): tabs **Kiểm thử** (0, T1–T6, R as a compact segmented list; the active test's instructions, timer, counters, PASS/FAIL table), **Tinh chỉnh** (all live tuning sliders), **Tín hiệu** (level graph with floor/threshold lines, spectrum, jaw/stretch/pucker bars, pose readout). When the drawer is open the top-right card moves left of it (no overlap). Toggle with a button and the `D` key.
- **Bottom-centre prompt banner** (only while a test step runs): very large cue text (e.g. "ah", "nhìn vào bia"), countdown, step n/N. Must not cover the T3 targets: place targets inside the visible canvas area excluding banner/toolbar/drawer rects.
- **Bottom-left HUD chip**: voice load (voiced s/min, commands/min) with warning colour when over the HUD thresholds.
- Pointer: 22 px ring with 3 px stroke, colour by state (idle candle / armed moss / preview pumpkin / locked ash) **plus** a small text tag ("A", "B", "khóa"); show the latched point briefly as a ghost dot on commit.
- Menu opened by `ee`: radial or 3×3 grid of large tiles (≥ 72 px) next to the cursor, kept fully inside the viewport.
- Calibration (Tab 0): a centred modal-like card over the canvas with stepper (1 im lặng · 2 tâm đầu · 3 bốn hướng · 4 âm ah/ee/oo · 5 hàm), progress bars, retry; it must fit 1366×768 without scrolling the page.

## Fit requirements (will be checked by screenshots)
At **1366×768** and **1920×1080**: `document.documentElement.scrollHeight <= innerHeight` and `scrollWidth <= innerWidth`; no floating element overlaps another; every control reachable; drawer content scrolls internally. At ≤ 1100 px wide, the drawer opens as an overlay and the top-right card collapses to a pill.

## Keep
All behaviour, ids used by `tests.js` logic or rename consistently, `window.__h4` logging, test logic and thresholds, CSP meta. Update README (layout section, shortcuts). Re-read for: no network APIs, no external URLs, constants unchanged.

## Run 2 note (coordinator)
Run 1 only rewrote `style.css` (saved as `style-v3-draft.css`; `style.css` was restored to v2 so the bench keeps working). **This run must deliver the whole redesign across `index.html`, `style.css` (start from `style-v3-draft.css`), `app.js`, `tests.js`, `README.md` (and `icons.js` if useful).** The "output file" named by the runner is only where you report; it does not limit which of the listed files you edit.
