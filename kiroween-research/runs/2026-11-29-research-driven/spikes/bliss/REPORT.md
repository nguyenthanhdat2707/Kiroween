# Spike BL — `bliss`: gán nhãn Blissymbolics tự động (W3C WAI-Adapt Symbols)

Worker: Claude Sonnet 5.5 (Orca task `task_af52b51c309d`), 2026-11-29. Thư mục: `RUN/spikes/bliss/`.

**Verdict tổng:**
- **Q1 = INCONCLUSIVE, chờ bước LLM.** Theo luật, Coordinator chạy bước LLM blind. Phần baseline đã đo xong. Mọi thứ để chấm đã sẵn sàng.
- **Q2 = còn khoảng trống.** `bci-av` không có tính năng văn bản → ký hiệu.
- **Q3 = PASS.** ID của `bci-av` chính là ID registry W3C.

---

## 1. Câu hỏi và ngưỡng (chép từ task file, cố định trước thí nghiệm)

- **Q1.** Với từ đa nghĩa, LLM có chọn đúng ký hiệu Bliss tốt hơn rõ rệt so với baseline dictionary first-match không?
  - **PASS** khi thỏa cả hai điều kiện trên 50 câu:
    - LLM accuracy − baseline accuracy **≥ 15 điểm phần trăm**;
    - LLM accuracy **≥ 80%**.
  - Coordinator chạy bước LLM blind bằng input tôi chuẩn bị.
- **Q2.** Sau `karlnorling/bci-av` (tạo 2026-11-16), còn khoảng trống sản phẩm không? Repo đó đã làm annotation văn bản → ký hiệu chưa?
- **Q3.** ID trong `bci-av` có ánh xạ sang W3C AAC symbol registry và concept ID `adapt-symbol` của spec WAI-Adapt Symbols không?

**Nhận xét về ngưỡng.** Tôi không đổi ngưỡng, chỉ ghi lại để đọc kết quả cho đúng.
- Gold được dựng theo kiểu "mỗi từ 2 câu, mỗi câu một nghĩa khác nhau". First-match luôn chọn cùng một ID cho cả hai câu của một từ, nên **tối đa chỉ đúng 50%**.
- Vì vậy điều kiện "+15 điểm" gần như tự động đạt nếu LLM ≥ 63%. **Điều kiện thật sự quyết định là LLM ≥ 80%, tức ≥ 40/50 câu.**

## 2. Thiết lập

**Dữ liệu (tải công khai vào `data/`, đọc như dữ liệu, không chạy code tải về)**

| Nguồn | Mốc | Dùng cho |
|---|---|---|
| `data/bci-av/`: `git clone --depth 1` của karlnorling/bci-av | commit `fed7f45`, 2026-11-23; BCI-AV edition `2026-09-12` | Q2, tập test, SVG |
| `data/aac-registry.html`: https://www.w3.org/TR/aac-registry/ | W3C Draft Registry 13 Dec 2022 | Q3 |
| `data/adapt-symbols.html`: https://www.w3.org/TR/adapt-symbols/ | CR Snapshot 05 Jan 2023 | Q3, attribute |
| `data/bci-licensing.html`: https://www.blissymbolics.org/index.php/licensing | truy cập 2026-11-29 | licence |
| `data/wordnet/`: WordNet 3.0 (`index.sense` có tag count SemCor) | Princeton | baseline most-frequent-sense |

**Code (tự viết, chỉ dùng Python stdlib)**

| File | Việc |
|---|---|
| `extract.py` | Đọc 6.551 file `symbols/*.ts` thành `data/bciav.json`, giữ thứ tự registry (thứ tự số BCI-AV, giống mảng `symbols` của `@bci-av/core`) |
| `registry_map.py` | So ID và gloss giữa bci-av và W3C registry, ghi `registry_map.json` (Q3) |
| `candidates.py` | Từ một lemma, sinh danh sách ứng viên (luật ở dưới) |
| `wordnet_mfs.py` | In top-3 nghĩa theo tag count WordNet, ghi `wordnet_mfs.txt` |
| `build_dataset.py` | 50 câu + gold dựng sẵn, ghi `llm_input.jsonl` (không có gold) và `gold.jsonl` |
| `score.py` | Chấm baseline và `llm_output.jsonl` |
| `llm_prompt.md` | Prompt và hướng dẫn chạy blind cho Coordinator |
| `render_sample.py` | Ghi `sample.html`, screenshot là `sample.png` |
| `coverage.py` | Phân tích phụ: độ phủ ứng viên trên đoạn văn mẫu, ghi `coverage.txt` |

**Luật sinh ứng viên (`candidates.py`)**
- So khớp không phân biệt hoa thường. Một entry là ứng viên khi có synonym mà dạng gốc bằng lemma.
- Dạng gốc lấy bằng cách bỏ:
  - dấu động từ `-(to)` và `-(a)`;
  - qualifier `_(...)` và `(s)`, `(1)`.
- Loại các entry có `(OLD)` (đã bỏ), `(ckb)` và `(bci)`. Đây là biến thể vẽ khác của **cùng một khái niệm**. BCI tự đánh dấu là "SYMBOL SYNONYM".
- Thứ tự ứng viên giữ theo thứ tự registry.

**Tập test (gold dựng sẵn)**
- 25 lemma, mỗi lemma có ≥ 2 entry Bliss cho các nghĩa khác nhau: bank, bat, light, spring, bark, match, right, present, fall, plant, date, kind, mean, rock, train, tie, pupil, well, key, current, close, hard, duck, line, mouse.
- Mỗi lemma có 2 câu tự nhiên, mỗi câu rõ một nghĩa, tổng 50 item. Thứ tự xáo với seed `20261129`.
- Số ứng viên mỗi item trung bình 2,68: 30 item có 2 ứng viên, 12 item có 3, 4 item có 4, 2 item có 5, 2 item có 6.
- Hai nghĩa của mỗi từ do tôi chọn theo luật "hai nghĩa đời thường phổ biến nhất có entry Bliss riêng". Tôi chốt lựa chọn trước khi chạy baseline.
- Riêng `date(1)`, `date(2)`, `date(3)` (29027, 29028, 29029) là ba cách viết ngày Y-M-D, D-M-Y, M-D-Y của cùng khái niệm ngày lịch. Chấp nhận cả ba (`gold_accept`).

**Các baseline**

| Mã | Tên | Có đăng ký trước không | Cách chọn |
|---|---|---|---|
| B1 | dictionary first-match | **Đăng ký trước** | Ứng viên đầu tiên theo thứ tự registry |
| B2 | most-frequent-sense | Có trong task | Nghĩa có tag count SemCor cao nhất trong WordNet 3.0 mà có ứng viên Bliss tương ứng. Tôi tự ánh xạ sang ID Bliss (bảng `MFS` trong `build_dataset.py`) |
| B3 | API bci-av | Bổ sung | Mô phỏng `getSymbolsByGloss(target)[0]` của `@bci-av/core`. Không khớp exact thì quay về B1 |
| B4 | simplified Lesk | Bổ sung, không đăng ký trước | Đếm từ trùng giữa câu và glosses + derivation |

**Lệnh tái lập**
```sh
cd RUN/spikes/bliss
python3 -I extract.py && python3 -I registry_map.py && python3 -I build_dataset.py
python3 -I score.py                      # baseline
python3 -I score.py llm_output.jsonl     # sau khi Coordinator chạy bước LLM theo llm_prompt.md
python3 -I render_sample.py
chromium --headless=new --no-sandbox --user-data-dir="$PWD/chromeprof" --disable-gpu --hide-scrollbars \
  --window-size=900,700 --screenshot="$PWD/sample.png" "file://$PWD/sample.html"
```
Môi trường: Python 3.14 stdlib, Chromium headless, profile tạm nằm trong thư mục spike. Không cài package nào.

## 3. Kết quả đo

### Q1. Baseline, n = 50 item / 25 từ (ĐO, từ `baseline_scores.txt`)

| Phương pháp | Đúng | Accuracy | Số từ đúng cả 2 nghĩa |
|---|---|---|---|
| B1 dictionary first-match (**baseline của ngưỡng**) | 24/50 | **48,0%** | 0/25 |
| B2 most-frequent-sense (WordNet SemCor) | 24/50 | 48,0% | 0/25 |
| B3 `getSymbolsByGloss` của bci-av | 24/50 | 48,0% | 0/25 |
| B4 simplified Lesk (bổ sung) | 30/50 | 60,0% | 6/25 |
| B0 ngẫu nhiên (kỳ vọng) | — | 42,1% | — |
| **LLM** | **chưa chạy** | — | — |

- Ba baseline từ điển cùng ra 48% chỉ là trùng hợp: mỗi cái đúng ở 24 item, đúng một nghĩa cho 24 trên 25 từ.
- **Muốn PASS, LLM phải đúng ≥ 40/50.** Khi đó chênh lệch là +32 điểm so với B1, nên điều kiện ≥ +15 tự đạt.

Kiểm tra `score.py`:
- File oracle (chọn đúng gold) cho 50/50 → PASS.
- File chọn theo MFS cho 24/50 → FAIL.
- Hai file kiểm tra này nằm trong scratchpad, không để trong spike.

**Verdict Q1: INCONCLUSIVE.** Tôi không được gọi LLM CLI, nên không có số LLM.
- **Ước tính, không phải số đo:** câu được viết cố ý cho rõ nghĩa, kèm derivation và màu từ loại. Một LLM hiện đại nhiều khả năng đạt > 90%.
- Chính vì vậy, PASS ở test này là **bằng chứng yếu** cho việc dùng trên văn bản web thật (xem mục 4).

### Q2. `bci-av` đã làm văn bản → ký hiệu chưa? (ĐO, đọc README, source và docs)

| Hạng mục | Kết quả |
|---|---|
| Số ký hiệu | 6.551, mỗi ký hiệu một file TS và một SVG. Edition BCI-AV 2026-09-12 |
| Trường dữ liệu | `bciAv`, `gloss`, `id` (slug), `synonyms[]` (EN), `names{}` (19 ngôn ngữ: en sv no fi hu de nl af ru is lt lv pl fr es pt it da eo), `derivation`, `pos` (màu), `svg` |
| Package | core, react, vue, elements, assets, sprite, css, và 19 package ngôn ngữ |
| Lookup có sẵn | `getSymbol(slug)`, `getSymbolByBciAv(n)`, `getSymbolsByGloss(g)` (exact), `searchSymbols(q)` (substring), `getName` |
| Text → symbol / tokenise / disambiguate | **Không có.** grep `annotat`, `sentence`, `disambig`, `tokeni` trên source và docs (trừ dữ liệu ký hiệu): không có tính năng nào |
| W3C / `adapt-symbol` / registry | **Không nhắc tới.** grep `w3c`, `wai-adapt`, `adapt-symbol`: 0 kết quả |
| Demo | Trang docs Astro có gallery: ô tìm theo synonym hoặc số BCI-AV, lọc theo màu. Không có ô dán văn bản |
| GitHub API (2026-11-29) | Tạo 2026-11-16, push 2026-11-23, 1 star, 0 fork |

- **Kết luận: còn khoảng trống (ĐÃ XÁC MINH trong repo).** `bci-av` là thư viện dữ liệu và render: biết ID thì vẽ được ký hiệu. Nó không có bước từ văn bản ra ID, không có bước chọn nghĩa, và không có tích hợp `adapt-symbol`. Repo này là **nền móng sẵn để dùng**, không phải đối thủ.
- **Chưa xác minh:** có công cụ khác (ngoài GitHub này) đã làm việc tương tự không. Lượt này không tìm prior art rộng hơn.

**Licence: phát hiện mâu thuẫn (ĐÃ XÁC MINH, cần xử lý trước khi demo).**
- `bci-av` (README, NOTICE, header file generated) ghi ký hiệu là **CC BY-SA 4.0**. Code là MIT.
- Trang licence của BCI tự mâu thuẫn:
  - Đoạn chính và cả hai câu trích dẫn mẫu ghi **CC BY 4.0**. Có 4 link tới `licenses/by/4.0`.
  - Một đoạn khác ghi *"BCI Blissymbol products must be redistributed with the same Creative Commons BY-SA 4.0 licence"*. Có 1 link tới `by-sa/4.0`.
- Card s3k-O3 trước đây nói "trang BCI không nói BY-SA". Nhận định đó **không đúng hẳn**.
- An toàn nhất: dùng câu trích dẫn mẫu (ii) của BCI. Nếu sửa hay phân phối lại file SVG thì coi như BY-SA. Không claim ký hiệu là MIT.

### Q3. ID có ánh xạ sang registry W3C không? (ĐO, `registry_map.json`)

| Chỉ số | Giá trị |
|---|---|
| Số dòng trong W3C registry (bảng ID + English) | 6.064 |
| ID có ở cả hai bên | **6.063** (registry chỉ thiếu bên bci-av đúng 1 ID: 28006) |
| ID chỉ bci-av có | 488: ID > 28084 thêm sau 2022, và các entry `(OLD)` |
| Cùng ID, danh sách synonym EN trùng hoàn toàn | 5.954 / 6.063 (98,2%) |
| Cùng ID, gloss đầu trùng | 6.014 / 6.063 (99,2%). Phần lệch chủ yếu do chính tả (organise/organize), thứ tự synonym, `(OLD)` |
| Mẫu ngẫu nhiên n = 150 (seed 7) | 142 ID có trong registry, 141 trùng gloss đầu |
| 3 ví dụ ID trong spec | 13621 = cup/mug, 17511 = tea, 14885 = home: **khớp bci-av** |

- **Verdict Q3: PASS.**
  - `bciAv` trong bci-av **chính là** concept ID dùng trong `adapt-symbol="…"` (spec gọi là "BCI concept index").
  - Không cần bảng ánh xạ.
- Lưu ý:
  - 488 ký hiệu mới của bci-av **không có** trong bản registry W3C 2022. Annotator nên gắn cờ hoặc ưu tiên ID có trong registry.
  - Bản thân spec có lỗi: Example 4 dùng `14885` nhưng lời giải thích ghi "14855 maps back to Home". 14855 không tồn tại.

### Bước 6. Render (ĐO, `sample.html`, `sample.png`)

- Đoạn văn mẫu 58 từ, gắn 12 `<span adapt-symbol>` trong `<ruby>`. `<rt>` chứa SVG Bliss inline. Có footer attribution BCI (CC BY 4.0, câu mẫu (ii)) và ghi chú BY-SA của bci-av.
- Chromium headless 900×700 render đúng: ký hiệu nằm trên chữ, không chồng lên nhau, không vỡ dòng.
- **Chi phí layout:** phải đặt `line-height: 3.6` thì ký hiệu mới không đè dòng trên. Đoạn văn cao gấp khoảng 2–3 lần bình thường. Đây là bằng chứng nhìn thấy được cho rủi ro "rối mắt" mà card đã nêu.
- Chỉ test 1 trang. Tiêu chí "10 trang không vỡ layout" của card **chưa kiểm**.

### Phân tích phụ: độ phủ trên văn bản chạy (ĐO, `coverage.txt`, n = 58 token, 1 đoạn)

| Số ứng viên của token | Số token |
|---|---|
| 0 | 8 |
| 1 | 25 |
| ≥ 2 | 25 (43%) |

- Token 0 ứng viên đều là động từ chia thì (walked, swam, took…), vì chưa có lemmatiser.
- Token mơ hồ gồm cả từ chức năng (a, of, to, on, my, we…).
- Vậy trên văn bản thật, chọn nghĩa là việc **thường xuyên** chứ không hiếm. Cần lemmatise và cần quyết định có gắn từ chức năng hay không.

## 4. Điều chưa kiểm được và cách chốt

1. **Accuracy của LLM (chặn verdict Q1).** Coordinator chạy `llm_prompt.md` blind với `llm_input.jsonl`, lưu `llm_output.jsonl`, rồi chạy `python3 -I score.py llm_output.jsonl`. Script tự in PASS/FAIL theo ngưỡng gốc. Mất khoảng 5 phút.
2. **Rủi ro nhiễm (contamination).** 50 câu do một worker Claude viết, cố ý rõ nghĩa. Nếu LLM chấm cũng là Claude, kết quả có thể bị thổi phồng. Nên chạy thêm một model khác họ, hoặc
3. **…một tập "khó" từ văn bản thật** để biết hiệu quả khi dùng thực tế: lấy 50 câu từ trang web hoặc Wikipedia chứa các từ trên, gán gold mù trước khi chạy. Tập hiện tại không đo:
   - lỗi tách token và lemmatise;
   - cụm từ (`take off`, `rock and roll` — ở đây tôi vẫn chấm `rock` → rock_music);
   - từ không có ký hiệu.
4. **Từ chức năng.** a, of, on, to cũng có 2+ ứng viên. Chưa quyết là gắn hay bỏ qua.
5. **Layout trên 10 trang thật** (tiêu chí card). Chạy `render_sample.py`-style injection trên 10 URL rồi chụp màn hình. Mất khoảng 30 phút.
6. **Người dùng AAC có hiểu tốt hơn không.** Không đo, và không được claim.
7. **Licence BY vs BY-SA.** Chỉ BCI trả lời dứt điểm được. Trong 4 ngày, dùng câu trích dẫn mẫu và coi SVG là BY-SA.

## 5. Đánh giá theo rubric Kiroween (dự đoán có điều kiện, không phải điểm giám khảo)

Giả định: LLM đạt ≥ 80% và sản phẩm là bookmarklet hoặc extension "dán hoặc mở trang → gắn `adapt-symbol` → render Bliss".

| Tiêu chí | Điểm | Lý do |
|---|---|---|
| Potential Impact | 5/10 | Spec W3C có nhu cầu thật. Nhưng số người dùng Bliss nhỏ và chưa có bằng chứng ký hiệu giúp hiểu bài hơn |
| Technological Implementation | 7/10 | Có pipeline rõ (lemmatise → ứng viên → LLM chọn nghĩa → attribute chuẩn → render) và đo được bằng `score.py`. Kiro spec/hooks dễ trình bày |
| Design | 5/10 | Ruby + SVG render sạch. Nhưng line-height ×3 làm trang nặng nề. Cần chế độ bật/tắt hoặc hover |
| Innovation | 7/10 | Chưa thấy công cụ nào tự gắn `adapt-symbol`. Spec cần ≥ 2 user agent để ra khỏi CR, nên demo này đóng góp thẳng vào điều đó |
| Presentation | 7/10 | Rất trực quan, quay 3 phút dễ: trước/sau, rồi các ca chọn nghĩa đúng/sai. Rủi ro là overclaim lâm sàng |

## 6. Đề xuất của agent (đề xuất, không phải kết quả đo)

1. **Hướng theo đúng tiêu chí exit của spec.**
   - Mục "CR Exit Criteria" yêu cầu *"at least two user agents (or extensions) react to the attribute"*. Spec tập trung vào **render**, không phải vào việc gán nhãn.
   - Đề xuất: xây **renderer extension** (đọc `adapt-symbol` có sẵn → vẽ Bliss bằng bci-av) làm lõi. Dùng LLM annotator làm "công cụ tác giả" sinh markup.
   - Câu chuyện Resurrection sẽ mạnh hơn: "hồi sinh spec W3C bị kẹt ở CR từ 2023 bằng một implementation thật". Card cũng xếp phần này là trung thực hơn "hồi sinh ngôn ngữ chết".
   - Bằng chứng: `data/adapt-symbols.txt` dòng 171–180 và kết quả Q3 (không cần ánh xạ).
2. **Đưa B4 Lesk vào video làm đối chứng "không cần LLM".** Lesk đạt 60%. Nếu LLM gần 100%, khoảng cách +40 điểm so với baseline không-LLM mạnh nhất là con số trung thực hơn so với +50 điểm so với first-match vốn bị giới hạn 50%.
3. **Đổi metric chính sang "từ đúng cả 2 nghĩa"** (baseline 0/25). Đây là con số không lẫn với độ may của first-match.
4. **Gắn cờ ID ngoài registry 2022** (488 ID). Giữ đúng conformance với registry W3C hiện có.

## 7. failures

- **Không chạy được bước LLM.** Luật spike cấm tự gọi AI CLI, nên Q1 còn INCONCLUSIVE.
- Lần gọi `curl` đầu bị lỗi cú pháp shell (`set --` trong vòng `for`). Chạy lại bằng một hàm; không ảnh hưởng dữ liệu.
- Lần chạy `build_dataset.py` đầu lỗi import, vì `python3 -I` bỏ thư mục script khỏi `sys.path`. Sửa bằng `sys.path.insert` trỏ tới thư mục spike, chỉ để nạp code tôi tự viết.
- Ở bản nháp đầu, đoạn văn mẫu dùng sai ID cho `school` và `house`. Assert phát hiện, đã sửa thành 16734 và 14905 trước khi render.
- Chromium chạy với `--no-sandbox`, chỉ mở file HTML do tôi viết, profile tạm ở `chromeprof/`.
- `kiroween-research/AGENTS.md` yêu cầu cập nhật `progress/`. Tôi **không** làm, vì task file giới hạn chỉ ghi trong `spikes/bliss/`.
- Ánh xạ MFS (B2) là phán đoán tay của tôi, dựa trên gloss WordNet. Với `bat`, `match`, `duck`, nghĩa top là động từ và không có ký hiệu Bliss, nên tôi lấy nghĩa kế tiếp có ký hiệu.
