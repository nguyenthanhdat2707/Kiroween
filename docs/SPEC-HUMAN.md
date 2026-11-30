> ⚠️ **Đã thay thế** bởi bộ Human Review Spec tại [`docs/spec/`](spec/00-README.md). File này chỉ là bản tóm tắt nhanh, không dùng để duyệt.

# Vocal Joystick Web — đặc tả bản dành cho người đọc

> Bản tóm tắt dễ đọc của spec Kiro `.kiro/specs/vocal-joystick/` (bản sửa sau tranh luận, 29/11 20:14, 12 requirement · 45 property · 14 task).
> Spec Kiro mới là **nguồn chuẩn** cho agent; file này chỉ để chủ dự án đọc và duyệt. Mã `R4.3` = requirement 4, tiêu chí 3 trong spec gốc.
> ⚠️ Chưa phải bản cuối: còn 3 lỗi block của review và các thay đổi của Phase C (mục 9). Sẽ viết lại sau bước G4.

---

## 1. Sản phẩm là gì

Một **trang web** giúp người không dùng được tay **điều khiển con trỏ và vẽ bằng giọng nói**. Người dùng tự chọn **4 âm** (gợi ý: "ee", "ah", "oo", "er"), mỗi âm là một hướng. Âm càng to thì con trỏ chạy càng nhanh. Im lặng thì con trỏ đứng yên. Muốn "bấm" một nút thì giữ con trỏ nằm yên trên nút đó một lúc (gọi là **dwell**).

Đây là bản **hồi sinh Vocal Joystick** của Đại học Washington (2005–2011), vốn là phần mềm C++ chỉ chạy trên Windows XP và nay không còn bản phát hành nào. Bản mới chạy hoàn toàn trong trình duyệt, không cài đặt, **âm thanh không rời khỏi máy**.

Không phải thiết bị y tế, không hứa hẹn hiệu quả lâm sàng. Người demo là chủ dự án đóng vai người dùng.

## 2. Ai dùng, dùng để làm gì

| | |
|---|---|
| Người dùng mục tiêu | Người không dùng được tay và khó dùng head tracking |
| Việc chính | Vẽ hình bằng giọng (VoiceDraw), di chuyển con trỏ và bấm nút lớn trên trang |
| Bằng chứng giá trị | Có: số đo đáng tin trong spike (độ chính xác, độ trễ). Chưa có: lời kể của người dùng thật (nghiên cứu không tìm thấy) |
| Không làm | Điều khiển con trỏ của hệ điều hành, gõ chữ, backend, tài khoản, thu thập dữ liệu |

## 3. Trải nghiệm từng bước (3 màn hình)

```
 ① Calibrate & Check          ② Voice Studio                 ③ Fitts Benchmark
┌──────────────────────┐   ┌─────────────────────────────┐  ┌──────────────────────┐
│ "Revives UW Vocal    │   │ canvas vẽ        │ [Draw/Move]│  │   ( ◯ )  mục tiêu     │
│  Joystick ..."       │   │      ↖ con trỏ   │ [Freeze]   │  │          tròn         │
│ [Start Mic] ← 1 click│   │                  │ [Undo]     │  │                      │
│ Im lặng 2s ▓▓░░      │   │                  │ [Clear]    │  │ 0.9 bits/s           │
│ Âm 1 "ee" ▓▓▓▓░ 20f  │   │                  │ [Export]   │  │ CHI 2009: 1.64 / 1.17│
│ ... tự chạy tiếp ... │   │ class: ee 0.92   │ [Recalib]  │  │ "không phải kết quả  │
│ Cặp gần nhất: ah/er  │   │ gate: OPEN  pen:↓│ [Stop Mic] │  │  lâm sàng"           │
└──────────────────────┘   └─────────────────────────────┘  └──────────────────────┘
       Mic live ●  ·  [Stop Mic] và [Next screen] có trên mọi màn hình
```

1. **Bấm "Start Mic" một lần.** Đây là thao tác tay duy nhất, vì trình duyệt bắt buộc phải có một cú bấm trước khi cho dùng mic.
2. **Hiệu chỉnh tự chạy, không cần bấm Next.** Đầu tiên là ~2 giây im lặng để đo tiếng ồn phòng. Sau đó lần lượt 4 âm: mỗi âm có đếm ngược, thu tối đa 2,5 giây hoặc dừng sớm khi đủ 20 khung có tiếng, rồi nghỉ 2 giây. Tổng cộng khoảng **20 giây**.
   - Nếu một âm quá nhỏ hoặc quá ngắn, app nói rõ âm nào và cho thu lại một lần. Lần hai vẫn hỏng thì dừng và giải thích bằng chữ.
   - App cho biết **cặp âm giống nhau nhất**. Nếu hai âm quá giống nhau, app cảnh báo và đề nghị thu lại.
   - Hồ sơ giọng (chỉ là các tham số, không phải bản ghi âm) được lưu trong trình duyệt, xoá được bất cứ lúc nào.
3. **Voice Studio:** phát âm để di chuyển con trỏ.
   - Ở chế độ **Draw**, con trỏ để lại nét vẽ. Ở chế độ **Move**, con trỏ chỉ di chuyển.
   - Các nút dwell: Draw/Move, Freeze (đứng yên 3 giây), Undo (xoá nét gần nhất), Clear, Export PNG, Recalibrate, Stop Mic.
4. **Fitts Benchmark:** chọn lần lượt 12 mục tiêu tròn. App tính **bits/s** (tốc độ trỏ chuẩn ISO 9241-9) và tỉ lệ lỗi, rồi đặt cạnh kết quả paper 2009 kèm câu "không phải kết quả lâm sàng".
5. Chuyển màn bằng nút dwell "Next screen". Mic không bị tắt khi chuyển màn.

## 4. Cách điều khiển bằng giọng

| Bạn làm | App làm |
|---|---|
| Phát âm 1 / 2 / 3 / 4 | Con trỏ đi lên / xuống / trái / phải (có thể đổi hướng cho từng âm) |
| Phát to hơn | Đi nhanh hơn, tới tốc độ tối đa (~480 px/s, giá trị khởi điểm) |
| Im lặng | Đứng yên; trong Draw thì nhấc bút |
| App **không chắc** đó là âm nào | **Đứng yên**, không đoán sai hướng |
| Giữ con trỏ trên nút ~0,6 giây | Bấm nút (có vòng tiến trình) |

App luôn hiển thị bằng chữ: âm đang nhận ra, độ tin cậy, trạng thái gate (mở/đóng), bút lên/xuống, mic đang bật. Không có thông tin nào chỉ thể hiện bằng màu.

## 5. App cam kết những gì (12 requirement, viết lại cho dễ đọc)

| # | Nội dung | Ưu tiên |
|---|---|---|
| R1 | Hiệu chỉnh 4 âm tự chạy ≤ 30 giây; lưu hồ sơ giọng cục bộ; xoá được | P0 |
| R2 | Báo cặp âm gần nhau nhất; cảnh báo nếu quá giống; ngưỡng cảnh báo lấy từ bản ghi giọng thật của bạn, không bịa | P0 |
| R3 | Pipeline âm thanh thời gian thực; độ trễ xử lý p95 ≤ 100 ms; nếu âm thanh bị treo thì dừng con trỏ và báo | P0 |
| R4 | Im lặng hoặc app không chắc → **đứng yên**; im lặng 10 giây (số 0 và tiếng ồn phòng bạn) → con trỏ dịch **0 pixel** | P0 |
| R5 | Đo độ chính xác **trên giọng của bạn**: ≥ 85% khung đúng, ≤ 20% khung bị bỏ qua. Dữ liệu tách 3 phần riêng: hiệu chỉnh, tinh chỉnh ngưỡng, chấm điểm | P0 |
| R6 | Code DSP mới phải ra **cùng kết quả** với spike (sai số ≤ 0,00001); task chỉ "xong" khi gate kiểm chứng | P0 |
| R7 | 3 màn hình; con trỏ không ra khỏi khung; nút ≥ 70 px | P0 |
| R8 | Bấm bằng dwell, có vòng tiến trình; mọi nút cần thiết đều dwell được | P0 |
| R9 | Vẽ: Draw/Move, Undo, Clear, Freeze, Export PNG (không dính con trỏ) | P0 |
| R10 | Bài Fitts 12 lượt; bits/s và tỉ lệ lỗi; so với paper 2009, ghi rõ không phải so sánh lâm sàng | P0, cắt đầu tiên nếu trễ tiến độ |
| R11 | Theme Halloween đủ tương phản WCAG AA; dòng "revives UW Vocal Joystick..."; P1: hình bí ngô để đồ theo | P0 (một phần P1) |
| R12 | Không backend, không gửi dữ liệu ra ngoài, chỉ bật mic khi bạn bấm, luôn hiện "Microphone live" và Stop Mic | P0 |

## 6. Con số và nguồn

| Con số | Loại | Nguồn |
|---|---|---|
| 93,6% đúng, độ trễ ~43 ms | **đã đo**: 8 người, mic giả, Chromium | spike VJ |
| 98,6% đúng (offline) | **đã đo**: 93 người, âm sạch | spike VJ |
| ≥ 85% đúng, ≤ 100 ms, 0 px khi im lặng | **mục tiêu** | brief, giống ngưỡng PASS của spike |
| ≥ 0,8 bits/s | **mục tiêu mở rộng**, chưa đo | brief |
| 1,64 / 1,17 bits/s; chuột 3,9–6,2 | **trích dẫn**: CHI 2009, n = 9, 10 buổi | paper Harada et al. |
| Ngưỡng tin cậy 0,7, gate 6+6 dB, tốc độ 6 dB, dwell 600 ms | **khởi điểm**, sẽ thay bằng giá trị tinh chỉnh trên giọng bạn | design.md |

**Chưa đo:** giọng của bạn qua mic laptop thật. Đây là rủi ro lớn nhất.

## 7. Kiểm chứng thế nào

- **Độ chính xác:** chạy lại các bản ghi giọng của bạn qua đúng code DSP trên Node, nên kết quả lặp lại được.
- **Độ trễ, im lặng, quyền riêng tư:** chạy Chromium thật với mic giả phát file WAV. Kiểm tra không có request mạng nào sau khi trang tải xong.
- **Property test** (Kiro sinh từ requirement), ví dụ:
  - Nhận âm thanh theo khối kích thước nào cũng ra cùng kết quả.
  - Undo n lần sau n nét thì canvas trắng.
  - Im lặng thì không di chuyển.
- **Gate theo từng task:** task code chỉ "xong" khi test đi kèm tồn tại và đạt.
- **Verdict "owner acceptance"** chỉ PASS khi có số đo trên giọng thật của bạn. Kết quả từ dữ liệu proxy không được tính.

## 8. Kế hoạch build (14 task)

Các task xen kẽ: một task **code** (Claude/Codex làm) đi đôi với một task **test** (Kiro làm). Bên viết code không được viết test của chính mình.

| Nhóm | Task | Ghi chú |
|---|---|---|
| Khởi động | 1. Khung dự án + stub kiểu · 2. **Công cụ ghi âm ngày 1** cho bạn | Bạn ghi âm ~15 phút: hiệu chỉnh, tinh chỉnh, chấm điểm, im lặng, tiếng ồn phòng |
| DSP | 3–4. Đường xử lý tín hiệu và test, parity với spike · 5–6. Hiệu chỉnh, đánh giá, tinh chỉnh ngưỡng, chấm Fitts và test | Lõi, cần model mạnh hơn |
| Web | 7–8. Mic, pipeline, lưu hồ sơ và test · 9–10. Chế độ, dwell, con trỏ, vẽ, Fitts và test | |
| Giao diện | 11–12. Theme, màn hình, app shell và kiểm tra tương phản | Model rẻ (UI theo spec) |
| Kiểm chứng | 13. Chạy trình duyệt với mic giả · 14. Chuỗi bằng chứng, xác nhận trên giọng bạn, checkpoint cuối | |

## 9. Những gì sắp thay đổi (chờ bạn duyệt G1–G4)

**Lỗi block còn mở từ review (`docs/spec-debate/review1.json`):**
1. Công thức bits/s trong requirements và trong design không khớp nhau.
2. Task 1 không có test đi kèm, nên theo luật thì không bao giờ "xong".
3. Đo độ trễ ở task 13 cần bản ghi giọng của bạn, mà bản ghi chưa có.

**Thay đổi đề xuất từ Phase C (`docs/clarification/DECISIONS.md`):**
- **Dwell chỉ đếm khi im lặng.** Lướt qua nút sẽ không bấm nhầm. Điều này **thay đổi R8.1** hiện tại.
- Vừa màn hình 1366×768 không cần cuộn; tối đa 5 nút hiện cùng lúc, còn lại gom vào "More".
- Stop Mic để riêng một góc, dwell 1,5 giây.
- Bút chỉ nhấc sau 500 ms im lặng; Undo xoá cả nét.
- Fitts báo bits/s có và không có thời gian dwell; bỏ mọi số tự bịa.
- Áp dụng design system "Lantern" (kèm các sửa contrast) và stack đã đề xuất: TypeScript thuần, 0 dependency runtime.
- Spec sẽ được **cắt gọn** (mục tiêu ≤ 60 KB), và bản dễ đọc này sẽ viết lại theo spec cuối.

## 10. Câu hỏi còn mở cho bạn

1. Môi trường demo: laptop, mic, phòng, trình duyệt nào?
2. Ngày ghi âm (~15 phút) có làm được vào ngày đầu sprint không?
3. Nếu thiếu giờ: cắt Fitts (R10) trước, như spec đang ghi, hay cắt thứ khác?
