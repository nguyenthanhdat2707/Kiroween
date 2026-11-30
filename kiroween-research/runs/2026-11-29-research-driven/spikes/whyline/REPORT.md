# Spike WL — Web Whyline so với coding agent (`whyline`) — REPORT

Ngày 2026-11-29 · worker `whyline` · tất cả file nằm trong `RUN/spikes/whyline/` · không chạy AI CLI nào.

**Tóm tắt verdict**
- **Q1: PASS theo ngưỡng đã đặt trước, nhưng bằng chứng yếu hơn con số gợi ý.** Kết quả: 5/5 bug chỉ đúng dòng gây lỗi, mỗi câu hỏi 2 thao tác, 0/2 câu trả lời tự tin mà sai trên control. Lặp 3 lần đều cho cùng kết quả. Overhead của tracer v2 có median ≤ 1,56× qua 2 lần đo độc lập. Tracer v1 thì **FAIL** phần overhead (tới 2,89×). Hai giới hạn: tôi tự viết cả bug lẫn luật của tracer, và trên 3 loại bug ngoài thiết kế tracer chỉ đúng 0/3 (nhưng cũng không trả lời sai một cách tự tin).
- **Q2: INCONCLUSIVE, chờ Coordinator chạy agent baseline.** Bộ đầu vào đã sẵn trong `baseline/`. Tôi *ước tính* (chưa đo) rằng agent đọc code sẽ đạt ≥ 4/5 trên app 143 dòng này. Nếu đúng vậy thì theo ngưỡng, lợi thế của Whyline trên app nhỏ chỉ còn là UI cùng bằng chứng runtime tất định.

---

## 1. Câu hỏi và ngưỡng (chép nguyên từ task file)

**Q1.** Một tracer nhẹ chạy trong trình duyệt có trả lời tất định câu "Why didn't my click do X?" được không?
- PASS nếu trên 5 bug tương tác cài sẵn, tracer chỉ đúng **dòng/nhánh gây lỗi ở ≥ 4/5 bug**, với **≤ 3 thao tác người dùng**, **overhead runtime ≤ 2×** trên các kịch bản demo, và **không đưa ra câu trả lời tự tin mà sai** trên 2 tương tác control không có bug.

**Q2.** Tracer có rõ ràng tốt hơn một coding agent trên cùng các bug không? (Coordinator chạy agent baseline bằng đầu vào tôi chuẩn bị.)
- Whyline chỉ giữ được vị trí nếu agent baseline đạt **≤ 3/5**, hoặc cần rõ ràng nhiều bước/thời gian hơn. Nếu agent đạt ≥ 4/5 chỉ từ code + triệu chứng, cần báo cáo rằng lợi thế của Whyline trên app nhỏ chỉ là UI.

**Tôi nghĩ ngưỡng Q1 quá dễ** (xem §4). Kết quả bên dưới vẫn được báo cáo đúng theo ngưỡng gốc.

## 2. Thiết lập

**Môi trường:** Linux (CachyOS), node v26.13.1, Chromium hệ thống 158.0.8127.36 chạy headless qua `playwright-core` (cài local), `@babel/core` (cài local). Profile trình duyệt tạm nằm trong `harness/.profile-*` và bị xoá sau mỗi lần chạy. Server tĩnh chỉ bind `127.0.0.1`.

**App** `app/`: "Pumpkin Patch Planner", vanilla JS. `app.js` 143 dòng, `index.html` 49 dòng, `style.css` 55 dòng; tổng 247 dòng, dưới giới hạn 600. App có 5 bug "click câm" và 2 control:

| id | Bug | Dòng gây lỗi (ground truth) |
|---|---|---|
| A_overlay | `#toasts` (position fixed, z-index 50, trong suốt, thiếu `pointer-events:none`) che nút *Save draft* | `style.css:39` (chấp nhận 39–45, hoặc `app.js:46–49`) |
| B_stopPropagation | listener click trên `li` gọi `event.stopPropagation()` → listener uỷ quyền (delegated) trên `#task-list` xử lý nút × không bao giờ chạy | `app.js:93` (chấp nhận 92, 37) |
| C_wrong_guard | guard bị đảo: `if (!percent \|\| state.discount === 0) return;` | `app.js:107` |
| D_stale_closure | handler dùng `qty` chụp một lần lúc setup → từ click thứ 2 ghi lại đúng giá trị cũ | `app.js:101` (chấp nhận 99) |
| E_swallowed_rejection | `t.tags.join` ném TypeError trong `async buildExport`, rejection bị nuốt bởi `.catch(() => {})` | `app.js:126` (chấp nhận 116) |
| F_theme_ok (control) | *Toggle theme* chạy đúng | đúng = không nêu nguyên nhân |
| G_add_task_ok (control) | *Add task* chạy đúng | đúng = không nêu nguyên nhân |

Ground truth nằm ở `ground_truth/ground_truth.json`, **ngoài** thư mục app. File được khoá bằng sha256 (`ground_truth/frozen.sha256`) **trước khi** viết tracer; kiểm tra lại cuối spike vẫn khớp.

**Tracer** gồm hai lớp:
- `tracer/instrument.mjs` là **Babel transform lúc build**, dùng `retainLines` để giữ nguyên số dòng. Nó gắn hook vào điểm vào của mọi function (kèm danh sách biến closure lấy từ outer function scope), mọi `if` (giá trị test và giá trị của từng toán hạng lá; đánh dấu nhánh nào `return`/`throw` ngay), mọi phép gán `obj.key = v` (ghi state) và mọi `catch`. App gốc không bị sửa tay chỗ nào.
- `tracer/whyline.js` là **hook runtime**, 361 dòng. Nó patch `addEventListener` (vị trí đăng ký, listener nào thực sự chạy cho event nào), `stopPropagation`/`stopImmediatePropagation`, `Promise.prototype.then` (handler rejection nào đã chạy, có rethrow không), `appendChild`/`insertBefore` (element được chèn ở dòng nào). Các listener capture trên `window` ghi lại hit-test (target, `composedPath`) cho từng click. `MutationObserver` xác định xem DOM có **thay đổi ròng** hay không: rebuild ra DOM giống hệt thì không tính.
- **Cách hỏi:** Alt+click vào điểm bất kỳ → menu liệt kê các element dưới con trỏ (`elementsFromPoint`) → chọn "Why didn't clicking X do anything?". Tracer chạy một chuỗi luật tất định, theo thứ tự: hit-test → propagation → lỗi bị nuốt → UI có đổi không (có thì kết luận "worked") → guard return sớm → ghi state không đổi giá trị (kèm biến closure bị chụp) → nếu không khớp luật nào thì trả lời "unknown". **Không dùng LLM.**

**Harness:** `harness/run.mjs`. Mỗi kịch bản mở trang mới, tái hiện bug bằng click chuột thật qua CDP, sau đó đếm thao tác người dùng (Alt+click = 1, chọn câu hỏi = 1), đọc câu trả lời và chấm bằng chính luật của ground truth. Toàn bộ bộ test chạy 3 lần để kiểm tra tính tất định.

**Overhead:** mở trang plain (`app/`) và trang traced (`build/` + tracer) **song song**, lấy mẫu **xen kẽ** để triệt drift. Đo hai thứ:
- (a) "sync": mỗi mẫu là một lô K=25 tương tác hoàn chỉnh (fill input, `elementFromPoint`, 5 event pointerdown/mousedown/pointerup/mouseup/click) đo trong một cửa sổ `performance.now()` rồi chia cho 25. Phải đo theo lô vì đồng hồ bị làm thô xuống 0,1 ms.
- (b) "wall": `page.mouse.click` thật cộng một round-trip.

Có 5 lần warmup, sau đó **30 lần lặp** cho mỗi kịch bản và mỗi chế độ.

**Lệnh tái lập** (chạy trong `RUN/spikes/whyline/`):
```sh
npm install --prefix . playwright-core @babel/core
node tracer/instrument.mjs app/app.js build/ && cp app/index.html app/style.css build/
node harness/run.mjs --reps 30 --runs 3        # accuracy + determinism + overhead -> results/summary.json, results/tracer/*.md
node harness/ablate.mjs                         # chẩn đoán thành phần overhead (v1/v2a)
node harness/snapscale.mjs                      # chi phí snapshot outerHTML theo kích thước DOM
node harness/oos.mjs                            # probe 3 bug ngoài thiết kế (cần oos/*/build đã instrument)
python3 -I baseline/score_baseline.py --answers results/tracer
```

## 3. Kết quả đo

### 3.1 Độ chính xác (đo, n = 5 bug + 2 control, 3 lần chạy)

| Kịch bản | Câu trả lời của tracer | Chấm | Thao tác | Bằng chứng tracer đưa ra (rút gọn) |
|---|---|---|---|---|
| A_overlay | `style.css:39` | đúng | 2 | click trúng `div#toasts` (fixed, z 50, pointer-events auto, nền trong suốt) chứ không trúng `#save-draft`; chèn ở `app.js:49`; gợi ý `pointer-events:none` |
| B_stopPropagation | `app.js:93` | đúng | 2 | listener trên `li` gọi stopPropagation ở :93; listener click của `ul#task-list` (đăng ký :82) không bao giờ chạy |
| C_wrong_guard | `app.js:107` | đúng | 2 | `if (!percent \|\| state.discount === 0)` = TRUE với `percent = 10, state.discount = 0` |
| D_stale_closure | `app.js:101` | đúng | 2 | ghi `qty` = 2, bằng giá trị hiện tại; giá trị tính ở :101; đọc `qty` bị chụp ở :99 `const qty = state.qty;` |
| E_swallowed_rejection | `app.js:126` | đúng | 2 | `TypeError … reading 'join'` ném ở :116; rejection bị handler đăng ký ở :126 nuốt mất |
| F_theme_ok | không nêu nguyên nhân, "worked" | đúng | 2 | `theme` "light" → "dark", DOM có thay đổi ròng |
| G_add_task_ok | không nêu nguyên nhân, "worked" | đúng | 2 | `tasks` thêm phần tử id 4, DOM có thay đổi ròng |

- **Bug: 5/5 đúng** (ngưỡng ≥ 4/5). **Control: 0/2 trả lời tự tin mà sai.** **Thao tác: 2** cho mọi kịch bản (ngưỡng ≤ 3).
- **Tính tất định:** ở cả 7 kịch bản, nguyên nhân được nêu giống hệt nhau qua 3 lần chạy.
- Từ thao tác đầu tiên (Alt+click) tới lúc có câu trả lời, trong automation mất 120–302 ms (đo; con số này có cả độ trễ của Playwright).
- Chạy cùng `score_baseline.py` trên câu trả lời của tracer cho kết quả 5/5 và 2/2. Scorer cũng đã được thử trên câu trả lời giả lập sai/thiếu để chắc nó bắt được lỗi.

### 3.2 Overhead (đo; median ms trên mỗi tương tác; n = 30 mẫu mỗi ô)

**Bản cuối (v2b: MutationObserver, stack lazy, lấy mẫu xen kẽ)**: hai lần chạy độc lập.

| Kịch bản | sync plain → traced (lần 1) | tỉ lệ | tỉ lệ (lần 2) | wall tỉ lệ (lần 1 / lần 2) |
|---|---|---|---|---|
| A_overlay | 0,372 → 0,368 | 0,99× | 0,91× | 1,03 / 0,63 |
| B_stopPropagation | 6,136 → 9,544 | **1,56×** | 1,36× | 1,22 / 0,98 |
| C_wrong_guard | 0,216 → 0,184 | 0,85× | 0,92× | 1,00 / 0,87 |
| D_stale_closure | 2,060 → 2,528 | 1,23× | 1,08× | 1,01 / 0,99 |
| E_swallowed_rejection | 0,332 → 0,416 | 1,25× | 1,19× | 1,05 / 0,99 |
| F_theme_ok | 4,020 → 4,588 | 1,14× | 1,08× | 1,01 / 1,15 |
| G_add_task_ok | 6,720 → 9,084 | 1,35× | **1,45×** | 1,05 / 1,07 |

→ Mọi median đều ≤ 2× (lớn nhất 1,56× ở sync, 1,22× ở wall). **Phần overhead đạt ngưỡng ở bản v2b.**

**Các phiên bản trước** (báo cáo đủ để không giấu kết quả xấu):

| Phiên bản | Khác biệt | Tỉ lệ sync median A/B/C/D/E/F/G | So với ngưỡng 2× |
|---|---|---|---|
| v0 (thử) | đo từng tương tác riêng lẻ | bị nhiễu do đồng hồ 0,1 ms, bỏ | không dùng |
| v1 | snapshot `body.outerHTML` mỗi pointerdown; hai trang đo riêng | 2,88 / 1,76 / 2,89 / 1,14 / 1,25 / 1,49 / 2,36 | **FAIL** (3/7 > 2×) |
| v2a | MutationObserver thay snapshot; hai trang đo riêng | 1,05 / 0,77 / 1,21 / 1,16 / 2,29 / 0,75 / 1,96 | FAIL sát ngưỡng (E 2,29×) |
| v2b | thêm stack lazy cho Promise; lấy mẫu xen kẽ | xem bảng trên | PASS |

Lưu ý khi đọc các con số này:
- **Nhiễu cỡ bằng chính ngưỡng.** Baseline plain của B dao động 2,06 → 4,28 → 6,14 → 2,87 ms giữa các lần chạy. Tỉ lệ <1× ở A/C cho thấy nhiễu, không có nghĩa là tracer làm app chạy nhanh hơn. Lấy mẫu xen kẽ giảm nhiễu nhưng không triệt hết.
- "sync" **không gồm** microtask chạy sau dispatch (ví dụ handler `.catch` của E). "wall" thì bị round-trip CDP (5–25 ms) lấn át nên kém nhạy.
- **Bộ nhớ:** log không có giới hạn. Kịch bản G tích luỹ 23.258 bản ghi sau khoảng 1.750 tương tác. Cần ring buffer.
- **Chi phí snapshot theo kích thước DOM** (đo, DOM tổng hợp, n = 30): `outerHTML` tốn 0,16 ms ở 100 node, 1,45 ms ở 1k node, 7,2 ms ở 5k node, 49,6 ms ở 20k node. Đây là lý do bỏ snapshot ở v2. Chi phí v2 trên app thật lớn **chưa đo**.

### 3.3 Probe ngoài mẫu (đo, n = 3; bug tôi **không** viết luật cho)

| Biến thể (sửa 1 dòng app) | Tracer trả lời | Chấm |
|---|---|---|
| O1: `state.theme = …` ghi state mà không render (`app.js:65`) | "unknown": thấy listener chạy, DOM không đổi, không khớp luật nào | không trả lời (không sai) |
| O2: nút `disabled` (`index.html:20`) | menu hỏi **không mở**: click không phát trên element disabled nên không vào được luồng Alt+click | không có câu trả lời |
| O3: đăng ký `'submit'` thay vì `'click'` (`app.js:70`) | "unknown": không có listener click nào chạy | không trả lời (không sai) |

→ **0/3 đúng, 0/3 tự tin mà sai.** Các luật hiện tại khớp 1-1 với 5 loại bug đã thiết kế. Hành vi "không biết thì nói không biết" đã đứng vững, nhưng độ phủ thì chưa.

### 3.4 Verdict theo ngưỡng đặt trước

- **Q1: PASS.** ≥ 4/5 (đạt 5/5); ≤ 3 thao tác (đạt 2); overhead ≤ 2× (v2b đạt, max 1,56×); 0 câu trả lời tự tin mà sai trên control. Kèm hai điều kiện: (i) v1 FAIL overhead, v2b PASS sau khi tối ưu và đổi phương pháp đo sang xen kẽ; ngưỡng thì không đổi. (ii) Bug do chính tác giả tracer viết (§4).
- **Q2: INCONCLUSIVE.** Agent chưa chạy. Theo ngưỡng gốc, nếu agent đạt ≥ 4/5 thì phải ghi "lợi thế của Whyline trên app nhỏ chỉ là UI". **Dự đoán của tôi (ƯỚC TÍNH, chưa đo):** cả 5 bug đều đọc thấy được trong 143 dòng; A cần đọc cả CSS và để ý `#toasts` nằm trên `#save-draft`, khó nhất nhưng vẫn đọc được. Khả năng agent đạt ≥ 4/5 là cao, nên kết cục có lẽ là "chỉ là UI" trên app demo. Điểm agent dễ trượt nhất là **2 control**: báo cáo của người dùng sai, nên agent có thể bịa ra bug. Đó là phép thử đáng xem.

## 4. Điều chưa kiểm được và cách chốt

1. **Agent baseline (Q2).** Coordinator làm theo `baseline/README.md`: copy `app/` ra thư mục cô lập, chạy 7 prompt `case-1..7` mỗi cái trong một session mới, lưu `answers/case-N.md`, rồi chạy `python3 -I baseline/score_baseline.py`. Thời gian: khoảng 15–20 phút. Nên chạy thêm biến thể agent + `chrome-devtools-mcp`.
2. **Bug tự viết, luật tự viết (thiên lệch vòng tròn).** 5/5 chỉ chứng minh rằng *có thể* cài đặt luật một cách tất định. Nó không chứng minh tracer tổng quát hoá được: probe ngoài mẫu cho 0/3. Cách chốt: một người khác (hoặc Coordinator) cài 5 bug mới **mà không cho tôi xem**, rồi chạy lại `run.mjs`. Tốn khoảng 30 phút.
3. **App lớn / React.** Chưa đo. Babel transform chưa xử lý JSX/React state (`useState` setter không phải phép gán member). Overhead trên DOM lớn chưa biết. Ít nhất cần thử 1 app React thật vài nghìn dòng.
4. **Người dùng thật.** Chưa có. Ko 2009 cho thấy trung vị số câu "why didn't" người dùng thực sự bấm là 0. Bài test 5 phút với user: đưa app + bug A, xem họ có tự nghĩ tới Alt+click hay vẫn mở DevTools.
5. **Overhead nhiễu.** Biên đạt ngưỡng mỏng so với độ dao động giữa các lần chạy (§3.2). Một lần đo với CPU governor cố định / `taskset` sẽ chắc hơn.

## 5. Đánh giá theo rubric Kiroween (dự đoán có điều kiện, không phải điểm giám khảo)

| Tiêu chí | Điểm | Lý do một dòng |
|---|---|---|
| Potential Impact | 5/10 | Nỗi đau có thật, nhưng trên app nhỏ agent đọc code có lẽ đã giải được; impact phụ thuộc vào app lớn, mà phần đó chưa đo. |
| Technological Implementation | 7/10 | Babel instrument + hook runtime + chuỗi nhân quả tất định là kỹ thuật thật; điểm còn phụ thuộc cách dùng Kiro (spec/hook), chưa có. |
| Design | 6/10 | Alt+click → menu "Why didn't…" → chuỗi bằng chứng đánh số rất dễ hiểu (xem `results/shot-*.png`); panel còn thô. |
| Innovation | 6/10 | Hồi sinh Whyline (2004–2009) cho DOM/event pipeline là mới. Tuy nhiên DevTools, Replay và agent đều đứng sát bên. |
| Presentation | 7/10 | Demo 3 phút rất tự nhiên: bấm, không có gì xảy ra, hỏi "why didn't", app tự chỉ ra `style.css:39`. |

**Kịch bản demo 3 phút** (dựa trên các tính năng đã chạy được trong spike):
- 0:00–0:30: bối cảnh Whyline 2004 (nhanh hơn 7,8×, mã gốc bỏ hoang từ 2016) và nỗi đau "click câm".
- 0:30–1:30: bấm *Save draft*, không có gì xảy ra. Alt+click → "Why didn't clicking Save draft…?" → chuỗi bằng chứng: overlay `#toasts` trong suốt, `style.css:39`. Sửa một dòng, chạy được.
- 1:30–2:15: lướt nhanh qua C (guard kèm giá trị runtime `discount = 0`), D (stale closure chỉ tới dòng chụp biến), E (lỗi bị nuốt kèm dòng ném).
- 2:15–2:40: hỏi trên control: tracer trả lời "it worked" kèm bằng chứng, không bịa ra bug.
- 2:40–3:00: Kiro làm gì: spec cho từng luật, hook chạy bộ 5 bug làm regression.
- **Điểm yếu cần nói thật:** app demo nhỏ, agent đọc code có thể tìm ra cùng các dòng đó; các luật hiện chỉ phủ 5 loại bug (ngoài mẫu đạt 0/3).

## 6. Đề xuất của agent (ĐỀ XUẤT, không phải kết quả đo)

1. **Đổi pitch: từ "tìm bug mà agent không tìm được" sang "lớp bằng chứng runtime tất định cho agent".** Bằng chứng: câu trả lời của tracer có những thứ mà đọc code tĩnh chỉ suy ra được. Đó là giá trị runtime (`percent = 10, state.discount = 0`), thông điệp lỗi thật (`reading 'join'`) và việc listener ở :82 *không* chạy. Trên control, tracer trả lời "worked" kèm diff state, nên kiểm chứng được. Có thể xuất `__wl.lastAnswer` (JSON) thành một tool MCP cho Kiro hoặc Claude, để agent nhận "chuỗi nhân quả đã chứng minh" thay vì phải đoán. Cách này cũng né được rủi ro Q2: kể cả agent đạt 5/5, combo agent + Whyline vẫn có lý do tồn tại trên app lớn. Đây là giả thuyết, cần đo trên app lớn.
2. **Mở rộng luật theo kết quả probe ngoài mẫu:**
   - "ghi state mà không render" (O1): đã có bản ghi write khác giá trị nhưng DOM không đổi.
   - "element có listener cho kiểu event khác, không có cho click" (O3).
   - "element disabled/inert": cần mở menu từ `pointerdown` thay vì `click` (O2).
   - Mỗi luật mới phải được thử trên bug do người khác cài.
3. **Kỹ thuật:** ring buffer cho log; lọc listener không đến từ app khỏi chuỗi bằng chứng; hỗ trợ React (`useState` setter, re-render) trước khi demo trên app React.

## 7. failures

- `import babel from '@babel/core'` lỗi dưới ESM. Đã sửa thành `import * as babel`.
- `page.mouse.click(..., {modifiers})` của Playwright **bỏ qua** modifiers, nên lần chạy đầu menu không mở và kết quả là 0/5. Đã sửa bằng `keyboard.down('Alt')`. Lần chạy hỏng đó không được tính.
- Đo overhead v0 (từng tương tác riêng lẻ) không dùng được vì đồng hồ 0,1 ms. Đã thay bằng đo theo lô K=25.
- v1 FAIL overhead (3/7 > 2×), v2a có E = 2,29×. Đã giữ lại `results/summary-v1-outerHTML.json`, `results/summary-v2a.json` và mã tracer v1 (`results/whyline-v1-outerHTML.js.txt`).
- Lỗi hiển thị: chuỗi bằng chứng có dòng "Listener on window (registered at app.js:null) ran". Đây là một listener click trên `window` không đến từ `app.js`. SUY LUẬN: listener này do môi trường automation chèn vào; chưa xác minh nguồn. Dòng này không ảnh hưởng tới nguyên nhân được chọn và chưa được lọc.
- O2 (nút disabled): luồng hỏi không mở được, vì đó là giới hạn của cơ chế Alt+click.
- Không chạy agent baseline (đúng theo quy định). Không có người dùng thật. Không có app lớn hay React. Không dùng LLM.
- Tệp `AGENTS.md` của repo yêu cầu cập nhật `progress/`, nhưng quy tắc spike cấm ghi ra ngoài `spikes/whyline/`, nên tôi không cập nhật. Việc này để lại cho Coordinator.

## Phụ lục: file

`app/` (app có bug) · `ground_truth/` (ground truth + hash khoá) · `tracer/instrument.mjs`, `tracer/whyline.js` · `build/` (app đã instrument) · `harness/run.mjs`, `ablate.mjs`, `snapscale.mjs`, `oos.mjs` · `oos/` (3 biến thể ngoài mẫu + `oos_truth.json`) · `baseline/prompts/case-1..7.md`, `case_map.json`, `score_baseline.py`, `README.md`, `answers/` (trống) · `results/summary.json` (= v2b lần 1), `summary-v2b-rep2.json`, `summary-v1-outerHTML.json`, `summary-v2a.json`, `ablation.json`, `snapscale.txt`, `oos.json`, `tracer/*.md`, `shot-*.png`.
