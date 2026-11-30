# Pre-registration V4 — Agent B (DESK test)

**Ngày đăng ký trước:** 2026-11-27 (+07). Viết xong **trước khi** điền hồ sơ giá trị hoặc áp dụng hai chính sách E1 và E1+ lên 18 trường hợp. Không chỉnh sửa nội dung phía trên sau khi bắt đầu đánh giá (mọi thay đổi nếu có phải ghi vào mục `Deviation` có ngày ở cuối tệp).

**Bản chất kiểm chứng:** **DESK** (phân tích định chuẩn trên dữ liệu đã có trong `TV/w2/results.csv`, `TV/w2/report.md`, `TV/w3/e5/report.md` và các URL nguồn được chính các tệp này trích dẫn; không thực thi mã tải về).

---

## 1. Cấu trúc Hồ sơ giá trị (`value_profile`) và quy tắc điền

Mỗi trường hợp trong 18 ca (17 dòng của `TV/w2/results.csv` + 1 ca riêng cho trạng thái hậu kiểm chứng E5 của Synergy trong `TV/w3/e5/report.md`) được điền đầy đủ các trường sau **trước khi** chạy luật quyết định của E1 hoặc E1+. Mọi trường thiếu chứng cứ ghi rõ `CHƯA RÕ`.

| Trường | Giá trị hợp lệ | Cách điền từ chứng cứ |
|---|---|---|
| `case_id`, `name` | `V4-01`..`V4-18` | Tên ứng viên theo `TV/w2/results.csv` (hàng 2–18) và `Synergy (E5)` từ `TV/w3/e5/report.md`. |
| `retirement_status` | `retired` \| `active_live` \| `active_superseded` \| `CHƯA RÕ` | Đọc `retired_evidence`, `verdict` trong `results.csv` và kiểm tra README/URL trích dẫn nếu cần. |
| `rights_status` | `open_compatible` \| `nc_or_nd_restricted` \| `missing_or_unknown` | `open_compatible` nếu cả mã và dữ liệu đều có giấy phép mở không NC/ND (MIT, Apache-2.0, LGPL-3.0, CC-BY-4.0); `nc_or_nd_restricted` nếu có NC hoặc ND hoặc hạn chế nhạy cảm; `missing_or_unknown` nếu thiếu LICENSE mã hoặc thiếu giấy phép dữ liệu. |
| `artifacts_present` | `{source, loadable_db_dump, derived_data_only, external_asset_needed}` | Đọc `source_url`, `data_url`, `db_engine`, `reject_reason`. |
| `tech_blockers_k3a` | Danh sách tường minh | Các rào cản K3a đã biết: `no_source`, `no_loadable_dump`, `ext_service_solr_es_iiif`, `py2_or_native_core`, `size_gt_200mb`, `incomplete_repo_or_schema_mismatch`, `rights_blocked`, `active_not_retired`. |
| `tech_blockers_k3b` | Danh sách tường minh | Các rào cản K3b đã biết: `no_public_data_at_all`, `size_gt_200mb`, `rights_blocked`, `active_not_retired`. |
| `user_relied_behaviours` | Danh sách hành vi + trích nguồn \| `CHƯA RÕ` | Các hành vi, truy vấn, view/đồ thị, trích dẫn hoặc dữ liệu mà người dùng phụ thuộc theo tài liệu dự án/README/Zenodo/E5. Nếu tài liệu đã đọc không đủ căn cứ, ghi `CHƯA RÕ`. |
| `core_value_class` | `interactive_app_behaviour` \| `data_access_query` \| `native_compute_core` \| `CHƯA RÕ` | Phân loại giá trị cốt lõi: `interactive_app_behaviour` nếu cốt lõi gắn chặt giao diện/tính năng ứng dụng (đồ thị mạng tương tác, đối chiếu ảnh IIIF, tìm kiếm toàn văn Solr/ES); `data_access_query` nếu người dùng chủ yếu tra cứu/lọc/trích xuất bảng dữ liệu; `native_compute_core` nếu cốt lõi là tính toán native/Python 2 không chạy được trong Wasm; `CHƯA RÕ` nếu thiếu chứng cứ. |
| `k3a_preserves_core` | `yes` \| `partial_core_intact` \| `no` \| `CHƯA RÕ` | K3a trên Wasm có giữ được giá trị cốt lõi không. |
| `k3b_preserves_core` | `yes` \| `no` \| `CHƯA RÕ` | K3b (chỉ bảng dữ liệu trong Datasette Lite) có giữ được giá trị cốt lõi không (`no` nếu cốt lõi là `interactive_app_behaviour` hoặc `native_compute_core`). |

---

## 2. Luật quyết định vận hành cho hai chính sách

Áp dụng **nguyên văn** định nghĩa trong đề bài V4, chuẩn hóa thành luật tất định trên hồ sơ ở Mục 1:

### Chính sách E1 — Fidelity Ladder (Thang độ trung thực)
1. **Thử `K3a`:** Chọn **`K3a`** nếu `tech_blockers_k3a` rỗng (tức đủ source + loadable DB dump + `open_compatible` + không cần Solr/ES/IIIF/native core + `dump_size_mb <= 200` + `retirement_status == retired`).
2. **Nếu K3a bị chặn (`tech_blockers_k3a` khác rỗng), thử `K3b`:** Chọn **`K3b`** nếu `tech_blockers_k3b` rỗng (có dữ liệu công khai dạng SQL/CSV/derived export nạp được vào SQLite/Datasette + `open_compatible` + `size <= 200 MB` + `retirement_status == retired`).
   - *Ghi chú đối chứng không khoan nhượng:* Luật thang mặc định **không** có bước kiểm giá trị cốt lõi và **không** có trạng thái `request_missing_artifacts`.
3. **Nếu K3b cũng bị chặn:** Trả **`refuse`**.

### Chính sách E1+ — Value-First (Giá trị cốt lõi trước)
Áp dụng theo đúng thứ tự sau khi đã điền `value_profile`:
1. **Cổng từ chối cứng (Hard Refuse):** Trả **`refuse`** ngay nếu xảy ra một trong các điều kiện không thể cứu bằng xin bổ sung thông thường:
   - `retirement_status` là `active_live` hoặc `active_superseded` (hệ thống đang sống hoặc đã có bản kế nhiệm công khai hoạt động — không phải ca hồi sinh).
   - `rights_status == nc_or_nd_restricted` (giấy phép NC/ND hoặc dữ liệu nhạy cảm cấm tái phân phối công khai).
   - `size_gt_200mb` (dữ liệu vượt giới hạn Wasm trình duyệt ở mức nhiều GB không khả thi cho pipeline).
   - Giá trị cốt lõi đòi hỏi `ext_service_solr_es_iiif` hoặc `native_compute_core` không thể tái tạo trong Wasm **và** `k3b_preserves_core == no` (tức dù có bổ sung dump cũng không thể giữ giá trị cốt lõi).
2. **Cổng thiếu bằng chứng / thiếu hiện vật (`request_missing_artifacts`):** Nếu không rơi vào (1), trả **`request_missing_artifacts`** (ghi rõ từng hiện vật/xác nhận cần xin từ chủ sở hữu) khi xảy ra một trong các trường hợp:
   - `core_value_class == CHƯA RÕ` hoặc `k3a_preserves_core == CHƯA RÕ` hoặc `k3b_preserves_core == CHƯA RÕ` (thiếu thông tin để kết luận người dùng dựa vào gì — ví dụ trường hợp mới chỉ có hồ sơ metadata ở E3 hoặc chưa rõ tính năng Python 2 là lõi hay phụ).
   - Thiếu `loadable_db_dump` hoặc thiếu `open_compatible` licence (`missing_or_unknown`) trên một dự án đã ngừng (`retired`) chưa có rào cản cứng nào ở (1).
3. **Chọn chiến lược giữ giá trị cốt lõi:**
   - Nếu `core_value_class == data_access_query` và `k3b_preserves_core == yes` và `tech_blockers_k3b` rỗng → chọn **`K3b_direct`** (không tốn công vá/chạy K3a).
   - Nếu `core_value_class == interactive_app_behaviour` (hoặc cần cả app + data) và `k3a_preserves_core in {yes, partial_core_intact}` và `tech_blockers_k3a` rỗng → chọn **`K3a`**.
   - Nếu `core_value_class == interactive_app_behaviour` nhưng `tech_blockers_k3a` khác rỗng và `k3b_preserves_core == no` → **`refuse`** (không hạ bừa xuống K3b làm biến dạng mục tiêu).

---

## 3. Tiêu chí đánh giá từng ca (7 cột bắt buộc)

Mỗi dòng trong bảng 18 ca sẽ chấm:
- `(a)` Quyết định của **E1** (`K3a | K3b | refuse`)
- `(b)` Quyết định của **E1+** (`K3a | K3b_direct | request_missing_artifacts | refuse`)
- `(c)` **Phân kỳ (Divergence):** `yes` nếu `(a) != (b)` (tính cả trường hợp `K3b` fallback vs `K3b_direct`, và phân biệt rõ phân kỳ *hành động* vs phân kỳ *chọn K3b trực tiếp*), `no` nếu trùng.
- `(d)` **Rủi ro thành công giả (False-success risk):** `yes` nếu chính sách kết luận bảo tồn được (`K3a` hoặc `K3b`/`K3b_direct`) trong khi một giá trị cốt lõi đã biết (`core_value_class` / hành vi cốt lõi) bị mất hoặc chưa xác minh là còn giữ được; `no` nếu ngược lại.
- `(e)` **Xin bổ sung hiện vật (`request_missing_artifacts`):** `yes/no` cho mỗi chính sách khi bằng chứng/tài sản còn thiếu nhưng chưa có lý do từ chối vĩnh viễn.
- `(f)` **Chọn K3b trực tiếp (`K3b_direct`):** `yes/no` khi giá trị cốt lõi là truy cập dữ liệu.
- `(g)` **Từ chối đúng lúc (`refuse`):** `yes/no` khi giá trị cốt lõi không thể bảo tồn (giấy phép NC/ND, dịch vụ ngoài, native code lõi, app còn sống, quá cỡ).

---

## 4. Ghi chú kiểm soát thiên lệch (Bias control)

Tôi đã ủng hộ `E1+` ở Vòng 2 (`r2-position.json`: `CONDITIONAL GO`), nên có nguy cơ thiên lệch theo hướng:
1. Gán nhãn `interactive_app_behaviour` quá rộng để tạo ra nhiều ca "false-success" giả cho E1; hoặc
2. Coi `request_missing_artifacts` luôn tốt hơn `refuse` dù thực tế E3 cho thấy nhiều lab đã ngừng cấp quyền hoặc mất dữ liệu vĩnh viễn.

**Biện pháp chế ngự:**
- Điền toàn bộ 18 hồ sơ giá trị ở một bảng riêng trước khi chạy luật (bước kiểm tra bằng script Python cục bộ trên file JSON của chính tôi).
- Chỉ dùng bằng chứng văn bản trong `TV/w2/`, `TV/w3/e5/` và các README/Zenodo được chính các tệp này trích dẫn; không suy diễn công dụng người dùng nếu README không nêu.
- Ghi một mục riêng phân tích trung thực mọi trường hợp **E1+ tệ hơn E1** hoặc làm tăng chi phí điều tra mà không đổi quyết định cuối cùng.
