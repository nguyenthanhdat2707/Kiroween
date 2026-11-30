# Round 4 — Agent C: Đánh giá lại cuối cùng

Ngày 27/11/2026. Đã đọc:
- `coordinator/r3-evidence.md`;
- bộ V1 (`agent-a/r3-v1-report.md`, `r3-v1-summary.json`);
- V4 (`agent-b/r3-v4-report.md`);
- V2 của chính tôi;
- `r2-position.json` của A, B, D và các đoạn trong `r2-critique.md` của họ nói về tôi.

Một kiểm tra web mới cho đúng một claim: [FSF License List](https://www.gnu.org/licenses/license-list.html#OSL), truy cập 27/11/2026, ghi "The Open Software License … is incompatible with the GNU GPL in several ways" (**ĐÃ XÁC MINH**).

## 0. Kết luận

- **C (pipeline đa chiến lược có AI): NO-GO.** R3 không cho C thêm bằng chứng nào:
  - V1: mọi sửa chữa là plumbing tất định.
  - V4: phán đoán giá trị không tự động hóa được.
  - K1 đã bị E1 bác từ trước.
- **Ưu tiên: X = "E1+ gọn"**, CONDITIONAL GO. Điểm 3,65 (bỏ AI: 3,84), so với baseline A 3,30 (3,47).
- Khoảng cách 0,35 điểm **nhỏ**. Nó dựa trên phạm vi sản phẩm, không dựa trên một thí nghiệm mới nào ngoài V1/V2. Nếu restore độc lập gói Synergy trượt, X tụt về A.

## 1. Cập nhật claim của tôi

| Claim | Trạng thái | Bằng chứng R3 / lý do |
|---|---|---|
| **C-C14** (211 MB > 100 MiB; cần LFS/host ngoài/tập con) | **changed** | V2 (EXPERIMENT): giới hạn có thật, nhưng gzip lưu trữ + `DecompressionStream` đạt < 100 MiB với 9/10 oracle khóa. V2.gz 71,4 MB không chậm; V3.gz 54,6 MB. Không cần LFS hay tập con. |
| **C-C15** (OSL-3.0 + GPL, CHƯA RÕ) | **kept, củng cố** | V2: 168/168 tệp `system/` OSL-3.0, 22 tệp AFL-3.0, văn bản OSL **thiếu** trong gói, php-wasm GPL-2.0-or-later. FSF: OSL không tương thích GPL (ĐÃ XÁC MINH). Ranh giới "interpreter tải riêng" vẫn CHƯA RÕ về pháp lý. |
| **C-C5** (shim MySQL-on-SQLite cho 0 hunk SQL) | **withdrawn** khỏi khuyến nghị | (1) Chưa thử (X1 không chạy). (2) Nạp thư viện GPL-2.0 vào cùng tầng mã OSL-3.0 là đúng ca FSF gọi là không tương thích. A và B nêu trước, tôi chấp nhận. (3) D đúng: patch 02–04 là **7/8 hunk**, không phải 6/8 như tôi viết (1+3+3; `patches/README.md`). |
| **C-C4** (shim tồn tại, giả lập FOUND_ROWS/REGEXP) | kept | Sự thật về công cụ không đổi; nay không còn liên quan tới khuyến nghị. |
| **C-C24** (Kant TSI là ca hiệu chuẩn tốt vì còn sống) | **kept, kèm bài học** | V1: 6/6 SQL-derived, 4/6 live-derived. 2 ca lệch là **trôi dữ liệu dump ↔ live** (Coordinator kiểm lại #5). Live differential cũng bị nhiễu bởi trôi phiên bản. |
| **C-C7** (Wayback ≥ 500 capture làm oracle hệ gốc) | **kept như GIẢ THUYẾT, yếu đi** | V3 không chạy. V1 cho thấy trôi phiên bản làm lệch 2/6 oracle live, nên capture 2019 so với dump 12/2020 có nguy cơ tương tự. D đúng: chưa mở nội dung capture thì không gọi là oracle. |
| **C-C22 / ladder K3a → K3b** | **changed** (đã đổi ở R2) | V4 (DESK) phù hợp: E1 tạo 2 ca thành công giả (Derrida, Synergy-E3). Nhưng V4 là bàn giấy, hồ sơ giá trị và đánh giá do cùng một model viết cách nhau 7 s. |
| **C-C10 / AI vá mã** | **changed → giá trị AI trong sản phẩm ≈ 0** | V1: hai lỗi sập 6/6 route (`chdir`, `output_buffering`) và lỗi PHP 8 API đều lộ ra từ thông báo lỗi và sửa bằng plumbing tất định. Không có ablation AI. |
| **C-C20** (demo nặng, RAM) | **kept, sửa cách đo** | V2: peak RSS ≥ 1.342 MB ở mọi biến thể. Nhưng điểm yếu của chính phép đo tôi dùng: RSS là **tổng Chromium**, gồm khoảng 1.017 MB nền rỗi (E4). Kant chỉ tải 26 MB cũng đã 1.134 MB. Phần tăng do Synergy là ~0,33–0,55 GB; peak JS heap 642 → 594 (V2) → 423 MB (V3) là thước đo đúng hơn. Bác A-C18 về RAM là đúng **theo ngưỡng A đặt**, nhưng ngưỡng ≤ 1 GB RSS tổng là không đạt được với bất kỳ app nào trong harness này. |
| **C-C1, C-C11, C-C23** (cung khan hiếm; router luật; quét shell tất định) | kept | V4: các cổng retirement/rights/size tất định loại 12/18 ca. Kant: 0 shell call. V1: quét cần thêm mẫu PHP 8 API. |
| **C-C19** (không có bằng chứng nhu cầu) | kept | Không vòng nào có. Dữ kiện phụ từ V2: dump Synergy trên Zenodo có 54 lượt tải kể từ 2020. |

**Điểm yếu của V2 (tôi chạy) mà tôi không được chấm nhẹ tay:**
- Biến thể V2.gz được thêm sau khi xem kết quả.
- V0.gz chưa chạy trong trình duyệt.
- Chỉ đo qua loopback, không có số liệu mạng thật.
- Brotli chưa thử giải nén trong trình duyệt.
- Vượt time box khoảng 10 phút.
- V1 có một tệp nén dở dang.

Kết luận "< 100 MiB" đứng vững. Kết luận "≤ 50 MB" thì không.

## 2. Điểm (0–5; chi tiết trong `r4-scores.json`)

**X = "E1+ gọn" (đề xuất của tôi):**
- Ship **một** app đã hồi sinh (Synergy, K3a, V2.gz, có Fidelity Card và gói E2 đã restore độc lập).
- Thêm một **bộ cổng phân loại tất định** chạy trên 18 hồ sơ E3. Thứ tự cổng: retirement → rights → size → quét kỹ thuật → **giá trị do operator khai báo** → K3a / K3b-direct / xin hiện vật / từ chối. Kết quả hiển thị như "hồ sơ từ chối có lý do".
- Kant dùng làm **bằng chứng hiệu chuẩn** (live differential + trôi dữ liệu), không trình bày như app được hồi sinh. Lý do: theo chính cổng retirement, Kant còn sống nên phải bị từ chối.
- K3b chỉ là **quyết định**, không xây Datasette trong MVP.
- Không có AI trong runtime.

| Phương án | Giá trị | Khả thi | Tái dùng | Ori/Rep | Hackathon | MVP | AI | **Tổng** | **Bỏ AI** |
|---|---|---|---|---|---|---|---|---|---|
| A baseline | 3 | 5 | 2 | 3/3 → 3,0 | 3 | 5 | 0 | **3,30** | **3,47** |
| B tất định đa chiến lược | 2 | 3 | 3 | 2/4 → 3,0 | 2,5 | 2,5 | 0 | 2,53 | 2,66 |
| C AI đa chiến lược | 2 | 2 | 3 | 3/2 → 2,5 | 2,5 | 1,5 | 1 | 2,20 | 2,26 |
| D agent tự trị | 1,5 | 1 | 2 | 3/1 → 2,0 | 1,5 | 1 | 1 | 1,48 | 1,50 |
| E1 ladder | 3 | 4 | 3,5 | 3,5/4 → 3,75 | 3,5 | 3,5 | 0 | 3,36 | 3,54 |
| E1+ value-first | 3,5 | 4 | 3,5 | 4/3,5 → 3,75 | 3,5 | 3 | 0 | 3,41 | 3,59 |
| RW workbench (D-E) | 3 | 4 | 3 | 3/4 → 3,5 | 3,5 | 4 | 0,5 | 3,33 | 3,47 |
| **X E1+ gọn** | 3,5 | 4,5 | 3 | 4/4 → 4,0 | 4 | 4 | 0 | **3,65** | **3,84** |

**Cơ sở chính:**
- **Khả thi:** E5 cộng V2 (ship được < 100 MiB, 9/10) và V1 (cơ chế tái dùng ở n = 2 với plumbing).
- **Tái dùng:** cao nhất 3,5. V1 chỉ chứng minh PHP + MySQL nhẹ, chưa có app đã chết thứ hai.
- **Repro của A = 3:** chưa ai restore độc lập gói Synergy.
- **AI:**
  - C = 1, D = 1, vì V1 và V4 không chỉ ra chỗ AI hơn luật;
  - E1, E1+ và X = 0, vì lõi tất định và giá trị do người khai báo;
  - RW = 0,5, vì có AI chẩn đoán tùy chọn nhưng chưa đo.
- **Hackathon:** X được 4. Lý do là demo một luồng chạy được, cộng bảng phân loại cho thấy "biết từ chối" (vấn đề thật, Design gọn), và Kiro specs/hooks làm cổng. Đây là dự đoán, không phải điểm giám khảo.

## 3. Phán quyết

- **C: NO-GO.** Không có thí nghiệm R3 nào cho thấy AI hay đa chiến lược tạo giá trị. V1 chống lại giả định "AI cần để vá". V4 (bàn giấy) chống lại "AI chọn chiến lược/giá trị".
- **X: CONDITIONAL GO so với A.** X hơn A ở hai điểm:
  - có bằng chứng tái dùng (V1) và quyết định từ chối hiển thị được (V4);
  - giữ đúng lõi chạy được của A.

  Ba điều kiện để X giữ ưu thế, mỗi điều kiện là một phép thử:
  1. Restore độc lập gói Synergy (V2.gz) đạt ≥ 9/10 oracle, không mạng.
  2. Tải qua host công khai thật hoàn tất trên laptop 8 GB, không OOM.
  3. NOTICE giấy phép đầy đủ (OSL/AFL/GPL/CC-BY), runtime GPL tách thư mục, **không** shim GPL trong tầng ứng dụng.

  Trượt (1) hoặc (2) thì nộp A.

## 4. Hướng MVP đề xuất

| Thành phần | Loại | Vì sao |
|---|---|---|
| Intake gate: retirement, rights (SPDX), size, quét shell / MySQL-specific / PHP 8 API | **Tất định** | V4: loại 12/18 ca trước khi tốn công giá trị (B-C31). V1: mẫu quét PHP 8 cần thêm |
| Khai báo giá trị cốt lõi (3–5 tác vụ + tổn thất chấp nhận) | **Người** (operator) | V1 bước 9 và V4: không tự động hóa được |
| Chuyển DB (mysql2sqlite) + tái tạo view + đếm dòng | Tất định | E5, V1 (9/9 bảng) |
| Harness: `chdir`, `output_buffering=4096`, `auto_prepend` polyfill, spawn handler báo lỗi ngay, gunzip loader | Tất định | V1, E5, V2 |
| Oracle: SQL-derived, cộng live/archival khi có, kèm kiểm trôi dữ liệu | Tất định chạy; **người** duyệt kỳ vọng | E5 #3 sai spec; V1 có 2 ca drift |
| Fidelity Card + BagIt E2 + NOTICE | Tất định; chú giải do người | V2 kiểm kê giấy phép |
| AI | **Chỉ lúc build** (Kiro) | §5 |

**Cắt khỏi MVP:**
- K1;
- router AI, discovery tự động, gửi thư;
- shim MySQL-on-SQLite (rủi ro giấy phép, chưa thử);
- Pyodide/Python;
- brotli, tập con lossy;
- triển khai Datasette K3b (chỉ giữ là quyết định);
- upload công khai.

**Lịch (đến 05/12 05:00 VN):**

| Ngày | Việc | Cổng |
|---|---|---|
| 27/11 | Gói Synergy V2.gz + NOTICE; restore độc lập bởi model khác | Trượt → A |
| 28/11 | Kiro specs/steering/hooks; intake gate CLI; chạy 18 hồ sơ | |
| 29/11 | Harness chuẩn hóa (plumbing V1/E5), Fidelity Card generator | |
| 30/11 | UI: trang Synergy (chạy, card, tính năng mất, tải gói), bảng phân loại, panel hiệu chuẩn Kant | |
| 01/12 | Wayback differential nếu IA sẵn sàng, nếu không thì card ghi "baseline absent"; xin Kiro credits | |
| 02/12 | Deploy, đo tải qua mạng thật trên máy thường | Trượt (2) → A |
| 03/12 | Video < 3 phút, bài viết Kiro | |
| 04/12 | Đệm, nộp | |

## 5. AI đặt ở đâu

- **Không** ở runtime sản phẩm, router, quyết định giá trị hay chấm oracle.
- V1: lỗi lộ ra qua thông báo PHP, sửa bằng 2 dòng plumbing và 1 polyfill.
- V4: giá trị do operator, hồ sơ từ README chỉ là lời tác giả.
- **Có**, nhưng chỉ ở thời gian build qua Kiro:
  - viết và sửa harness, scanner;
  - nháp câu hỏi khai báo giá trị và chú giải card, có trích dòng và người duyệt;
  - chẩn đoán log lỗi.
- Đóng góp này **chưa đo**. Không được quảng bá là "AI-powered resurrection". Phép thử ablation ở §6 quyết định điều này.

## 6. Bất đồng còn giữ và thí nghiệm nhỏ nhất

**Bất đồng còn giữ:**
1. **Với A và B (lớn nhất):** họ chấm giá trị AI cho E1/E1+ ở mức 3,5–4 (đề xuất vá/oracle). V1 cho thấy sửa chữa là plumbing tất định, và chưa ai chạy ablation. Tôi giữ AI ≈ 0 trong sản phẩm.
2. **Với A:** dùng Kant làm bằng chứng "hồi sinh app thứ hai". Kant còn sống, nên cổng retirement của chính E1+ sẽ từ chối nó. V1 chứng minh **cơ chế** ở n = 2, chưa chứng minh hồi sinh app đã chết thứ hai.
3. **Với B:** V4 là bàn giấy với hồ sơ tự viết. "False success 2 → 0" là giả thuyết thiết kế, không phải kết quả đo.
4. **Với D:** RW để operator tự chọn recipe nhưng không làm cổng từ chối thành sản phẩm hiển thị được. Tôi cho rằng bảng phân loại tất định là phần giá trị dễ kiểm nhất. Đồng ý với D rằng Wayback chưa là oracle khi chưa đọc nội dung.

**Thí nghiệm nhỏ nhất:**

| # | Thí nghiệm | Giờ | Đảo kết luận nào |
|---|---|---|---|
| 1 | Restore độc lập gói Synergy V2.gz (model khác, offline) | 2–3 | Trượt → X về A; mọi option mất nhãn E2 cho K3a |
| 2 | Tải từ host công khai thật, laptop 8 GB, đo thời gian và OOM | 1–2 | > 60 s hoặc OOM → bắt buộc tập con |
| 3 | Ablation AI: model sạch vá Synergy/Kant chỉ có log lỗi, so với plumbing luật | 3–4 | AI giảm ≥ 25% thời gian và 0 false-success → nâng AI cho E1/E1+ |
| 4 | Wayback differential ≥ 30 gene, có kiểm trôi | 2–3 | Lệch > 10% không giải thích được → hạ tuyên bố trung thực |
| 5 | Operator/nhà nghiên cứu chọn K3a vs K3b cho Synergy (cần duyệt liên hệ) | 4–6 | Chọn K3b → giá trị K3a của toàn bộ hướng giảm |
