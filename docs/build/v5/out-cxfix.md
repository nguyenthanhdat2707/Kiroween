1. Tightened line error to `.012` and rejected strokes crossing the chord at least twice, preserving visible waves.
2. Voice “hủy” restores the raw stroke only; repeating it cannot delete the finished stroke.
3. Single-step history confirmation and back-to-mark restore raw strokes first, matching Undo.
4. Free/Curve anchors now contain endpoints only.
5. Moved all eight helper settings into **Cài đặt ▾**, preserving callbacks, pressed states, and keyboard access. Reserved band space for chips, language controls, and messages.
6. Updated `docs/HUONG-DAN.md`.

Validation passed:

- `npm run typecheck`
- `npm run build`
- Imports test: **42 passed**

No tests edited. Full-suite verification remains with the coordinator.