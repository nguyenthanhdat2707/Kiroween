# Phản biện chéo Vòng 2 — Agent A

**Ngày:** 2026-11-26 · **Quy ước tên:** `A-E1` (pipeline K3a→K3b + AI copilot + Kiro hooks + E2), `B-E1` (workbench PHP/MySQL K3a + fallback K3b + subset), `C-E1` (thang T0–T4 + shim MySQL-on-SQLite + oracle Wayback), `D-E` (workbench theo recipe, 1 adapter Synergy).

---

## Phản biện Agent B

- **Điểm mạnh:** `B-C7`, `B-C16` chỉ đúng K1 và K3 là các công cụ tách rời và 8 ngày không đủ cho Option C; `B-C6` tóm đúng các lỗi im lặng của E4/E5.
- **Lỗi nâng nhãn & trôi nguồn (`B-C5`, ĐÃ KIỂM NGUỒN):** B gán `B-C5` nhãn **ĐÃ XÁC MINH** khi dẫn `business-and-sustainability.md` cho số Ruffle 77.723 user Firefox, Archive-It 2.100 USD/128 GB và SLA KDL £2.000/năm. Mở trực tiếp `RES/runs/2026-11-26-mission-heritage-resurrection/agent-b/business-and-sustainability.md` cho thấy: (i) Ruffle 77.723 ở dòng 90, 130 chỉ là **SUY LUẬN (snippet)** (`B-C19`), không phải ĐÃ XÁC MINH; (ii) `B-C5` ở nguồn gốc thực ra là nghiên cứu Pew link rot (38%), còn SLA £2.000/năm là `B-C48` trong `product-concepts.md`.
- **Chấm AI quá lạc quan (`B-C10`):** B gắn `B-C10` nhãn **GIẢ THUYẾT** nhưng vẫn cho `B-E1` **4/5 điểm `real_value_of_ai`** — cao nhất cả 4 agent — dù chưa có ablation và 7/8 hunk Synergy là mẫu cơ học (`git describe` xử lý bằng `setSpawnHandler`, 6 hunk SQL lặp lại).
- **Giới hạn kỹ thuật bị bỏ sót:** (1) giới hạn tệp **100 MiB của GitHub** so với `synergy.db` 211 MB (`C-C14`); (2) xung đột giấy phép tiềm tàng giữa CodeIgniter 3.0-dev (**OSL-3.0**) và `php-wasm` (**GPL-2.0**); (3) `B-C18` giả định cắt tập con 200 gene dễ dàng mà chưa kiểm khóa ngoại/đồ thị `corr`; (4) `B-E1` rơi mặc định sang K3b không kiểm soát đổi mục tiêu (`D-C6`).

---

## Phản biện Agent C

- **Đóng góp vượt trội:** C mang lại 3 phát hiện trực tiếp làm thay đổi thiết kế: (1) Wayback CDX có ≥ 500 capture `gene/details` của Synergy từ runtime gốc (`C-C7`); (2) giới hạn tệp 100 MiB của GitHub (`C-C14`); (3) câu hỏi tương thích giấy phép OSL-3.0 + GPL-2.0 (`C-C15`).
- **Phản biện `C-C5` (shim `MySQL on SQLite`, ĐÃ KIỂM NGUỒN):** Mở trực tiếp `packages/mysql-on-sqlite/README.md` của `WordPress/sqlite-database-integration` (26/11/2026) xác nhận driver này là GPL-2.0-or-later, thuần PHP, API PDO MySQL và **chưa hỗ trợ prepared statements, parameter binding, multi-statement queries**. Quan trọng hơn, FSF (`gnu.org`, 26/11/2026) phân loại **OSL-3.0 không tương thích với GPL-2.0**. Việc `require_once` thư viện PHP GPL-2.0 vào thẳng mã CodeIgniter OSL-3.0 tạo rủi ro pháp lý lớn hơn nhiều so với giữ app OSL-3.0 chạy độc lập trên trình thông dịch `php-wasm` kèm 6 hunk vá SQL. Vì vậy `C-C5` quá lạc quan cho Synergy.
- **Phản biện `C-C7` (Wayback CDX, ĐÃ KIỂM NGUỒN):** Khi tôi gọi trực tiếp URL CDX của C ngày 26/11/2026, **Internet Archive trả về `Temporarily Offline`** (chính C cũng gặp ở truy vấn #2). Do đó không bao giờ được gọi Wayback trực tuyến trong pipeline/demo; mọi capture tham chiếu phải tải trước, khóa SHA-256, và vẫn cần kiểm độ trôi dữ liệu 2019 vs dump 12/2020.
- **Kiểm chứng `C-C24` (Kant TSI, ĐÃ KIỂM NGUỒN):** Mở `https://zenodo.org/api/records/22769366` xác nhận `kant.sql` (6,02 MB) + `src_package.zip` (1,46 MB), `cc-by-4.0`, cài bằng nạp SQL và sửa `config.php`. Đây là bộ kiểm chuẩn (calibration benchmark) tuyệt vời cho R3 nhờ có live server `urncts.eu` để chạy live differential testing — **nhưng** không dùng làm câu chuyện "dịch vụ đã chết" trong demo chính vì Kant vẫn đang sống (09/2026).

---

## Phản biện Agent D

- **Đóng góp sắc bén nhất:** (1) `D-C6` chỉ ra lỗ hổng khái niệm của cả A, B, C: **K3b không phải fallback tương đương K3a**; (2) `D-C4` phát hiện bài kiểm khôi phục độc lập E2 (9/9) mới chạy trên 3 SWF PhET, **chưa hề kiểm trên Synergy**; (3) `D-C12` tách chuẩn `seanmorris/php-wasm` khỏi `@php-wasm`; (4) `D-C17` chỉ rõ lỗi đồng bộ (common-mode error) khi SQLite vừa là DB vừa là oracle.
- **Phản biện `D-E` (`D-C9`, `D-C19`):** Trong `D-C19`, `D-E` khóa cứng vào đúng 1 adapter (K3a Synergy) + gói E2, đẩy K3b/K1 sang tương lai. Như vậy `D-E` thực chất là **Baseline A thêm vỏ giao diện 3 bước + ledger**, không kiểm chứng được tính tái sử dụng (`n=1`, `adapter=1`) và bỏ qua nhóm app chỉ cần đi thẳng K3b.
- **Mâu thuẫn ở phán quyết `D-C21`:** D ghi `CONDITIONAL GO` cho C thu hẹp nhưng chấm C chỉ **50,25/100** (thua A 60,75 và D-E 64,00) với 5 cổng nặng bất khả thi trước hạn 05/12. Nhất quán với bằng chứng của chính D phải là **NO-GO** cho C.
- **Bỏ sót kỹ thuật & quy trình:** D bỏ qua Wayback capture của Synergy (`C-C7`) và giới hạn 100 MiB GitHub (`C-C14`), chấm JSON thang 0–100 thay vì 0–5, và tự báo lỗi đọc 3 tệp trong `~/.codex` trước khi đọc `common-rules.md`.

---

## E1+ (Value-Driven Preservation)

### 1. Kiểm tra phản biện `D-C6` của Agent D: **ĐÚNG (`correct`)**
- **Thực hành bảo tồn (ĐÃ XÁC MINH, 26/11/2026):** Theo mô hình **OAIS** và khung **Significant Properties** (InSPECT / Digital Preservation Coalition), tổ chức lưu trữ phải xác định các *thuộc tính cốt yếu* (*Content, Context, Rendering, Structure, Behaviour*) cho cộng đồng mục tiêu (*designated community*) **trước khi** chọn chiến lược (migration vs emulation).
- **Bằng chứng E4/E5 (ĐÃ XÁC MINH):** Trên Synergy (E5), K3a giữ *Behaviour + Rendering* (đồ thị mạng Cytoscape 494 node/778 edge, biểu đồ Flot 371 mẫu, giỏ gene theo phiên). Chuyển sang K3b (Datasette Lite, E4) chỉ giữ *Content* dạng 16 bảng SQL thô — mất toàn bộ trực quan hóa và quy trình sinh học (chưa kể timeout mặc định 1 s cắt `GROUP BY` ở 100 MB). `D-C6` hoàn toàn đúng: K3b **đổi mục tiêu bảo tồn**, không được phép làm fallback âm thầm cho K3a; ngược lại, khi mục tiêu vốn chỉ là truy cập dữ liệu, K3b lại là lựa chọn trực tiếp tốt hơn K3a.

### 2. So sánh E1+ vs E1 trên Synergy và danh sách E3 (`w2/results.csv`)

| App (E3) | Giá trị cốt lõi (Significant Properties) | Quyết định **E1** | Quyết định **E1+** | Khác biệt |
|---|---|---|---|---|
| **Synergy** (PHP+MySQL) | (a) Tra cứu liên kết gene–mạng–biểu hiện (*Behaviour+Content*); (b) *nếu* mục tiêu là MEME motif search → mất lõi | Luôn chạy **K3a** (MEME `lost`); lỗi rơi K3b | (a) Chọn **K3a**, cấm rơi âm thầm K3b; (b) nếu MEME là `MUST-HAVE` → **TỪ CHỐI** | Chặn "thành công giả" khi phần `lost` chính là lõi |
| **NTS** (`clld/nts`, Pyramid + 20 CSV, giả định có quyền) | Tra cứu bảng loại hình học ngôn ngữ (*Content+Structure*; `views.py` chỉ 2 byte!) | Cố thử **K3a** trên Pyodide (tốn công nâng pin `clld`/`zope.interface`) rồi mới tụt K3b | **Chọn thẳng K3b** (Datasette Lite), bỏ qua K3a | Tiết kiệm 100% công porting Wasm vô ích |
| **Kant TSI** (PHP+`kant.sql`) | Phân giải đoạn văn theo giao thức URN-CTS (*Behaviour/API+Content*) | Thử **K3a** → lỗi rơi **K3b** | Chọn **K3a**; K3a hỏng → **TỪ CHỐI** (K3b phá giao thức URN-CTS) | Chặn fallback phá mục tiêu |
| **Derrida's Margins** (Django+Solr+IIIF+CSV) | Tìm toàn văn chú thích gắn ảnh bản thảo IIIF (*Behaviour+Rendering*) | K3a trượt → rơi **K3b** nạp CSV | **TỪ CHỐI** nếu cần ảnh/tìm toàn văn; chỉ chọn **K3b trực tiếp** nếu chỉ cần bảng metadata | Ranh giới trung thực |

**Kết luận:** **E1+ tạo giá trị sản phẩm thực sự vượt E1** ở 3 điểm: (1) đi thẳng K3b cho app thuần dữ liệu (NTS), (2) từ chối trung thực khi mất lõi (Derrida, Kant hỏng K3a, hoặc Synergy nếu cần MEME), và (3) nối trực tiếp giá trị cốt lõi sang bộ oracle (tránh chọn thực thể rỗng như G1 ở E5).

### 3. Vai trò của AI trong E1+: xác định giá trị cốt lõi & sinh tiêu chí kiểm chứng
- **Tất định:** Quét route/controller, dung lượng code nghiệp vụ (`views.py` = 2 byte báo hiệu thuần dữ liệu), thư viện trực quan hóa (`cytoscape`, `flot`, `leaflet`), phụ thuộc chặn Wasm (Python 2, MEME, Solr, IIIF), tần suất URL Wayback (`gene/details`).
- **AI (nháp có trích nguồn):** Đọc README, bài báo công bố và template để đề xuất 3–5 *ứng viên giá trị cốt lõi* (`content|behaviour|rendering`), cảnh báo thành phần `lost` chạm lõi, và soạn nháp oracle tương ứng từng `MUST-HAVE`.
- **Con người (bắt buộc duyệt):** Operator/PI chọn `MUST-HAVE` vs `NICE-TO-HAVE` và ký duyệt trước khi chạy chuyển đổi (*"app từng làm X" ≠ "hôm nay cần giữ X"*, `behavioral-capability-for-agents-2026-11-24.md`).
- **Ánh xạ Giá trị → Oracle:** Mỗi `MUST-HAVE` gắn ≥ 1 oracle JSON: `{value_id, property_type, user_task, endpoint_or_sql, non_empty_guard: true, oracle_source: "wayback"|"live_diff"|"sql_derived"|"human_golden", pass_rule}`.
- **Failure modes & phòng vệ:** (1) *Circular grading* (agent tự viết oracle rồi tự chấm) hoặc sai spec như #3 E5 → **khóa SHA-256 oracle trước khi vá** và dùng **harness tất định** chấm; (2) *dữ liệu rỗng* như G1 (#8, #10 E5) → bắt buộc `non_empty_guard: true`; (3) *ảo giác từ README* → bắt buộc trích `file:line` và con người duyệt.
- **Đo AI có giúp thật không:** Ablation trên Synergy + Kant TSI + NTS: so thời gian curator và tỷ lệ lỗi spec giữa Checklist tất định vs Checklist + AI Profiler. Nếu AI không giảm ≥ 25% thời gian review hoặc sai spec > 15% → cắt AI, giữ E1+ tất định.

### 4. Chọn thẳng K3b, điều kiện từ chối, đầu vào & tác động phạm vi MVP
- **Đầu vào người dùng cần thêm:** Tệp `value-profile.json` (~5 phút): `designated_community`, 2–5 `must_have_tasks` (`content|behaviour|rendering`), `acceptable_losses`, `allow_downgrade_to_data_only` (`true|false`).
- **Chọn K3b trực tiếp** khi 100% `must_have_tasks` thuộc *Content/Structured Query* (không cần UI/logic tùy biến), hoặc chỉ có dump sạch và mục tiêu chỉ là giữ dữ liệu.
- **Từ chối (Refuse)** khi: (i) `MUST-HAVE` đụng thành phần chết/ngoài Wasm (Solr, IIIF, Python 2/MEME nếu là lõi); (ii) K3a trượt mà còn `MUST-HAVE` kiểu *Behaviour/Rendering* với `allow_downgrade_to_data_only = false`; (iii) thiếu/xung đột giấy phép hoặc thiếu `value-profile` đã duyệt.
- **Tác động phạm vi MVP:** **Tăng < 0,5 ngày công.** Không thêm runtime hay stack mới (giữ nguyên K3a `php-wasm` + K3b `Datasette Lite/SQLite` + BagIt E2). Chỉ thêm schema `value-profile.json`, 4 luật cổng giá trị trong Router tất định (khóa bằng Kiro specs/hooks), và cột `value_id → pass/fail/lost` trên Fidelity Card.

---

## Điều tôi đã bỏ sót ở Vòng 1

Tôi thẳng thắn thừa nhận 5 điểm mù trong R1 được B, C và D chỉ ra:
1. **E2 chưa kiểm khôi phục độc lập trên Synergy (`D-C4`):** 9/9 của W4 mới chỉ chạy trên 3 SWF PhET, chưa phải gói Synergy (php-wasm + 211 MB DB + patches).
2. **Giới hạn 100 MiB/tệp của GitHub (`C-C14`):** `synergy.db` 211 MB chặn việc đẩy nguyên trạng lên repo GitHub công khai theo luật Kiroween.
3. **Xung đột giấy phép OSL-3.0 (CodeIgniter 3.0-dev) vs GPL-2.0 (`php-wasm`/`mysql-on-sqlite`) (`C-C15`):** R1 đã đánh giá quá nhẹ vấn đề pháp lý này.
4. **Nguồn oracle đối chứng Wayback của Synergy (`C-C7`):** R1 mặc định chỉ có SQL-derived oracle khi server gốc đã tắt.
5. **K3b làm đổi mục tiêu bảo tồn (`D-C6`):** `A-E1` từng coi K3b là fallback mặc định khi K3a trượt mà thiếu cổng giá trị cốt lõi.

---

## Các thí nghiệm R3 có thể bác bỏ giả định (chờ duyệt)

| # | Thí nghiệm R3 | Chi phí | Kết quả làm lật quyết định |
|---|---|---|---|
| **R3-1** | **Tổng quát hóa trên app #2 (Kant TSI — Zenodo `22769366`, 6 MB, `CC-BY-4.0`) + Live Differential Test** | **4–5 giờ** | Kiểm `A-C17`/`C-C24`: chạy E1+ (không shim GPL) trên Kant TSI và đối chiếu live `urncts.eu`. Đạt ≥ 8/10 oracle với ≤ 15 hunk → xác nhận vượt `n=1` (**GO E1+**); trượt → lùi về Baseline A + Value Card cho Synergy. |
| **R3-2** | **Kiểm chất lượng Router + Value Gate (E1+ vs E1) trên 17 hồ sơ E3 + 3 kịch bản `value-profile`** | **2 giờ** | Kiểm `A-C10`/E1+: chạy bộ luật E1+ trên `w2/results.csv` (Synergy 2 mục tiêu, NTS đi thẳng K3b, Derrida từ chối khi cần IIIF). Tái tạo < 16/17 quyết định đúng hoặc lọt lỗi giấy phép/mất lõi → sửa luật hoặc bỏ router. |
| **R3-3** | **Tối ưu tài nguyên Synergy (DB size / GitHub 100 MiB / RAM) + `setSpawnHandler()` + khôi phục 4 VIEW** | **3 giờ** | Kiểm `A-C18`/`C-C14`: đo `VACUUM` + lọc index phụ + gzip/Brotli + tập con bảo toàn FK/mạng `corr`, và kiểm `setSpawnHandler` trên `motifsearch/*`. Không đạt ≤ 50–80 MB tải web & ≤ 1 GB RAM → bắt buộc host ngoài + hash hoặc chế độ tập con minh bạch. |
| **R3-4** | **Restore độc lập E2 cho gói Synergy + đối chứng Wayback (≥ 20 gene)** | **3 giờ** | Kiểm `D-C4`/`C-C7`: agent sạch khôi phục gói Synergy offline (sửa 6 lỗi `RESTORE.md`) và so ≥ 20 capture Wayback tải sẵn. Trượt restore → chưa đạt nhãn E2; lệch Wayback > 10% không giải thích được → hạ tuyên bố trung thực. |
| **R3-5** | **Ablation AI trong E1+ (Value/Oracle nháp + Patch K3a vs quy tắc tĩnh)** | **2–3 giờ** | Kiểm `A-C19`/`D-C7` trên Synergy + Kant TSI. Nếu AI không giảm ≥ 25% thời gian review/vá hoặc sai oracle > 15% → **bỏ AI khỏi runtime sản phẩm**, giữ E1+ thuần tất định (chỉ dùng Kiro lúc xây). |
