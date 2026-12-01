# Debate v5: final decision (owner, 2026-12-01)

Owner: "chọn các phương án mang lại trải nghiệm tốt nhất cho người dùng và dễ dàng nhất" (choose the options that give
the best and easiest experience; implementation time is not the constraint). This overrides the seat-5 cuts made
for schedule reasons. Base: `out-seat5.md`; overrides are marked **[owner]**.

## Interaction
1. **Two docked rows of head targets** (no pie, no Menu overlay hands-free). Hit areas extend to the stage edge
   vertically; hover-exit hysteresis 12 px (proposed).
   - Top row: Recentre · Move · Line · Circle · Rect · Free · Undo/Hủy · Redo · **Lock [owner]** · Export ·
     Pause/Resume, then the Stop guard gap and Stop. Native DOM extras (Menu, Lock, Redo, History) leave the row;
     Redo and Lock become head targets.
   - Bottom row: 8 colours + **4 widths `[3, 8, 16, 32]` px [owner]** (Mảnh / Vừa / Đậm / Rất đậm).
   - Selected tool, colour and width are drawn as selected (outline + text, not colour alone).
2. **Click = wink of either verified eye**, latched at onset. A wink whose latched point is on a row target activates
   that target in every drawing phase (Armed, Preview), instead of confirming the draft. While the cursor is locked
   (Held), a wink on Mở khoá unlocks, a wink on another control under the parked cursor activates it, and a wink on the
   canvas places at the frozen point (a tremor-free click, seat 2). Eye clicks act on the target highlighted at their
   onset and are ordered against spoken commands by onset (an older one is dropped).
3. **Undo button reads "Hủy"** while a draft exists (Armed or Preview) and cancels the draft; otherwise it undoes.
4. **Freehand:** Free → wink on canvas = pen down → wink = pen up. Cursor off the canvas for 300 ms lifts the pen
   and keeps the ink so far. Activating a row target while the pen is down lifts the pen first (keeps ink), except
   Hủy, which drops it.
5. **Lock = long both-eye closure 600–1500 ms [owner, seats 1–3]**, latched at closure onset, replaces triple blink.
   Timed from the first closing eye when the second follows within 100 ms (natural stagger, accepted after verify 2);
   otherwise from when both eyes are closed.
   Closures > 1500 ms do nothing (resting the eyes). Eye check step "close both eyes for one second, twice" sets
   `longClose`. Lock button, F9 and "giữ"/"thả" remain.
6. **Rest:** Pause button → the same target becomes Resume and accepts a wink or dwell in Rest (only that target).
   A manual Pause releases a lock and is ended only by Resume (wink, dwell, "tiếp tục", mouse); face events never end
   it (review v5: turning away and back flapped while the tracker still saw a turned face). A face Rest (face lost)
   still ends when the face returns. Hint text corrected. **Voice "tạm nghỉ" / "tiếp tục" added [owner]** (a lone
   "nghỉ" is too common in conversation).
7. **Dwell fallback** when the eye check shows no wink (or the check failed): 1000 ms on row targets (1500 ms on
   Undo, Export, Pause), 1200 ms within 20 px on the canvas only while a tool is armed or a draft exists, never in Move,
   never on Stop, never on Lock and never while locked (a lock by dwell would park the cursor on its own button);
   progress ring; re-arm only after leaving the target (also Nghỉ → Tiếp tục). Long closure, if available, still locks.
   A wink needs both eyes readable in the eye check; otherwise the user gets dwell.
8. Not used: brow raise, mouth gestures, left/right eye roles, pie menu, Menu grid.

## Still needs a hand or voice (accepted)
Opening the page, Start and the camera/mic permission (browser rule); Stop (by design); retrying the eye check
(voice "kiểm tra mắt"; dwell covers the non-winker).

## Order
1. Implementation (Claude Code): wink routing + Hủy + Rest/Resume → two rows + 4 widths → freehand lift →
   long closure + eye check → dwell → voice nghỉ/tiếp tục.
2. Tests (Kiro `vj-test-builder`, no src edits), then review (Codex / agy), fixes, owner tests T1–T7 of `out-seat5.md`.
3. Spec delta for `vj-spec`: R7.3, R8.2–R8.8, R9.2, R9.9, new eye-gesture requirement (`proposal` to be written from
   this file).
