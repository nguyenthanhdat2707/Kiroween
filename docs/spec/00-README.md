# Bộ Spec cho Human Review — Vocal Joystick Web

> **Trạng thái bộ tài liệu (30/11):** đã viết `01` Sản phẩm, `03` Kiến trúc, `05` UI/UX, `08` Sổ quyết định (D-00 → D-17), thẻ mẫu `R04`. Chưa viết: 11 thẻ yêu cầu còn lại, `04`, `06`, `07`, `09`. Các phần này viết sau khi spec kỹ thuật được sửa theo các quyết định đã duyệt (bước G4), để không phải viết hai lần.
> Spec kỹ thuật (nguồn cho agent): [`.kiro/specs/vocal-joystick/`](../../.kiro/specs/vocal-joystick/) — `requirements.md` · `design.md` · `tasks.md`.

Spec là **hợp đồng kỹ thuật** giữa chủ dự án và các AI agent. Bộ tài liệu này là phần hợp đồng dành cho người: đọc, phản biện, sửa và **phê duyệt** từng quyết định trước khi agent triển khai. Nó không thay thế spec kỹ thuật mà **trỏ thẳng vào** spec kỹ thuật ở từng mục.

---

## 1. Bản đồ tài liệu

```mermaid
graph LR
    R[00 README<br/>cách đọc · đồng bộ] --> P[01 Sản phẩm & phạm vi]
    R --> Q[02 Yêu cầu<br/>12 thẻ R01–R12]
    R --> A[03 Kiến trúc]
    R --> T[04 Thiết kế kỹ thuật<br/>DSP · timing · dữ liệu]
    R --> U[05 UI/UX & Design System]
    R --> V[06 Kiểm thử & quality gate]
    R --> K[07 Kế hoạch triển khai]
    R --> D[08 Sổ quyết định<br/>D-01 … D-nn]
    R --> X[09 Rủi ro & câu hỏi mở]
    Q -. trỏ tới .-> D
    A -. trỏ tới .-> D
    T -. trỏ tới .-> D
    U -. trỏ tới .-> D
```

| File | Trả lời câu hỏi | Spec kỹ thuật tương ứng |
|---|---|---|
| `01-san-pham.md` | Làm cái gì, cho ai, phạm vi tới đâu, hành trình người dùng | requirements.md · Introduction, R1, R7, R12 |
| `02-yeu-cau/R01…R12.md` | Mỗi requirement: nghĩa là gì, vì sao, kiểm chứng thế nào | requirements.md · Requirement 1–12 |
| `03-kien-truc.md` | Các module, luồng dữ liệu, ranh giới, ADR | design.md · Architecture, Design decisions; `docs/clarification/architecture/` |
| `04-thiet-ke-ky-thuat.md` | DSP, gate, latency, tham số, tuning, mô hình dữ liệu | design.md · Design parameters, Components, Data Models |
| `05-ui-ux.md` | Màn hình, tương tác bằng giọng, design system | requirements R7–R11; `docs/clarification/product/` |
| `06-kiem-thu.md` | Property test, fixture, gate, bằng chứng | design.md · Correctness Properties, Testing; `scripts/gate.sh` |
| `07-ke-hoach.md` | Task, thứ tự, ai làm, model nào, sprint | tasks.md |
| `08-quyet-dinh.md` | **Mọi quyết định cần duyệt**, phương án, đánh đổi | design.md · Decision log (sẽ thêm cột D-id) |
| `09-rui-ro.md` | Rủi ro, điều chưa kiểm chứng, câu hỏi cho chủ dự án | requirements.md · Assumptions; design.md · risks |

## 2. Ký hiệu

**Trạng thái bằng chứng** (gắn cho mọi khẳng định quan trọng):

| Nhãn | Nghĩa |
|---|---|
| ✅ **Đã xác minh** | Đo trong repo này (spike, test, gate) — có đường dẫn tới file kết quả |
| 📄 **Theo tài liệu** | Từ paper/tài liệu chính thức — có trích dẫn, chưa tự đo lại |
| 💡 **Đề xuất** | Mục tiêu hoặc lựa chọn do spec đặt ra, chưa có số đo |
| 🔧 **Giá trị khởi điểm** | Con số tạm, sẽ thay bằng giá trị tinh chỉnh trên giọng chủ dự án |
| ❓ **Chưa rõ** | Chưa có bằng chứng |

**Trạng thái quyết định:**

| Nhãn | Nghĩa | Agent được làm gì |
|---|---|---|
| ⏸ **Chờ duyệt** | Đang đề xuất | Không được triển khai |
| 🔒 **Đã duyệt** | Chủ dự án đồng ý | Được triển khai đúng như ghi |
| ✏️ **Sửa theo chủ dự án** | Chủ dự án duyệt kèm sửa đổi | Triển khai bản đã sửa |
| ❌ **Bác bỏ** | Không làm | Không được triển khai |

**Ưu tiên:** P0 = bắt buộc cho MVP · P1 = làm nếu kịp.

## 3. Cấu trúc một thẻ yêu cầu (áp dụng cho R01–R12)

Mỗi thẻ cùng một khung, để đọc thẻ nào cũng biết phải tìm gì ở đâu:

1. **Đầu thẻ** — ưu tiên, trạng thái duyệt, liên kết tới spec kỹ thuật, `spec-hash` lúc viết.
2. **Một câu** — requirement này hứa điều gì với người dùng.
3. **Why** — vì sao cần; bằng chứng.
4. **What** — các tiêu chí chấp nhận viết lại bằng lời thường, **mỗi dòng mang mã tiêu chí gốc** (`R4.3`).
5. **How** — cơ chế (sơ đồ/luồng), tham số liên quan.
6. **Phương án đã cân nhắc** — bảng alternatives, ưu/nhược, vì sao chọn.
7. **Kiểm chứng** — test/property/fixture nào chứng minh, trạng thái hiện tại.
8. **Quyết định cần duyệt** — danh sách D-id liên quan (chi tiết ở `08-quyet-dinh.md`).
9. **Truy vết** — bảng: tiêu chí ↔ property ↔ task ↔ file test.

## 4. Truy vết giữa Human Review và spec kỹ thuật

```mermaid
graph LR
    H[Thẻ người đọc<br/>02-yeu-cau/R04.md] -->|mã tiêu chí R4.x| REQ[requirements.md<br/>Requirement 4]
    REQ -->|Validates| PROP[design.md<br/>Property 16–20]
    PROP -->|Property N| TASK[tasks.md<br/>task 3.2 impl · 4.2 test]
    TASK -->|Owns| CODE[packages/vj-dsp/src/gates.ts …]
    TASK -->|Owns| TEST[packages/vj-dsp/test/gates*.test.ts]
    TEST -->|kết quả| EV[docs/evidence/gates/*.json]
    D[08 Sổ quyết định D-xx] -->|ghi trong Decision log| DES[design.md]
    H -->|D-id| D
```

- Mỗi dòng "What" mang mã tiêu chí gốc (`R4.3`) → tìm thẳng trong `requirements.md`.
- Mỗi quyết định mang mã `D-xx`; spec kỹ thuật ghi lại `D-xx` trong Decision log của `design.md` khi áp dụng.
- Bảng truy vết cuối mỗi thẻ được **sinh tự động** (xem mục 5), không gõ tay.

## 5. Cơ chế đồng bộ (đề xuất — cần duyệt, xem D-00)

**Nguyên tắc: mỗi loại thông tin chỉ có một nguồn chuẩn.**

| Loại thông tin | Nguồn chuẩn | Bên kia làm gì |
|---|---|---|
| Quyết định (chọn gì, vì sao, ai duyệt) | **Human Review** — `08-quyet-dinh.md` | Spec kỹ thuật chỉ ghi `D-xx` + nội dung đã áp dụng |
| Câu chữ chính xác của tiêu chí, tham số, property, task | **Spec kỹ thuật** (Kiro) | Human Review diễn giải bằng lời + trỏ mã; **con số lấy bằng khối sinh tự động** |
| Giải thích What/Why/How, phương án, đánh đổi | **Human Review** | Spec kỹ thuật không chép lại |
| Bằng chứng đo được | `docs/evidence/`, báo cáo spike | Cả hai chỉ trỏ đường dẫn |

**Công cụ: `scripts/spec-sync.py`** (chưa viết — ~1 giờ, chỉ làm khi D-00 được duyệt):

1. **Sinh khối tự động** giữa các dấu `<!-- GEN:tên -->…<!-- /GEN -->` trong file Human Review: danh sách tiêu chí kèm ưu tiên, bảng tham số, ma trận tiêu chí ↔ property ↔ task. Người không sửa tay trong các khối này.
2. **Kiểm tra độ phủ:** mọi mã `R*.*`, `Property N`, task phải xuất hiện ở ít nhất một thẻ Human Review; báo mục bị bỏ sót.
3. **Phát hiện lệch:** mỗi thẻ ghi `spec-hash` của phần spec nó mô tả. Spec kỹ thuật đổi → thẻ bị đánh dấu **STALE** cho tới khi được cập nhật.
4. **Kiểm tra quyết định:** mọi D-xx có trạng thái 🔒 phải xuất hiện trong Decision log của `design.md`; mọi thay đổi trong Decision log phải có D-xx tương ứng đã 🔒. Sai → lỗi.
5. Chạy trong `scripts/gate.sh` (bước `spec_sync`) và trước mỗi lần chủ dự án review.

**Quy trình thay đổi:**

```mermaid
sequenceDiagram
    participant O as Chủ dự án
    participant H as Human Review (08 + thẻ)
    participant C as Coordinator
    participant K as Kiro vj-spec (spec mode)
    participant R as Kiro vj-spec-review
    participant S as spec-sync.py
    O->>H: đọc thẻ, sửa/duyệt D-xx (⏸ → 🔒)
    C->>K: áp dụng D-xx vào requirements/design/tasks (ghi D-xx trong Decision log)
    K->>R: review JSON (block/concern/nit)
    R-->>C: verdict
    C->>S: sinh lại khối GEN, kiểm tra phủ + lệch + D-xx
    S-->>O: diff thẻ đã cập nhật + danh sách STALE = 0
```

Không agent nào được sửa spec kỹ thuật mà không có D-xx đã 🔒 (trừ sửa lỗi chính tả/định dạng). Điều này sẽ được ghi vào steering và `AGENTS.md` khi D-00 được duyệt.

## 6. Cách review

1. Mở `08-quyet-dinh.md`, xử lý các mục ⏸ — đây là việc quan trọng nhất.
2. Đọc thẻ yêu cầu theo ưu tiên (P0 trước). Mỗi thẻ ~1–2 trang.
3. Ghi phản biện ngay dưới mục "Ý kiến chủ dự án" của thẻ hoặc của D-xx.
4. Coordinator chuyển ý kiến thành D-xx mới hoặc sửa D-xx, chạy quy trình ở mục 5.
