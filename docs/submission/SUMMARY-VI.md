# Tóm tắt chuẩn bị nộp bài Kiroween 2026 (cho chủ dự án)

- **Hạn chót chính thức:** **05/12/2026 lúc 05:00 giờ Việt Nam** (04/12/2026 14:00 PST, không gia hạn — `kiroween-research/competition/rules.md`).
- **Hạn xin 4.000 Kiro credits (nếu chưa xin):** **02/12/2026 lúc 03:00 giờ Việt Nam** (01/12/2026 12:00 PT — `rules.md`).
- **Tiêu chí chấm (Vòng 2):** 5 tiêu chí × 20% (tối đa 10 điểm/mục): Potential Impact, Technological Implementation (đặc biệt cách dùng Kiro), Design, Innovation/Idea, Presentation (`rules.md`).

---

## 1. Những gì ĐÃ SẴN SÀNG (tính tới 30/11/2026 ~14:58)

| Hạng mục | Hiện trạng xác minh trong repo | Ghi chú |
|---|---|---|
| **Giấy phép nguồn mở** | Có file `LICENSE` (MIT) ở thư mục gốc (`nguyenthanhdat2707`). | Đạt yêu cầu OSI license (`rules.md`). |
| **Thư mục `/.kiro` ở gốc** | Có `.kiro/steering/` (5 file), `.kiro/specs/vocal-joystick/` (đang hoàn thiện rev3 `S-MM3`), `.kiro/agents/` (32 agent), `.kiro/hooks/` (3 file hook, **91** sự kiện trong `docs/evidence/kiro-ledger.jsonl`). | Đạt cấu trúc; thiếu `tasks.meta.json` vì chưa chạy implement task chính thức. |
| **Bằng chứng nghiên cứu & thử nghiệm thực tế** | Spike VJ (`98.6%` offline 93 người, `93.6%` Chromium 8 người, `~43 ms`); Live `H1 v2` (`99.3%` khi có tiếng, khàn sau ~5 phút); Live `H2` (`3` đúng / `10` nhầm dwell); `H4 v1–v4` bench đa phương thức + MediaPipe tự host đã vá telemetry (`VJ-PATCH`). | Bàn thử `H4 v4` vừa build xong 14:53; cần chạy test thật V4 của anh. |
| **Kiến trúc & chất lượng code** | `ARCHITECTURE-v2.md` + `ADR-008…014` đã được `vj-arch-review` rà soát và sửa xong; `scripts/gate.sh` + `gate_scope.py` đã tách kiểm scope/test/review. | Có 1 bản dry-run gate (`3.2` → `NOT_READY` như dự kiến). |
| **Bản nháp hồ sơ nộp bài** | Đã có đủ trong `docs/submission/`: `DEVPOST.md`, `KIRO-USAGE.md`, `VIDEO-SCRIPT.md` (2:45), và file tóm tắt này. | Mọi số liệu đều gắn nguồn; phần sản phẩm chưa đo đã đánh dấu `TODO`. |

---

## 2. Những việc CÒN THIẾU (TODO bắt buộc trước 05/12 05:00 VN)

1. **Chốt bài test `H4 v4` trên máy thật & đóng spec rev3 (`S-MM3`)** *(đang chạy song song)*.
   - Nếu `H4 v4` đạt (clutch `ee`, `oo` undo, phân đoạn âm trong mưa, hàm cá nhân), chốt hằng số và đóng spec `≤ 90 KB`.
2. **Code ứng dụng sản phẩm thật (`packages/*` + `apps/web/src/*`)** — **Hiện tại đang có 0 dòng mã sản phẩm** (chỉ mới có các file `README.md` và bàn thử throw-away `docs/experiments/h4/`).
   - Phải chạy các task trong `.kiro/specs/vocal-joystick/tasks.md` qua implementer + `vj-test-builder` + `scripts/gate.sh <task-id>` để có các verdict `READY` trong `docs/evidence/gates/` và sinh `.kiro/specs/vocal-joystick/tasks.meta.json`.
   - Đạt test `check-vision-egress.mjs` + Playwright `egress.spec.ts` (**0 request ra ngoài origin**).
3. **Chạy nghiệm thu chủ dự án (`T1–T6`) & tạo thiệp PNG thật:**
   - Tạo `Owner_Acceptance_Verdict = PASS` (`docs/evidence/gates/owner-acceptance.json`).
   - Lưu ít nhất 1 thiệp Halloween PNG xuất từ `Voice Studio` vào `docs/evidence/demo/` để mở khoá submission gate (`R6.6`).
4. **Deploy URL công khai dùng được (`apps/web` trên Vercel):**
   - `rules.md` bắt buộc có **working app URL** (HTTPS để Chrome cho bật mic/camera) và ban giám khảo kiểm thử được không cần cài đặt/tài khoản.
   - Kiểm tra lại header CSP (`connect-src 'self' blob:`, `script-src 'self' 'wasm-unsafe-eval'`) ngay trên bản preview/production Vercel (`ARCHITECTURE-v2.md` §7).
5. **Quay & đăng video YouTube công khai `< 3 phút`:**
   - Quay theo `docs/submission/VIDEO-SCRIPT.md` (dự kiến 2:45) trên sản phẩm thật chạy bằng webcam + mic thật (lưu ý chỉ đọc đúng số đo được trên bản chạy thật).
6. **Dọn repo GitHub công khai & điền Devpost (`human owner` thực hiện):**
   - Commit toàn bộ source, `/.kiro`, `LICENSE`, `README.md` hướng dẫn chạy/build/test ở gốc repo, khai báo phần mã/ý tưởng bên ngoài (MediaPipe `tasks-vision`, các ý tưởng viết lại từ Tokk/Meyda/Tracky Mouse/Gameface/Excalidraw/One Euro), và **không** commit file âm thanh cá nhân / `raw/` log nhạy cảm (`.gitignore`).
   - Điền chỗ `TODO` trong `DEVPOST.md` và `KIRO-USAGE.md` bằng số liệu đo thật và verdict gate cuối cùng trước khi dán lên Devpost.
