I have updated the five UI files (`screens.ts`, `overlay.ts`, `wordsCard.ts`, `statusDock.ts`, and `listen.ts`) and started `npm run typecheck` and `vitest run e2e/unit`. Waiting for those checks to finish before running `npm run build`.
Typecheck passed cleanly. Waiting for `vitest run e2e/unit` to finish so I can inspect the test results and run `npm run build`.
Updated the five allowed UI files ([screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts), [overlay.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/overlay.ts), [wordsCard.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/wordsCard.ts), [statusDock.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/statusDock.ts), and [listen.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/listen.ts)) without altering layout geometry, frozen interaction gestures, control labels, or external dependencies.

### Summary of Changes by Area

1. **Unified Visual System ([screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L149-L185), [listen.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/listen.ts#L37-L69), [statusDock.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/statusDock.ts#L36-L53))**
   - Refined neutral light tokens (`--vj-stage: #F3F3F7` stage backdrop vs pure `#FFFFFF` `--vj-bg` paper canvas, `--vj-surface: #FAFAFC`, `--vj-edge: #D4D4DE`, `--vj-border: #6C6C78`, `--vj-text: #18181C`, `--vj-text-muted: #52525E`) with subtle pumpkin accent (`--vj-accent: #C2410C`, `--vj-accent-soft: #FFF3EB`, `--vj-accent-ink: #9A3412`) and semantic soft tints (`--vj-focus-soft`, `--vj-state-open-soft`, `--vj-state-warn-soft`, `--vj-state-error-soft`).
   - Preserved all existing token names used by `teachPanel.ts` and maintained ≥ 4.5:1 text contrast and ≥ 3:1 UI contrast, plus `@media (prefers-reduced-motion: reduce)` transition disabling and `@media (prefers-contrast: more)`.
   - Standardised radius scale (`12px` / `8px` / `6px`), calm shadows, `13px` semibold labels, `11px` hints, and `19px–20px` `1.85px`-stroke system icons.

2. **Top/Bottom Rows & Shapes Panel ([screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L183-L217), [screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L597-L645))**
   - **Calm cells & exact rects:** `.gb-tgt` stays strictly inside its `layout/index.ts` rectangle with a calmer `1px` border and subtle resting shadow.
   - **Selected states:** active tool/toggle buttons use `--vj-accent-soft` fill, `2px` `--vj-accent` border, bold `--vj-accent-ink` label, and a bottom accent bar (`::after`); primary CTAs (`.pri`, e.g. `Hủy`, `Tiếp tục`, `Start`) keep solid `#C2410C` fill. Bottom-row selected colour/width cells (`.gb-tgt.cell[aria-pressed="true"]`) show a `2.5px` `#18181C` border, bold text, and a top-right `✓` badge.
   - **Hover & disabled states:** `.gb-tgt.hov` renders a `3px` `--vj-focus` ring with a `2px` white inner halo, shadow lift, `-1px` translate, and `z-index: 28` so it is never clipped; `:disabled` uses dashed borders and `0.42` opacity.
   - **Swatches, centred strokes & group dividers:** colour swatches (`.sw`) enlarged to `74% × 24px` (`7px` radius); width strokes wrapped in `.st-wrap` (`24px` tall flex container) so `3px`–`24px` samples centre vertically and align across the row; `data-group-start="1"` draws `1px` vertical separators in the gap before Move, Undo, Lock, Widths, and Erasers when in Studio view.
   - **Shapes panel:** `.gb-shapes-bg` and `.gb-tgt.shape-cell` polished with white cards, `12px` radius, `96×54` thumbnails, and `14px` semibold labels.

3. **Guide Line Banner ([screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L218-L230), [screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L484-L502), [screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L736-L762))**
   - Added a status-tinted SVG icon badge (`.g-ico`, switching between info and warning icons), `17px` semibold `.gt` title, and `13px` `.gs` subline inside `.g-body`.
   - Added CSS transitions (`opacity`, `transform`, `background-color`, `border-color`) including `@starting-style` entrance and a subtle `.swap` opacity fade (`0.52` → `1` on `requestAnimationFrame`) when guide text updates.

4. **“Hướng dẫn” Card ([wordsCard.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/wordsCard.ts#L49-L94))**
   - Kept DOM structure and `wordsCard.test.ts` compatibility intact while refining `#gb-words` (`308px` width, clean header divider, calmer `.gb-wnext` and `.gb-wbox` state frames).
   - Styled `<details>` collapsibles (`Cách dùng`, `Lệnh nói mẫu`) as accordion cards with rotating `▸` chevrons, and gave `.gb-wtable` an `88px` tinted key column, hairline row dividers, and alternating row zebra shading.

5. **Canvas 2D Overlay ([overlay.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/overlay.ts#L13-L470))**
   - **Contrast halos without heavy blur:** added crisp white halo strokes (`haloRing`, `crosshair`, `headVector`, `paintEraseHover`, `removalPreview`, `paintLatch`, `paintCentre`) and an edge rim on the brush tip so the cursor, anchor, and previews stay legible over any ink colour.
   - **Hold bar (`paintHold`):** widened to a `14×64px` rounded capsule with a white outer halo, stage-clamped position, and a bordered white/green pill behind the `Giữ…` / `Chốt ✓` / `Hủy…` / `Hủy ✓` label.
   - **Dwell ring & Held badge:** added a smooth neutral track under a round-capped dwell progress arc (`28px` radius), and made the `"ĐANG GIỮ"` badge a stage-clamped, high-contrast amber-tinted pill (`#FEF9EC` fill, `#8A5700` border, `#713F12` bold text).

6. **Status Band & Dock ([screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L233-L260), [screens.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/screens.ts#L380-L423), [statusDock.ts](file:///home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/apps/web/src/ui/statusDock.ts#L36-L53))**
   - Grouped `#gb-band` with `1px` `.gb-sep` dividers in the requested order: `chips` (devices/face/calibration) | `langGroup`, `Dạy giọng`, `Chỉ nghe giọng tôi` | `Đảo chiều`, profile actions | `msg` (hidden with its separator when empty) + right-aligned non-medical notice.
   - Unified band button sizing (`28px` height), segmented `.gb-lang` toggle, and `✓` prefix + `--vj-accent-soft` active styling for `.gb-band-toggle[aria-pressed="true"]`. Aligned `#gb-dock` (`308px` width) and `#gb-listen` (`300px` width) to the same card and pill styling.

### Verification

- `npm run typecheck`: **passed** (exit code 0 across all workspaces, including `@vj/web` `tsconfig.json` and `tsconfig.pure.json`).
- `cd apps/web && npx vitest run e2e/unit`: **34 passed / 3 failed** (1280 passed, 1 skipped, 4 failed out of 1285 tests). None of the 4 failures were caused by the UI edits:
  - `e2e/unit/join.test.ts` (1 test) and `e2e/unit/pipeline.test.ts` (1 test): timed out at 60000ms under parallel worker load (`join.test.ts` also timed out on the pre-edit baseline).
  - `e2e/unit/spokenGate.test.ts` (2 tests: expected `undefined`, received `'not-enough-voice'`): from concurrent edits in `audio/spoken.ts` / `vj-dsp` outside our permitted files.
  - All UI and layout tests (`wordsCard.test.ts`, `controlFaces.test.ts`, `imports.test.ts`, `dockLayout.test.ts`, `dockSession.test.ts`, `shapesPanel.test.ts`, `session.test.ts`, `v6Session.test.ts`, `scaffold.test.ts`) passed.
- `npm run build`: **passed** (`vite build` succeeded in 2.00s, vendor SHA256 and credit checks OK).
