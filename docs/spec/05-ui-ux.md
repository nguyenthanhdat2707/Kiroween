# 05 — UI/UX và design system

| | |
|---|---|
| Trạng thái | ⏸ Phụ thuộc D-01, D-05, D-06, D-07, D-08, D-09, D-10 (gate G1) |
| Spec kỹ thuật | [requirements.md](../../.kiro/specs/vocal-joystick/requirements.md) R7 (màn hình, con trỏ), R8 (dwell), R9 (vẽ), R10 (Fitts), R11 (theme), R12.7 (chỉ báo mic) |
| Nguồn | `docs/clarification/product/design-system/DESIGN-SYSTEM.md`, `tokens.css`, `components.css`; prototype `docs/clarification/product/prototypes/voicedraw-fitts/`; critique `critique/a11y.md`, `critique/judge.md` |
| Xem trực tiếp | `http://127.0.0.1:8770/prototypes/voicedraw-fitts/index.html`: giữ phím 1–4 = 4 âm, Shift = to hơn, thả phím = im lặng |

## 1. Năm nguyên tắc

| # | Nguyên tắc | Vì sao | Ví dụ áp dụng |
|---|---|---|---|
| 1 | **Trạng thái luôn có chữ.** Màu và hình chỉ bổ sung | Người mù màu và giám khảo xem video đều đọc được | Gate hiện `OPEN`/`CLOSED` kèm ô đặc/rỗng |
| 2 | **To, thưa, đứng yên.** Nút ≥ 72 px, cách nhau 16 px; không gì chuyển động cạnh nút | Con trỏ giọng nói kém chính xác hơn chuột | Bố cục không đổi khi nút bật/tắt |
| 3 | **Im lặng là an toàn.** Im lặng thì mọi thứ dừng; mọi hành động đảo ngược được bằng dwell | Người dùng không có tay để sửa | Clear → Undo khôi phục; không hộp thoại xác nhận |
| 4 | **Theme không được trả giá bằng khả năng tiếp cận** | Vòng 1 cần chủ đề Halloween, nhưng người dùng cần đọc được | Halloween nằm ở màu và hình trang trí `aria-hidden` |
| 5 | **Chỉ một thao tác tay** (Start Mic) | Trình duyệt bắt buộc | Sau đó mọi nút bấm bằng dwell; bàn phím là phương án dự phòng |

## 2. Ba màn hình

Bố cục dưới đây đã áp dụng các đề xuất đang chờ duyệt (D-06: vừa 1366×768, ≤ 5 nút; D-07: Stop Mic tách góc). Prototype hiện tại **chưa** có các sửa này.

**Màn ① Calibrate & Check**

```
┌──────────────────────────────────────────────────────────────────────┐
│ Vocal Joystick · revives UW Vocal Joystick (2005–2011) · không phải  │
│ thiết bị y tế                                       ● MIC LIVE       │
├──────────────────────────────────────────────────────────────────────┤
│  [ Start Mic ]  ← chỉ trước khi mic bật (nút bấm tay ≥ 44 px)          │
│                                                                      │
│  1 Im lặng      OK                                                   │
│  2 "ee"  ↑      OK                                                   │
│  3 "ah"  ↓      ▓▓▓▓▓▓▓▓░░  16/20 khung   (đếm ngược · tự chuyển)    │
│  4 "oo"  ←      đang chờ                                             │
│  5 "er"  →      đang chờ                                             │
│                                                                      │
│  Cặp giống nhau nhất: "ah" ↔ "er"  (khoảng cách 1,42)                 │
│  [ Thu lại "er" ]  [ Vẫn tiếp tục ]           [ Next screen ▶ ]       │
│                                                              [■ Stop]│
└──────────────────────────────────────────────────────────────────────┘
```

**Màn ② Voice Studio**

```
┌──────────────────────────────────────────────────────────────────────┐
│ VOICE STUDIO · bút: XUỐNG · chế độ: DRAW              ● MIC LIVE     │
├──────────────────────────────────────────────┬───────────────────────┤
│                                              │ [ Draw / Move ]  ◔    │
│        (canvas vẽ)                           │ [ Undo ]              │
│              ◎ ↑ ee 91%   ← nhãn cạnh con trỏ │ [ Freeze 3s ]         │
│                                              │ [ Export PNG ]        │
│                                              │ [ More … ]  → Clear,  │
│                                              │   Recalibrate, Next   │
├──────────────────────────────────────────────┴───────────────────────┤
│ Âm: ↑ "ee" · Tin cậy 91% ▏ngưỡng · Gate im lặng OPEN · Gate tin cậy OPEN│
│ · Độ to +4,1 dB                                              [■ Stop]│
└──────────────────────────────────────────────────────────────────────┘
```

**Màn ③ Fitts Benchmark**

```
┌──────────────────────────────────────────────────────────────────────┐
│ FITTS BENCHMARK · lượt 4/12                           ● MIC LIVE     │
├──────────────────────────────────────────────────────────────────────┤
│                         ( mục tiêu 70–110 px )                       │
│             ◎                                                         │
├──────────────────────────────────────────────────────────────────────┤
│ Kết quả (sau 12 lượt): __ bits/s gồm thời gian dừng · __ bits/s trừ   │
│ thời gian dừng · lỗi __%  · nguồn: đo / proxy                         │
│ Paper CHI 2009 (n = 9, 10 buổi): 1,64 · 1,17 · chuột 3,9–6,2 bits/s   │
│ "Không phải kết quả lâm sàng, không so sánh với nhóm nào"             │
│                                              [ Next screen ▶ ] [■ Stop]│
└──────────────────────────────────────────────────────────────────────┘
```

Màn Fitts chỉ hiện số sau khi đo thật (D-09). Prototype và concept từng ghi "Err: 8%" và "0.94 bits/s": đó là số không đo, nên đã bỏ.

## 3. Điều khiển bằng giọng

| Người dùng làm | App phản hồi | Spec |
|---|---|---|
| Phát âm 1/2/3/4 | Con trỏ đi lên/xuống/trái/phải; nhãn cạnh con trỏ `↑ ee 91%`; ô la bàn sáng | R4.4, R4.9 |
| Phát to hơn | Đi nhanh hơn, tới trần tốc độ (🔧 480 px/s) | R4.5, D-04 |
| Im lặng | Đứng yên; gate hiện `CLOSED` | R4.2 |
| Phát âm nhưng app không chắc | Đứng yên; vạch ngưỡng trên thanh tin cậy cho thấy lý do | R4.3, D-03 |
| Đưa con trỏ vào nút rồi **ngừng phát âm** | Vòng dwell chạy 0,6 s → bấm | R8.1 sửa theo **D-01** |
| Lướt qua nút khi đang phát âm | Không bấm | D-01 |
| Dừng trên Stop Mic | Vòng dwell chạy 1,5 s → tắt mic | D-07 |
| Thở ngắn khi đang vẽ | Bút vẫn xuống; chỉ nhấc sau 500 ms im lặng | D-08 |

**Dwell: trước và sau D-01**

```mermaid
flowchart LR
    subgraph Hiện tại R8.1
        a1[Con trỏ vào nút] --> a2[Đếm thời gian ngay,<br/>kể cả khi đang đi] --> a3[0,6 s → bấm<br/>có thể bấm nhầm khi lướt qua]
    end
    subgraph Đề xuất D-01
        b1[Con trỏ vào nút] --> b2{Gate im lặng đóng?}
        b2 -- chưa --> b1
        b2 -- rồi --> b3[Đếm 0,6 s] --> b4[Bấm]
    end
```

## 4. Phản hồi trên màn hình

| Tín hiệu | Cách hiện | Lý do |
|---|---|---|
| Gate im lặng | Ô `OPEN`/`CLOSED`, đặc/rỗng, cập nhật mỗi khung | Phân biệt "nói nhỏ quá" với "nhận sai âm" |
| Độ tin cậy | Số % + thanh có **vạch ngưỡng** | Cho thấy vì sao con trỏ không đi dù gate đang mở |
| Âm hiện tại | `↑ "ee" (up)` trên HUD, nhãn cạnh con trỏ, la bàn | Mắt vẫn ở chỗ đang vẽ |
| Vòng dwell | Vòng trong nút chạy theo chiều kim đồng hồ; viền đổi màu khi hover; viền nét đứt khi phải rời nút mới bấm lại được | Thấy trước sắp bấm, kịp tránh |
| Mic | `● MIC LIVE` / `○ MIC OFF`, góc phải trên, mọi màn hình | Quyền riêng tư (R12.7) |
| Âm thanh bị treo | Banner lỗi `role=alert`, đọc một lần | R3.10 |
| Trình đọc màn hình | Một vùng `role=status`, chỉ đọc sự kiện (đổi màn, bấm, đổi chế độ, kết quả hiệu chỉnh), không đọc số mỗi khung | Tránh đọc tràn |
| Không âm thanh phản hồi | — | Mic tắt khử tiếng vọng, loa sẽ lọt vào mic |

## 5. Design system "Lantern" (D-10)

| Nhóm | Giá trị | Bằng chứng |
|---|---|---|
| Nền / mặt / nổi | `#0B0A12` / `#16141F` / `#221F2E` | — |
| Chữ / chữ phụ | `#F4F1EA` (17,46:1) / `#BDB7CC` (10,14:1) | ✅ đo tương phản bằng script |
| Viền điều khiển | `#6E6884` (3,73:1, đạt ≥ 3:1) | ✅ |
| Nhấn (bí ngô): nút chính, vòng dwell, mực vẽ | `#FF8A3D` (8,40:1) | ✅ |
| Viền focus (nến) | `#FFD166` (13,66:1), luôn có khe 3 px màu nền | ✅ |
| Trạng thái mở / đóng / cảnh báo / lỗi + mic | `#5EE6A8` / `#A39DB5` / `#FFC24B` / `#FF7A7A` | ✅ tất cả ≥ 7,5:1 trên nền |
| 4 âm | `#8FB8FF` `#FFB86B` `#C9A8FF` `#6FE3D0`, luôn kèm mũi tên và nhãn | ✅ ≥ 9,8:1 |
| Font | `system-ui`, số dùng `ui-monospace` để không nhảy | không tải font ngoài |
| Cỡ chữ | 16 tối thiểu · 18 HUD và nút · 24 tiêu đề · 32 số lớn | 14 px chỉ cho chú thích (critique: chữ trạng thái đang 14 px → phải lên 16) |
| Nút | ≥ 72 px, cách 16 px; nút bấm tay trước khi bật mic ≥ 44 px | |
| Chuyển động | 120 ms đổi trạng thái, 200 ms đổi màn; 0 ms khi hệ thống yêu cầu giảm chuyển động; tối đa 1 hiệu ứng trang trí mỗi màn | WCAG 2.3.1 |

**Phương án design system đã xét**

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| **A. Lantern** (tối, nhấn ấm) | Halloween đến từ màu, không đến từ hiệu ứng; tương phản cao; đọc rõ khi quay video trong phòng tối | Giao diện tối phải cẩn thận với viền 3:1 | Đề xuất |
| B. Sáng, trung tính kiểu y tế | Quen thuộc, dễ đạt tương phản | Yếu về chủ đề (vòng 1); chói khi quay | Bỏ |
| C. Skin ma quái đầy đủ (texture, nhấp nháy, phát sáng, font đặc biệt) | Chủ đề mạnh | Nhấp nháy và phát sáng hỏng reduced-motion, khó đọc; font cần CDN | Bỏ; chỉ cho phép trong lớp trang trí |
| D. Chỉ dùng chế độ tương phản cao của hệ điều hành | Tiếp cận tối đa | Không phải một thiết kế | Hỗ trợ như một chế độ, không làm mặc định |

**Lỗi phải sửa trước khi dùng:** xem bảng trong D-10 (vòng dwell < 3:1, vòng biến mất khi nút bật, chữ 14 px, live region đọc mỗi khung, chưa có lớp trang trí, thiếu xác nhận "đã lưu").

## 6. Kiểm tra khả năng tiếp cận

| Kiểm tra | Cách kiểm | Spec | Trạng thái |
|---|---|---|---|
| Tương phản mọi cặp token | Vitest tính tỉ lệ từ token | R11.2–R11.4 | ❓ chưa viết |
| Nút ≥ 70 px | Property test bố cục | R7.6 | ❓ |
| Trạng thái có chữ | Playwright đọc DOM | R11.8, R4.9 | ❓ |
| Vừa 1366×768 không cuộn | Playwright đặt viewport | D-06 | ⏸ chờ duyệt |
| Không đọc tràn | Đếm thông báo `role=status` trong một phiên | D-10 | ⏸ |
| Một vòng đời hoàn toàn bằng giọng | Thử thủ công với mic thật | — | ❓ cần buổi thử của chủ dự án |

## 7. Câu hỏi cho chủ dự án

1. Màn hình dùng để quay demo có độ phân giải bao nhiêu? (D-06 đang giả định 1366×768.)
2. Nút 72 px hay 96 px ở mọi nơi? 96 px dễ trỏ hơn nhưng chiếm chỗ của canvas.
3. Có giữ phím 1–4 làm chế độ dự phòng trong sản phẩm thật (để demo khi phòng ồn), hay chỉ có trong prototype?

## Ý kiến chủ dự án

> _…_
