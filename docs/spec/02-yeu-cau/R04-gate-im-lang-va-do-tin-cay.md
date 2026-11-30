# R04 — Gate im lặng và gate độ tin cậy

| | |
|---|---|
| Ưu tiên | **P0** |
| Trạng thái duyệt | ⏸ Chờ duyệt (thẻ mẫu định dạng) |
| Spec kỹ thuật | [requirements.md · Requirement 4](../../../.kiro/specs/vocal-joystick/requirements.md#requirement-4-voice-activity-gate-and-motion-gate) (R4.1–R4.10) · [design.md · Design decisions → Voice gate](../../../.kiro/specs/vocal-joystick/design.md#design-decisions) · [design.md · Design parameters](../../../.kiro/specs/vocal-joystick/design.md#design-parameters) · Property 16–20 |
| spec-hash lúc viết | requirements `ae61560c84bd` · design `1f916d3bcca4` · tasks `2cdf26ffc88d` |
| Quyết định liên quan | D-01 (dwell chỉ đếm khi im lặng — ảnh hưởng gián tiếp), D-02 (gate hai mức), D-03 (gate độ tin cậy top-1), D-04 (tốc độ theo độ to) |

## Một câu

**Khi bạn im lặng, hoặc khi app không chắc bạn vừa phát âm nào, con trỏ đứng yên — app thà không đi còn hơn đi sai.**

## Why — vì sao cần

- Người dùng không có tay để "kéo lại" khi con trỏ chạy sai; một lần đi sai có thể vẽ hỏng tranh hoặc bấm nhầm nút. Vì vậy **sai im lặng tốt hơn sai hành động**.
- 📄 Paper gốc (Harada et al., CHI 2009) ghi người dùng thiếu phản hồi tức thời về độ tin cậy và âm lượng — R4.9 lấp chỗ này bằng cách luôn hiển thị trạng thái gate.
- ✅ Spike cho thấy tiếng ồn có ảnh hưởng thật: babble ở 0 dB làm độ chính xác tụt từ 98,6% xuống 83,6% (`spikes/vj/REPORT.md` §3.1). Gate là lớp chặn để các khung nhiễu này không biến thành chuyển động.

## What — app phải làm gì (viết lại từ tiêu chí gốc)

| Mã | Nội dung bằng lời | Trạng thái |
|---|---|---|
| R4.1 | Độ to của mỗi khung được tính **một cách duy nhất** (RMS trên âm thanh gốc, chưa qua lọc nhấn cao tần), dùng chung cho hiệu chỉnh, gate và tốc độ | 💡 |
| R4.2 | Gate im lặng **đóng** → vận tốc = 0, bất kể app nghĩ là âm gì | 💡 |
| R4.3 | Độ tin cậy dưới ngưỡng → vận tốc = 0 | 💡 |
| R4.4 | Cả hai gate mở → con trỏ đi theo hướng của âm có xác suất cao nhất | 💡 |
| R4.5 | Tốc độ = 0 ở mức "thả", tăng dần theo độ to, đạt tối đa ở mức thả + Speed_Range, không vượt tối đa | 💡 |
| R4.6 | Bắt đầu từ trạng thái đóng, chuỗi khung nào không vượt mức "vào" thì tổng dịch chuyển = 0 | 💡 |
| R4.7 | Hai file im lặng 10 giây (im lặng số, tiếng ồn phòng bạn) → **0 lần cập nhật vận tốc khác 0, 0 pixel dịch chuyển** | 💡 mục tiêu · file tiếng ồn phòng ❓ chưa có |
| R4.8 | Ngưỡng tin cậy, khoảng cách hai mức gate, Speed_Range được **tinh chỉnh trên bản ghi giọng của bạn** và chốt trước khi chấm điểm | 💡 |
| R4.9 | Luôn hiển thị âm hiện tại, độ tin cậy, trạng thái từng gate — bằng chữ, cập nhật mỗi khung | 💡 |
| R4.10 | Độ to nằm giữa hai mức → gate giữ nguyên trạng thái trước (trễ/hysteresis) | 💡 |

## How — cơ chế

**Mỗi khung âm thanh (10 ms) đi qua hai cửa:**

```mermaid
flowchart LR
    F[Khung âm 25 ms<br/>mỗi 10 ms] --> E[Tính độ to<br/>RMS gốc, dB]
    F --> M[MFCC → xác suất 4 âm]
    E --> VG{Gate im lặng<br/>hai mức}
    M --> MG{Gate tin cậy<br/>top-1 ≥ ngưỡng?}
    VG -- đóng --> Z[Vận tốc = 0]
    MG -- dưới ngưỡng --> Z
    VG -- mở --> AND{Cả hai mở?}
    MG -- đạt --> AND
    AND -- có --> V[Hướng = âm thắng<br/>Tốc độ = hàm độ to]
```

**Gate im lặng hai mức** (D-02):

```
 độ to (dB)
   ▲
   │        ┌──────── mở khi VƯỢT mức VÀO
   │ VÀO  ──┼──────────────────────────────   = THẢ + Gate_Margin (🔧 6 dB)
   │        │   vùng giữa: giữ nguyên trạng thái
   │ THẢ  ──┼──────────────────────────────   = mức im lặng + Release_Headroom (🔧 6 dB)
   │        └──────── đóng khi XUỐNG TỚI mức THẢ (tốc độ = 0 tại đây)
   │ mức im lặng (đo 2 s đầu hiệu chỉnh, phân vị 90)
   └──────────────────────────────────────────► thời gian
```

**Tốc độ theo độ to** (D-04): 0 tại mức THẢ → tăng tuyến tính → tối đa (🔧 480 px/s) tại THẢ + Speed_Range (🔧 6 dB).

**Tham số liên quan**

<!-- GEN:params R4 — sẽ do spec-sync.py sinh; bản dưới chép tay từ design.md cho thẻ mẫu -->
| Tham số | Giá trị | Nhãn | Nguồn |
|---|---|---|---|
| Thống kê mức im lặng | phân vị 90 (nearest rank) trên đoạn im lặng | 🔧 | spike `live-test.html` |
| Release_Headroom_dB | 6 dB | 🔧 không có số đo nào đứng sau | design.md |
| Gate_Margin_dB | 6 dB | 🔧 tổng 12 dB = mặc định một mức của spike, chưa từng kiểm chứng | design.md |
| Confidence_Threshold | 0,7 | 🔧 điểm xuất phát tuỳ ý | design.md |
| Speed_Range_dB | 6 dB | 🔧 | design.md, SYNTHESIS |
| Max_Speed | 480 px/s | 🔧 | design.md |
<!-- /GEN -->

**Cách tinh chỉnh** (chạy trên Node, chỉ dùng bản ghi "tinh chỉnh" của bạn):

| Tham số | Lưới thử | Chọn thế nào |
|---|---|---|
| Headroom + Margin | 0–18 dB, bước 1 dB | Tổng nhỏ nhất mà cả hai file im lặng cho 0 chuyển động **và** tỉ lệ khung bị bỏ ≤ 0,2 |
| Ngưỡng tin cậy | 0,40–0,95, bước 0,05 | Giảm tối đa tỉ lệ đi sai, với điều kiện tỉ lệ "đứng yên vì không chắc" ≤ 0,2 |
| Speed_Range | {6, 12, 18, 24} dB | Giá trị lớn nhất để một khung có tiếng điển hình đạt ≥ nửa tốc độ tối đa |

Kết quả ghi vào `docs/evidence/tuning/thresholds.json` và **chốt trước** khi chấm bản ghi "chấm điểm".

## Phương án đã cân nhắc

**Gate im lặng (D-02)**

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| Một mức (spike) | Đơn giản nhất | Độ to dao động quanh ngưỡng → gate bật/tắt liên tục, nét vẽ đứt | Không chọn |
| **Hai mức có trễ** | Chống "nhấp nháy"; thêm 1 tham số + 1 property test | Phải tinh chỉnh thêm Gate_Margin | **Đề xuất** (ghế A, B đồng ý; C muốn hoãn) |
| Ngưỡng thích nghi theo nhiễu nền | Chịu được phòng ồn thay đổi | Phức tạp, khó test, dễ "học" luôn giọng người dùng thành nhiễu | Không làm trong deadline |

**Gate độ tin cậy (D-03)**

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| **Xác suất top-1 ≥ ngưỡng** | Dễ hiểu, khớp spec, khớp cách spike chấm | Âm "lưng chừng giữa hai âm" bị đứng yên | **Đề xuất** |
| Chênh lệch top-1 − top-2 | Phân biệt tốt hơn khi 2 âm gần nhau | Thêm định nghĩa, chưa có số đo | Không chọn |
| Trộn hướng theo xác suất (Glide của concept C3) | Đi chéo, mượt | Critique chỉ ra: đi nhanh ở khung mà top-1 đã chặn → vi phạm "thà đứng yên" | P1, chỉ sau khi thử bằng mic thật |

**Tốc độ (D-04)**

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| **Tuyến tính có trần** | Đơn điệu, dễ test | Phụ thuộc Speed_Range chưa đo | **Đề xuất** |
| Hai cấp tốc độ (concept C2) | Dễ kiểm soát | Nhảy 3,2× ở một mức → vượt mục tiêu (critique a11y) | Không chọn |
| Tốc độ cố định | Không cần nói to → ít mệt giọng | Mất kênh tốc độ | Cân nhắc làm tuỳ chọn P1 |

## Kiểm chứng

| Kiểm cái gì | Bằng gì | Trạng thái hiện tại |
|---|---|---|
| Hysteresis, vận tốc 0 khi gate đóng, hướng theo âm thắng, đường tốc độ, im lặng không dịch chuyển | Property 16–20 (fast-check, Node) — task 4.2 | ❓ chưa viết |
| 0 pixel trên 2 file im lặng 10 s | Playwright + mic giả — task 13.2 | ❓ chưa viết; file tiếng ồn phòng cần bạn ghi ngày 1 |
| Hiển thị trạng thái gate bằng chữ | Playwright — task 13.2 | ❓ |
| Tham số tinh chỉnh có ghi bằng chứng | `thresholds.json` + verdict owner — task 14 | ❓ cần bản ghi của bạn |

## Quyết định cần bạn duyệt

- **D-02** Gate hai mức có trễ — ⏸
- **D-03** Gate độ tin cậy dùng top-1 — ⏸
- **D-04** Tốc độ tuyến tính có trần, Speed_Range khởi điểm 6 dB — ⏸

## Ý kiến chủ dự án

> _(ghi phản biện / sửa đổi ở đây)_

## Truy vết

<!-- GEN:trace R4 — sẽ do spec-sync.py sinh; bản dưới chép tay cho thẻ mẫu -->
| Tiêu chí | Property | Task code | Task test | File test (dự kiến) |
|---|---|---|---|---|
| R4.1 | 1 | 3.1 | 4.1 | `packages/vj-dsp/test/energy*.test.ts` |
| R4.2, R4.3 | 17 | 3.2 | 4.2 | `packages/vj-dsp/test/gates*.test.ts` |
| R4.4 | 18 | 3.2 | 4.2 | `packages/vj-dsp/test/runtime*.test.ts` |
| R4.5 | 19 | 3.2 | 4.2 | `packages/vj-dsp/test/gates*.test.ts` |
| R4.6 | 20 | 3.2 | 4.2 | `packages/vj-dsp/test/runtime*.test.ts` |
| R4.7, R4.9 | — | 7, 11 | 13.2 | `apps/web/e2e/*.spec.ts` |
| R4.8 | — | 5 (tuning) | 6, 14 | `packages/vj-dsp/test/tuning*.test.ts` |
| R4.10 | 16 | 3.2 | 4.2 | `packages/vj-dsp/test/gates*.test.ts` |
<!-- /GEN -->
