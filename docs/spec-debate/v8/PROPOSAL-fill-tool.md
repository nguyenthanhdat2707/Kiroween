# Proposal v8 — Tô màu (fill) with no leaking, voice-first brush/colour feedback (owner 2026-12-02, after use)

Interaction-frozen exception: the owner asked for this after using the app (see docs/INTERACTION-FROZEN.md).

## What the owner asked
1. A fill tool ("Tô màu"). Click = the usual eye click (hold RIGHT eye 0.5 s) or "chốt". Like every paint program, it must not leak:
   the line art needs gap closing and endpoint snapping ("làm nốt điểm").
2. Voice drives (almost) everything, no eye needed: "màu xanh" changes colour; the brush, the shape preview AND the cursor
   take the colour; "nét to / nhỏ" change the width and the cursor ring size follows.

## Design (coordinator decisions)
- Fill = a new vector-history operation `Fill` (undo / redo / Hủy / export / project save all work). It stores flat RLE spans
  [y, x0, x1] computed ONCE at click time (not recomputed on repaint), the colour, and the canvas size it was made at.
- Render order: all Fill operations first (in history order), then every other operation on top, so lines always stay above
  colour (no halo, and the fill may sit 1-2 px under the line).
- Tool behaviour mirrors EraseShape: choose Tô màu once, then each click fills the region under the cursor; the tool stays
  armed; Hủy / Back leaves it. Cursor hovers show a colour-swatch ring.
- Leak prevention (all of it, in order):
  1. gap closing: barrier dilated by gapPx (default 3) before the flood, region grown back after (engine.floodFill);
  2. endpoint closing ("làm nốt điểm"): at pen-up a stroke whose end is within 14 px (scaled up for thick strokes, max 24) of
     its own start or of another stroke's endpoint is snapped closed (engine.closeEndpoints), under the existing
     "Tự chỉnh hình" switch (default ON);
  3. leak guard: a region > 50 % of the canvas on a canvas that has ink is refused with the message
     "Vùng này rất lớn, có thể bị hở. Nối nét hở rồi tô lại, hoặc chốt lần nữa trong 4 giây để tô cả nền."
     A second click within 4 s on the same region fills it (allowLarge). Empty canvas: filling the background is allowed.
  4. clicking on a line nudges to the nearest free pixel within 3 px, else message "Trỏ vào giữa vùng, không trỏ vào nét."
- Voice: "tô màu" / "đổ màu" select the tool. "xanh" alone maps to BLUE (xanh dương); "xanh lá" stays green.
  Every top-row and bottom-row control must be reachable by a spoken phrase (audit and fill the gaps; report the table).
- Cursor feedback: the cursor ring/dot is drawn in the CURRENT ink colour (outline contrast-safe), its radius follows the
  stroke width (clamped 8-26 px), Tô màu shows a small bucket glyph.

## Acceptance
- Closed polygon with a 4 px gap in its outline fills only the inside; with a 12 px gap it refuses ("leak") instead of flooding.
- Fill then Hoàn tác restores; Làm lại restores the fill; PNG export and project save/open keep fills.
- "màu xanh" → colour blue, cursor ring blue; "nét đậm" → ring bigger.
- No new runtime dependency. No network. No test edits by implementers.
