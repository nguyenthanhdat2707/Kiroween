# Decision: hands-free guide card — auto-scroll, onboarding pop-up, then status only (owner, 2026-12-01)

Owner: "hướng dẫn nên tự scroll đến cái mình cần, chứ hiện tại chỉ có thể kéo thả, mà người dùng làm sao dùng tay mà
scroll được; giai đoạn ban đầu có thể pop up một cách nào đó để vẫn ổn, đừng chiếm quá nhiều diện tích màn hình vẽ,
nhưng dần sau chỉ hiện những thông tin cần như nhận diện khuôn mặt và giọng nói". Implementer: Codex. Reviewer: Kiro.

## Rules
1. **Nothing needs a hand to read.** No content the user must scroll to: the card never relies on scrolling.
2. **Contextual, auto-focused help.** The "Cách dùng" table shows the row for what the user is doing now, highlighted
   and scrolled into view automatically: pointing at a control → that control's row; tool armed / drawing → that
   tool's row (Bút chì, Hình mẫu, Đường/Tròn/Chữ nhật, Tẩy…); Held → "Giữ con trỏ"; Rest → "Nghỉ"; shapes panel →
   "Hình mẫu". Other rows collapse to one line or hide.
3. **Onboarding pop-up (first sessions).** Until the user has done a few things (proposed: 8 successful clicks by eye
   or dwell, and at least one shape drawn — stored locally as a small counter), the card opens as a compact pop-up in
   the top-right of the canvas (max ~300 × 260 px, never over the guide line or the rows) showing: the 3 basic actions
   (Chốt = mắt phải, Hủy = mắt trái, Giữ = 2 mắt 1,5 s) and the current-step row.
4. **After onboarding: status only.** A small status card (~300 × 110 px): face found / lost, eye meter (left/right
   bars, user's own sides), what was heard (last command or "Bỏ qua: giọng khác"), language, and the current step in
   one line. The full guide opens only when the user asks (button "Hướng dẫn", voice "bật hướng dẫn", key H) and then
   also auto-focuses as in 2; it closes itself after 20 s without a relevant change.
5. The big guide line on the canvas stays as today (on/off with Hướng dẫn).
6. Reset onboarding: "Xem lại hướng dẫn" in the status band (mouse) for a helper.
