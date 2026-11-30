# Báo cáo V4 (Agent B) — Kiểm chứng bàn giấy: Value-First (E1+) so với Fidelity Ladder (E1)

**Loại bằng chứng:** **DESK** (phân tích định chuẩn theo quy tắc đăng ký trước tại [`r3-v4-prereg.md`](r3-v4-prereg.md) trên 17 ứng viên của `TV/w2/results.csv` + `TV/w2/report.md` và trạng thái Synergy E5 trong `TV/w3/e5/report.md`, kết hợp kiểm tra README nguồn gốc ngày 2026-11-27; **không** thực thi mã tải về).

---

## 1. Tóm tắt kết quả chính (**DESK · ĐÃ XÁC MINH** theo bộ luật đăng ký trước)

Trên **18 trường hợp** (`V4-01`..`V4-18`), hai chính sách cho **cùng quyết định ở 13/18 ca (72,2%)** và **phân kỳ ở 5/18 ca (27,8%)** (hoặc **4/18 ca (22,2%)** nếu chỉ tính khác biệt kết cục cuối giữa `K3b` và `K3b_direct`).

| Chỉ số tổng hợp (n = 18) | **E1 (Fidelity Ladder)** | **E1+ (Value-First)** | Ghi chú |
|---|---:|---:|---|
| Chọn `K3a` | 2 (`V4-01`, `V4-18`) | 1 (`V4-18`) | `V4-01` (Synergy E3) bị E1+ giữ lại xin xác nhận trước khi chạy |
| Chọn `K3b` (fallback) / `K3b_direct` | 2 fallback / **0 direct** | 0 fallback / **1 direct** (`V4-05`) | E1+ bỏ qua bước thử/vá K3a vô ích ở AUTOTYP (`V4-05`) |
| Yêu cầu bổ sung hiện vật (`request_missing_artifacts`) | **0** | **3** (`V4-01`, `V4-10`, `V4-15`) | Tách được ca thiếu thông tin có thể xin (`tvof`, `ecce`, Synergy E3) |
| Từ chối (`refuse`) | **14** | **13** | Cùng từ chối 12 ca còn sống / NC-ND / Solr+IIIF / >200 MB |
| **Rủi ro thành công giả (`false_success`)** | **2** (`V4-01`, `V4-06`) | **0** | E1 rơi vào thành công giả ở *Derrida's Margins* (`K3b` mất IIIF/Solr) và Synergy E3 (chưa xác nhận MEME/kích thước) |
| **Số ca phân kỳ (`divergence`)** | **5 / 18** (27,8%) | **5 / 18** (27,8%) | Đọc từ tệp tính tất định [`v4-eval-results.json`](r3-evidence/v4-eval-results.json) |

---

## 2. Bảng đối chiếu 18 trường hợp (7 tiêu chí đăng ký trước)

Ký hiệu cột: `(a)` Quyết định E1 · `(b)` Quyết định E1+ · `(c)` Phân kỳ (`yes/no`) · `(d)` Thành công giả E1 / E1+ (`FS E1 / E1+`) · `(e)` Xin hiện vật E1 / E1+ (`Req E1 / E1+`) · `(f)` Chọn K3b trực tiếp E1 / E1+ (`K3b_dir`) · `(g)` Từ chối E1 / E1+ (`Ref`). Hồ sơ giá trị đầy đủ lưu tại [`v4-value-profiles.json`](r3-evidence/v4-value-profiles.json).

| ID | Trường hợp | Giá trị cốt lõi (hồ sơ) | (a) E1 | (b) E1+ | (c) Div | (d) FS E1/E1+ | (e) Req E1/E1+ | (f) K3b_dir E1/E1+ | (g) Ref E1/E1+ |
|---|---|---|---|---|---|---|---|---|---|
| `V4-01` | Synergy (hồ sơ E3 trước kiểm chứng) | `interactive_app_behaviour` (Cytoscape + tra gene; MEME/kích thước giải nén `CHƯA RÕ` ở E3) | `K3a` | `request_missing_artifacts` | **yes** | **yes** / no | no / **yes** | no / no | no / no |
| `V4-02` | Nijmegen Typological Survey (NTS) | `data_access_query` (20 CSV 6,21 MB; vướng `CC-BY-NC-ND-2.0`) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-03` | Kant DB + SRC | `data_access_query` (đang sống `urncts.eu`, 2026-09-15) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-04` | AfBo legacy (`clld/waab`) | `data_access_query` (đã thay bởi `afbo.info` đang sống) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-05` | AUTOTYP CLLD (`clld/autotyp`) | `data_access_query` (CLDF/CSV 12,34 MB `CC-BY-4.0`; repo 2015 hỏng schema) | `K3b` | `K3b_direct` | **yes** | no / no | no / no | no / **yes** | no / no |
| `V4-06` | Derrida's Margins (`derrida-django`) | `interactive_app_behaviour` (Solr + ảnh trang IIIF; chỉ có CSV phái sinh `CC-BY`) | `K3b` | `refuse` | **yes** | **yes** / no | no / no | no / no | no / **yes** |
| `V4-07` | The Winthrop Family (`winthrop-django`) | `interactive_app_behaviour` (Solr + IIIF, không dump/quyền) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-08` | Community of the Realm (`ctrs-django`) | `CHƯA RÕ` (đã thay thế bởi repo sống `cotr`) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-09` | Archetype: Scriba (`archetype-scriba`) | `interactive_app_behaviour` (Python 2.7 + `digipal` + `IIPImage`) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-10` | The Values of French (`tvof-django`) | `CHƯA RÕ` (chưa archived, Figshare 0 tệp, không daemon ngoài nêu rõ) | `refuse` | `request_missing_artifacts` | **yes** | no / no | no / **yes** | no / no | yes / no |
| `V4-11` | Archetype: Voynich (Zenodo 18827108) | `interactive_app_behaviour` (mới 2026-03-01, Python 2.7, 1,81 GB ảnh) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-12` | Open Context (`open-context-py`) | `interactive_app_behaviour` (đang sống 2025, 2,8–4,8 GB, Solr) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-13` | Portable Antiquities (`findsorguk`) | `interactive_app_behaviour` (đang sống `finds.org.uk`, dữ liệu nhạy cảm, Solr) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-14` | Texcavator (`texcavator`) | `interactive_app_behaviour` (thay bởi I-analyzer, Elasticsearch + kho báo) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-15` | ECCE (`acdh-oeaw/ecce`) | `data_access_query` (MIT, đã ngừng, README ~300k token giải chuẩn hóa dễ truy vấn; thiếu dump Access & quyền data) | `refuse` | `request_missing_artifacts` | **yes** | no / no | no / **yes** | no / no | yes / no |
| `V4-16` | La Sfera (`chnm/lasfera`) | `interactive_app_behaviour` (chuyển sang `performant-software/lasfera`, không LICENSE) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-17` | TopicsExplorer (`DARIAH-DE`) | `interactive_app_behaviour` (chưa archived, v3 đang phát triển, không LICENSE/dataset) | `refuse` | `refuse` | no | no / no | no / no | no / no | yes / yes |
| `V4-18` | Synergy (hồ sơ E5 hậu kiểm chứng) | `interactive_app_behaviour` (9/10 oracle tra gene/Cytoscape/VIEW; Python 2/MEME `lost`) | `K3a` | `K3a` | no | no* / no* | no / no | no / no | no / no |

*Ghi chú `V4-18` (`*`):* Không có thành công giả với giả định của E5 rằng MEME/Python 2 là phụ; nhưng nếu người dùng thực tuyên bố MEME là lõi bắt buộc (`native_compute_core`), E1 trả `K3a` sẽ biến thành thành công giả còn E1+ sẽ chuyển sang `refuse`.

---

## 3. Phân tích các ca phân kỳ và ca E1+ TỆ HƠN hoặc tốn chi phí thừa (**SUY LUẬN**)

### Năm ca phân kỳ cho thấy điều gì?
1. **`V4-06` (Derrida's Margins) — ưu thế rõ rệt nhất của E1+:** E1 trượt K3a (thiếu MySQL dump + cần Solr/IIIF) nên tự động rơi xuống `K3b` trên bộ CSV/JSON `CC-BY` của Princeton Data Commons. Điều đó tạo ra **thành công giả**: người dùng mở Datasette chỉ thấy bảng rời, mất hoàn toàn liên kết chú giải bên lề với ảnh trang sách IIIF. E1+ nhận diện đúng bản chất `interactive_app_behaviour` nên **từ chối (`refuse`)** thay vì đóng gói sai mục tiêu (`B-C29`, SUY LUẬN).
2. **`V4-05` (AUTOTYP) — tiết kiệm công sức vá lỗi vô ích:** E1 phải đi vòng qua K3a (kiểm tra `loader.py` 2015 lệch schema 2023 và thiếu `development.ini`) rồi mới rơi về K3b. E1+ thấy cốt lõi là `data_access_query` trên bộ CLDF/CSV `CC-BY-4.0` 12,34 MB nên đi thẳng tới **`K3b_direct`**. *(Lưu ý trung thực: ở đầu ra cuối cùng, cả hai đều ra `K3b`; lợi ích của E1+ là giảm công thử sai ở tầng K3a. Ngoài ra nếu `V4-02` NTS được gỡ rào cản `CC-BY-NC-ND-2.0`, E1+ cũng đi thẳng `K3b_direct` thay vì cố nhét Pyramid/`clld` lên Pyodide.)*
3. **`V4-10` (TVOF) và `V4-15` (ECCE) — tách "thiếu đầu vào" khỏi "hỏng kiến trúc":** E1 từ chối cộc lốc giống hệt các ca không thể cứu; E1+ nhận diện được `ECCE` (README khẳng định ~300k token đã giải chuẩn hóa chỉ để truy vấn, không có Solr/IIIF, mã MIT đã ngừng) và `TVOF` có thể cứu nếu chủ sở hữu gửi dump + SPDX dữ liệu (`B-C30`, SUY LUẬN).

### Các trường hợp E1+ TỆ HƠN hoặc tăng chi phí mà KHÔNG đổi quyết định (**SUY LUẬN**)
1. **Tốn chi phí phân tích thừa trên 12/18 ca vô vọng (`V4-02..04, 07..09, 11..14, 16..17`):** Nếu thực hiện đúng thứ tự "lập hồ sơ giá trị đầy đủ trước mọi cổng kỹ thuật/pháp lý", E1+ tiêu tốn công đọc README/bài báo cho 12 ứng viên mà cuối cùng vẫn `refuse` giống hệt E1 (do còn sống, NC-ND, hoặc >2 GB). *Hệ quả thiết kế:* trong sản phẩm thật, **cổng từ chối cứng (retirement + rights + size) phải chạy TRƯỚC bước AI/người phân tích giá trị cốt lõi** (`B-C31`, SUY LUẬN).
2. **Tăng độ trễ ở ca khả thi (`V4-01` Synergy tại thời điểm E3):** Tại E3, E1+ dừng ở `request_missing_artifacts` vì chưa rõ kích thước giải nén và liệu MEME có phải tính năng lõi hay không; trong khi E1 lao thẳng vào thử nghiệm và thực tế E5 đã chứng minh chạy được 9/10 (`V4-18`). Khi không có sẵn operator trả lời nhanh, bước hỏi giá trị của E1+ làm chậm tiến độ thử nghiệm kỹ thuật (`B-C32`, SUY LUẬN).
3. **Chi phí liên hệ vô ích ở `V4-10` (TVOF) và `V4-15` (ECCE):** Theo bằng chứng KDL/E3 (`B-C5`, `B-C7`), đa số PI để dự án chết vì hết nhân lực; `request_missing_artifacts` có xác suất cao không nhận được phản hồi từ chủ sở hữu dù mất thêm thời gian soạn yêu cầu.

---

## 4. Đánh giá các khẳng định đang tranh luận (`claims_tested`)

- **`D-C6` (và hiệu chỉnh Vòng 2):** **`supported` (đúng một phần như đã hiệu chỉnh)**. `V4-06` (Derrida) chứng minh trực tiếp rằng rơi tự do sang `K3b` làm biến dạng mục tiêu ứng dụng; đồng thời `V4-05` (AUTOTYP) và `V4-15` (ECCE) chứng minh `K3b` vẫn hợp lệ khi cốt lõi thực sự là `data_access_query`.
- **`C-C22` (Fidelity Ladder mặc định K3a → K3b):** **`refuted` ở vai trò luật định tuyến không kiểm giá trị** (gây 2 ca rủi ro thành công giả `V4-01`, `V4-06` và thử K3a thừa ở `V4-05`), nhưng **`supported`** ở vai trò thang phân bậc biểu diễn mức độ trung thực *sau khi* đã qua cổng giá trị cốt lõi.
- **`A/B E1+ claims` (`B-C27`, `B-C28`, `A-C9`):** **`supported`** về lợi thế tránh thành công giả (`2 → 0`) và định tuyến thẳng `K3b_direct`, nhưng bị giới hạn bởi phát hiện mới ở mục 3: cần đảo cổng `retirement + rights + size` lên trước hồ sơ giá trị để tránh tốn công cho 12/18 ca vô vọng.
- **`D-C25`:** **`unresolved`** (không xuất hiện trong `agent-d/r1-claims.json`; tuân thủ quy tắc độc lập không đọc `r2-*` của agent khác).

---

## 5. Giới hạn của DESK test và thí nghiệm thực địa cần làm để xác nhận

Kết quả trên hoàn toàn là **DESK test**: hồ sơ giá trị của 18 ca được dựng từ README, metadata Zenodo và báo cáo E3/E5 — tức phản ánh **mô tả của tác giả/nhà phát triển**, **không phải bằng chứng hành vi của người dùng thực** (họ có thực sự dùng Cytoscape hơn MEME ở Synergy không, hay dùng IIIF hơn CSV ở Derrida không vẫn chưa đo trực tiếp). Để xác nhận thực nghiệm kết quả bàn giấy này ở bước triển khai thật, cần thí nghiệm kiểm chứng với con người (**tốn ~4–6 giờ điều phối**, không chạy ở vòng này):
1. Đưa bản chạy `K3a` vs `K3b` (Datasette Lite) của Synergy (và 1 ca `K3b_direct` như AUTOTYP CLDF) cho **3–5 nhà nghiên cứu / RSE (như KDL, Endings hoặc tác giả Synergy)** chọn và chấm mức chấp nhận được cho từng tác vụ thật.
2. Đo độ khớp giữa **dự đoán `core_value_class` từ README/AI** với **khai báo `must_have_workflows` của người vận hành thực tế** — nếu tỷ lệ lệch > 20%, AI phân tích giá trị từ README không đáng tin và phải giao hoàn toàn cho operator tự khai báo lúc Intake.
