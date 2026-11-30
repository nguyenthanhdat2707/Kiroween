# Stage 3 — Đánh đổi kiến trúc (Coordinator)

Nguồn: [C Stage 1 §5–§9](../agent-c/technical-architecture.md), [c-review](../cross-review/c-review.md), [a-review §2](../cross-review/a-review.md), [b-review §2](../cross-review/b-review.md). Sơ đồ chi tiết và giả định chi phí nằm trong báo cáo của C. Tài liệu này chỉ ghi các quyết định và đánh đổi.

## 1. Lớp capture: cái gì giữ được với cơ chế nào

Rút gọn từ ma trận của C (§3–4):

| Lớp | Giữ được bằng | Không giữ được khi chỉ có website công khai |
|---|---|---|
| Diện mạo, nội dung | WACZ/WARC + replay phía client | Resource chưa được capture; trải nghiệm phụ thuộc thời điểm (timing) |
| Dữ liệu | Dump do chủ sở hữu cung cấp | Mọi dữ liệu phía server không xuất ra |
| Tương tác phía client | WACZ, SWF + Ruffle | Tương tác cần response chưa capture |
| Chức năng backend | Source + data + runtime (Wasm, container) | **Không phục hồi được** từ capture công khai; ZIP và AI đều không tạo ra nó (C-C23) |
| Môi trường gốc | Emulation (EaaSI) | Ngoài phạm vi hackathon |

**Hệ quả:**

- Mọi khái niệm hứa "giữ chức năng" đều cần **chủ sở hữu tham gia** (owner-assisted).
- Vì vậy K1 dùng corpus mà chủ sở hữu đã mở giấy phép (PhET), còn K3 cần PI nộp source + data.

## 2. So sánh ba kiến trúc của C sau phản biện

| | C-X1: catalogue + WACZ replay | C-X2: gói chức năng + runtime phía client | C-X3: runtime Linux theo session |
|---|---|---|---|
| Dùng cho | K2, phần giao diện của K3 | **K1** (SWF + Ruffle), **K3** (Datasette Lite / Playground) | Không dùng |
| Chi phí mô hình C cho 100 artifact/tháng (giả định) | ~8 USD hạ tầng + nhân công | ~12 USD hạ tầng + nhân công | ~85 USD hạ tầng + nhân công |
| Server sống phải vá | Không (host tĩnh) | Không | Có (gateway, scheduler) |
| Rủi ro an ninh chính | Script lưu trữ chạy trên origin có phiên đăng nhập → bắt buộc origin replay tách biệt (C-C34, C-C37) | Như X1, cộng engine chạy nội dung cũ (lỗi parser SWF) → pin phiên bản Ruffle, origin riêng, không đăng nhập | Thực thi image không đáng tin trên cloud → cách ly, quota, hủy theo session |
| Sau phản biện | Revised (B): chỉ host tầng (a), tầng (b) thì link-out | Revised (B): **một profile**; Java chỉ qua CDN CheerpJ, nhãn "không độc lập" | **Thu hẹp, ngoài hackathon** (A, C′) |
| Khả thi MVP ~1 tuần | Có điều kiện: cần 3 WACZ có quyền | Có điều kiện: một họ artifact, 1–3 input, kill rule vào cuối ngày 2 | Không, trong thời hạn còn lại |

## 3. Quyết định kiến trúc đề xuất cho K1/K3 (GIẢ THUYẾT, chưa xây)

```mermaid
flowchart LR
  O[Chủ sở hữu hoặc nguồn có giấy phép mở] --> V[Kiểm quyền và closure]
  V --> P[Gói BagIt: bản gốc + derivative + manifest + kết quả kiểm]
  P --> D[Bản bảo tồn: kho có nghĩa vụ<br/>SWH cho source, IA/Archive-It cho WARC]
  P --> A[Access copy: object store có CORS + Range]
  P --> C[Catalogue tĩnh có version + Thẻ độ trung thực]
  C --> E[Trình duyệt người khám phá]
  A --> R[Origin replay tách biệt<br/>Ruffle / ReplayWeb.page / Pyodide]
  R --> E
  AI[AI: nháp chú giải, có người duyệt] -.lớp chú giải riêng.-> C
```

**Đánh đổi đã chấp nhận:**

1. **Hai bản sao, hai vai trò** (c-review K4, b-review xung đột 3).
   - Bản bảo tồn nằm ở kho có nghĩa vụ; nền tảng chỉ giữ tham chiếu + hash.
   - Bản truy cập nằm trên host có CORS.
   - Đánh đổi: nền tảng vẫn giữ byte, nên vẫn có trách nhiệm custody.
   - Kho tổ chức có thể không nhận định dạng: Archive-It không nhận WACZ (B-C50, snippet), SWH chỉ nhận source (C-S2-C10).
2. **Không BYOS thuần.** Chỉ dùng BYOS kèm ký gửi tổ chức (B-M5 + B-M3), vì BYOS đơn lẻ làm link rot quay lại (a-review xung đột 2).
3. **"Độc lập phục hồi" là nhãn phải kiếm được.** Chỉ dùng khi qua bài thử C-C33: một người thứ hai, không dùng catalogue gốc, phục hồi được từ gói.
4. **Lập luận kinh tế:** "không còn server sống phải vá" thay cho "rẻ hơn 97%" (b-review xung đột 8, c-review K5).
   - Mốc so sánh là hosting tĩnh dùng chung (KDL khoảng £600/năm) và SLA khoảng £2.000/năm/dự án (B-C48).
   - Rủi ro: hội đồng có thể chỉ nhìn chi phí.

## 4. Chi phí: điều được và không được nói

- **Được nói** (SUY LUẬN, giả định của C): hạ tầng cho 100 artifact khoảng 8–12 USD/tháng với X1/X2. Access copy khoảng 15–30 USD/tháng cho 1.000 × 1 GB (C-S2-C9). Nhân công lớn hơn hạ tầng từ 20 lần trở lên (C-C32).
- **Không được nói:**
  - "bảo tồn gần như miễn phí";
  - "tiết kiệm 97% so với hosting";
  - bất kỳ con số nào về lượng người dùng.

  Chưa có phép đo capture, latency, hay hóa đơn thật nào.

## 5. An ninh khi phát lại nội dung lịch sử không đáng tin

Từ C §8 và c-review:

- Origin replay tách biệt, không cookie, không phiên đăng nhập. Service Worker bị giới hạn phạm vi.
- Pin phiên bản engine (Ruffle, wabac.js, Pyodide). Không cho nội dung lưu trữ gọi mạng ngoài khi replay.
- Không build hay chạy gói do người lạ nộp trên máy của nhóm. MVP chỉ dùng corpus đã chọn.
- Nội dung lưu trữ có thể chứa prompt injection, nên AI chỉ đọc trong lớp chú giải và kết quả phải qua người duyệt (C-C37).
- **Phép thử residue của K1 cần chạy SWF lịch sử.** Nên chạy trong môi trường cô lập (trình duyệt riêng, hoặc sandbox bubblewrap đã kiểm khả thi) và cần anh/chị duyệt.

## 6. Đóng góp AI so với kỹ thuật thông thường

| Việc | Baseline thông thường | AI có thể thêm gì | Trạng thái |
|---|---|---|---|
| Thẻ độ trung thực, "tổn thất đã biết" (K1) | Danh sách API Ruffle chưa hỗ trợ + kiểm thủ công | Đọc manual/source cũ để nháp danh sách, có trích dòng | GIẢ THUYẾT; chưa đo |
| Liên kết phiên bản quá khứ – hiện tại (K1, K2) | Người giám tuyển ghép cặp | Gợi ý cặp và khác biệt | GIẢ THUYẾT; tiết kiệm giờ chưa đo |
| Ánh xạ MySQL → SQLite, chuyển truy vấn (K3) | Công cụ chuyển đổi schema hiện có | Xử lý phần công cụ bỏ sót, kèm diff + oracle | GIẢ THUYẾT; **đo được nhất** |
| Tái dựng nội dung hay backend bị mất | — | **Không được dùng** (A-C14, C-C40) | Loại trừ |

**Kết luận (SUY LUẬN):** AI ở mọi khái niệm là trợ giúp có kiểm soát, **không chịu tải**. Đây là đánh đổi có chủ ý để giữ tính xác thực. Nó có thể làm điểm Technical Implementation trong mắt giám khảo thấp hơn.
