Implemented A and B.

Changed files under `apps/web/src/`: `app.ts`, `core/{session,history}.ts`, `draw/model/{assist,operations,history}.ts`, `draw/render/index.ts`, `layout/index.ts`, `model/index.ts`, and `ui/screens.ts`; plus both requested documentation files. Tests were untouched.

- Confinement starts on canvas entry, clamps 2 px inside, and releases when drawing ends. Removed off-canvas pen lift.
- Pure recognition/snapping functions share preview and commit geometry.
- Correction undo restores the raw stroke first, then removes it; redo works.
- **Tự chỉnh hình** defaults ON and persists locally.
- Thresholds: 7° angle, 18 px anchors, 10% square snapping, 12% equal-axis recognition, 20% closure; normalized RMS fit ≤2.5% for lines and ≤3.5% for closed shapes.

Verification: typecheck and build pass. Full unit run: **1,273 passed, 16 expected failures, 1 skipped**. Targeted rerun reproduced the same 16 failures; imports/purity checks passed. Two Vitest runs total.

Expected failures:

| File | Tests affected and reason |
|---|---|
| `draw.test.ts` (4) | R9.3, R9.5, R9.4 and R9.9 assume unsnapped coordinates or unconditional commits. |
| `dockSession.test.ts` (5) | Colour/tool commits and lift-pen expect `Free`; two post-lift undo tests expect immediate deletion instead of raw recovery. |
| `freehandSession.test.ts` (4) | Three completion/path tests assume `Free` and direct `points`; one undo test expects immediate deletion. |
| `codexV4Regression.test.ts` (2) | `xong`/`chốt` tail-trimming tests expect `Free`; trimmed points remain in `rawStroke`. |
| `agyV4Regression.test.ts` (1) | Face-rest pen-up expects `Free`; the straight stroke becomes `Line`. |

[Full test output](/tmp/kiroqeen-assist-vitest.log) · [Targeted output](/tmp/kiroqeen-assist-targeted.log)

Limits: recognition thresholds remain unvalidated on owner traces. Webcam interaction and the gate were not run; no READY verdict is claimed.
