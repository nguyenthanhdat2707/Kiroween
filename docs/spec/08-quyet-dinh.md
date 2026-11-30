# 08 — Sổ quyết định

> Nguồn chuẩn cho **mọi quyết định** của dự án. Agent chỉ được triển khai quyết định 🔒/✏️. Spec kỹ thuật ghi mã `D-xx` trong Decision log của [`design.md`](../../.kiro/specs/vocal-joystick/design.md) khi áp dụng.
> Mỗi thẻ: vấn đề → đề xuất → phương án và đánh đổi → hệ quả nếu duyệt → ô ý kiến của chủ dự án. Duyệt bằng cách đổi trạng thái trong bảng danh mục (⏸ → 🔒 / ✏️ / ❌) hoặc ghi vào ô ý kiến.

## Danh mục

| Mã | Quyết định | Phạm vi | Trạng thái | Nguồn đề xuất |
|---|---|---|---|---|
| **D-00** | Cơ chế đồng bộ Human Review ↔ spec kỹ thuật | Quy trình | ⏸ | 00-README §5 |
| **D-01** | Dwell chỉ đếm khi im lặng (chống bấm nhầm) | UX, R8 | ⏸ | critique a11y + judge |
| D-02 | Gate im lặng hai mức có trễ | DSP, R4 | ⏸ | SYNTHESIS S6 |
| D-03 | Gate độ tin cậy top-1 | DSP, R4 | ⏸ | spec hiện tại |
| D-04 | Tốc độ: **mặc định cố định**, tốc độ theo độ to chỉ là phương án dự phòng nếu H3 trượt | DSP, R4 | ✏️ đổi theo nghiên cứu Phase I (30/11) | `docs/interaction-research/BAO-CAO.md` |
| D-05 | Concept sản phẩm: C1 VoiceDraw & Fitts Lab | Sản phẩm | ⏸ | G1 |
| D-06 | Bố cục vừa 1366×768 không cuộn, ≤ 5 nút hiện | UI | ⏸ | critique a11y |
| D-07 | Stop Mic tách góc riêng, dwell 1,5 s | UI | ⏸ | critique a11y |
| D-08 | Bút nhấc sau 500 ms im lặng; Undo theo cả nét | UX, R9 | ✏️ thay bằng D-18 (30/11) | critique a11y |
| D-09 | Fitts báo hai số (có/không dwell), bỏ số tự bịa | R10 | ⏸ | critique judge |
| D-10 | Design system "Lantern" + các sửa contrast | UI | ⏸ | W1.2 + critiques |
| D-11 | Stack: TS thuần, DOM native, 0 dependency runtime | Kiến trúc | ⏸ | G2, STACK.md |
| D-12 | DSP: AudioWorklet chỉ thu âm, port `vj-core.js` sang TS | Kiến trúc | ⏸ | ADR-002 |
| D-13 | Độ chính xác đo bằng Node replay; trình duyệt chỉ đo latency/im lặng/riêng tư | Kiểm thử | ⏸ (5 ghế tranh luận đồng thuận, chủ dự án chưa duyệt) | SYNTHESIS S1 |
| D-14 | Thêm thời điểm nhận khung vào `RawFrame` (latency bị báo thấp) | Thiết kế | ⏸ | review kiến trúc (block) |
| D-15 | Observability: Orca-native + báo cáo sinh tự động | Vận hành | ⏸ | G3 |
| D-16 | Fitts xuống **P1**; cắt theo thứ tự Fitts → thêm độ dày → đường tròn | Phạm vi | 🔒 30/11 | chủ dự án |
| D-18 | Mô hình nét "đi thì không vẽ, vẽ thì có chủ đích": Move mặc định, chọn công cụ cho từng nét, nét kết thúc khi im lặng ≥ 500 ms | UX, R9 | 🔒 30/11 (chờ H2 xác nhận tham số) | Phase I |
| D-19 | Đường thẳng và đường tròn bằng 2 điểm, có xem trước | UX | 🔒 30/11 | Phase I |
| D-20 | Bảng màu và độ dày có sẵn trên trang nút cố định | UI | 🔒 30/11 | Phase I |
| D-21 | Kịch bản demo: thiệp Halloween (tạm chọn) | Demo | 🔒 30/11 (tạm) | Phase I |
| D-22 | Chạy H1–H3 trước khi chốt spec | Quy trình | 🔒 30/11 | chủ dự án |
| D-17 | Sửa 3 lỗi block của review spec (công thức Fitts, test cho task 1, latency khi chưa có bản ghi) | Spec | ⏸ | `docs/spec-debate/review1.json` |

---

## D-00 — Cơ chế đồng bộ Human Review ↔ spec kỹ thuật

| | |
|---|---|
| Trạng thái | ⏸ Chờ duyệt |
| Ảnh hưởng | Toàn bộ `docs/spec/`, `.kiro/specs/`, `scripts/gate.sh`, steering, `AGENTS.md` |

**Vấn đề.** Hai bộ tài liệu cùng mô tả một hệ thống sẽ lệch nhau nếu cả hai đều được sửa tay.

**Đề xuất.** Mỗi loại thông tin một nguồn chuẩn (quyết định → Human Review; câu chữ tiêu chí/tham số/task → spec kỹ thuật), khối số liệu trong Human Review được sinh tự động, `scripts/spec-sync.py` kiểm tra độ phủ, lệch (`spec-hash`) và D-id; chạy trong gate. Chi tiết: [00-README §5](00-README.md#5-cơ-chế-đồng-bộ-đề-xuất--cần-duyệt-xem-d-00).

| Phương án | Ưu | Nhược |
|---|---|---|
| A. Chỉ viết tay, review định kỳ | Không tốn công cụ | Lệch là chắc chắn sau vài lần sửa; không phát hiện được |
| **B. Nguồn chuẩn tách vai + khối sinh tự động + kiểm tra trong gate** | Lệch bị phát hiện tự động; không chép số tay | ~1 giờ viết script; cần kỷ luật đánh dấu khối GEN |
| C. Sinh toàn bộ Human Review từ spec kỹ thuật | Không bao giờ lệch | Mất phần giải thích/phản biện — chính là thứ chủ dự án cần |
| D. Bỏ spec kỹ thuật, agent đọc Human Review | Một bộ duy nhất | Mất định dạng EARS/property mà Kiro cần để sinh test; tiếng Việt + diễn giải làm giảm độ chặt |

**Đánh đổi chấp nhận nếu chọn B:** thêm ~1 giờ; mọi thay đổi spec phải đi qua D-id.

> **Ý kiến chủ dự án:** _…_

---

## D-01 — Dwell chỉ đếm khi im lặng

| | |
|---|---|
| Trạng thái | ⏸ Chờ duyệt |
| Thay đổi spec | **Sửa R8.1** ([requirements.md · Requirement 8](../../.kiro/specs/vocal-joystick/requirements.md#requirement-8-dwell-selection-and-hands-free-controls)); ảnh hưởng R10 (Fitts), Property 24 |
| Đề xuất bởi | Kiro critique a11y (block A1) + critique judge; quan sát trong headless test của prototype |

**Vấn đề.** Hiện tại (R8.1) dwell đếm thời gian **mỗi khi con trỏ nằm trong nút**, kể cả khi đang di chuyển. Nút cao/rộng 260 px; ở tốc độ tối đa 420–480 px/s một lần lướt qua mất ~0,6 s — **bằng** thời gian dwell. ✅ Prototype đã ghi nhận một lần bấm nhầm Zoom+ (`docs/clarification/product/prototypes/NOTES.md`). Nếu lướt qua **Stop Mic**, phiên kết thúc và người dùng không có tay để bật lại.

**Đề xuất.** Thanh tiến trình dwell chỉ tăng khi **gate im lặng đóng** (bạn đã ngừng phát âm) và con trỏ nằm trong nút. Đi ngang qua nút trong lúc đang phát âm → không bao giờ bấm.

```
 hiện tại (R8.1):   ─ phát âm ──▶[nút]──▶   tiến trình tăng ngay khi vào nút → có thể bấm nhầm
 đề xuất (D-01):    ─ phát âm ──▶[nút] ⏹ im lặng 0,6 s → bấm      (đi qua mà không dừng → không bấm)
```

| Phương án | Ưu | Nhược |
|---|---|---|
| Giữ nguyên R8.1 | Nhanh nhất, khớp cách đo Fitts kinh điển | Bấm nhầm khi lướt qua (đã quan sát) |
| **Dwell chỉ đếm khi im lặng** | "Dừng lại" là việc giọng nói làm tốt nhất; không còn bấm nhầm khi di chuyển | Mỗi lần chọn phải ngừng phát âm → thời gian Fitts dài hơn, bits/s có thể < 0,8 (❓ chưa đo) |
| Dwell dài hơn (1–1,5 s) cho mọi nút | Đơn giản | Chậm toàn bộ; vẫn bấm nhầm nếu di chuyển chậm |
| Âm thứ 5 để "bấm" | Nhanh | Đã bị loại ở tranh luận: tốn tách biệt âm, mệt giọng |

**Hệ quả nếu duyệt:** sửa R8.1, Property 24; màn Fitts ghi rõ thời gian gồm cả bước dừng (D-09); con số 0,8 bits/s vẫn chỉ là mục tiêu mở rộng.

> **Ý kiến chủ dự án:** _…_

---

## D-02 — Gate im lặng hai mức có trễ

| | |
|---|---|
| Trạng thái | ⏸ |
| Spec kỹ thuật | R4.10, Glossary `Voice_Gate`; design.md · Design decisions → Voice gate; Property 16 |
| Thẻ liên quan | [R04](02-yeu-cau/R04-gate-im-lang-va-do-tin-cay.md) |

**Vấn đề.** Spike dùng một ngưỡng duy nhất (mức im lặng + 12 dB). Khi độ to dao động quanh ngưỡng, gate bật tắt liên tục. Trong chế độ vẽ, mỗi lần tắt là một lần nhấc bút, nên nét vẽ đứt thành nhiều đoạn.

**Đề xuất.** Hai mức: gate mở khi độ to vượt mức VÀO, đóng khi xuống tới mức THẢ, ở giữa thì giữ trạng thái cũ. Mức THẢ = mức im lặng + 6 dB, mức VÀO = THẢ + 6 dB (🔧 cả hai là giá trị khởi điểm, tinh chỉnh trên bản ghi của bạn).

| Phương án | Ưu | Nhược |
|---|---|---|
| Một mức (spike) | Ít tham số nhất | Nhấp nháy quanh ngưỡng, nét vẽ đứt |
| **Hai mức có trễ** | Chống nhấp nháy; thêm 1 tham số và 1 property test | Phải tinh chỉnh thêm Gate_Margin |
| Ngưỡng tự thích nghi theo nhiễu nền | Chịu được phòng thay đổi độ ồn | Khó test; có thể coi luôn giọng người dùng là nhiễu |

**Hệ quả nếu duyệt:** giữ nguyên R4.10 và Property 16 như spec hiện tại.

> **Ý kiến chủ dự án:** _…_

---

## D-03 — Gate độ tin cậy dùng xác suất cao nhất (top-1)

| | |
|---|---|
| Trạng thái | ⏸ |
| Spec kỹ thuật | R4.3, Glossary `Motion_Gate`, `Confidence_Threshold`; Property 17 |
| Thẻ liên quan | [R04](02-yeu-cau/R04-gate-im-lang-va-do-tin-cay.md) |

**Vấn đề.** Bộ phân loại luôn trả về một âm "thắng", kể cả khi nó gần như đoán mò. Nếu cho con trỏ đi theo mọi khung, nó sẽ đi sai hướng mỗi khi âm của bạn nằm giữa hai âm đã hiệu chỉnh.

**Đề xuất.** Con trỏ chỉ đi khi xác suất của âm thắng ≥ ngưỡng (🔧 khởi điểm 0,7). Ngưỡng cuối cùng được chọn trên bản ghi tinh chỉnh: giảm tối đa tỉ lệ đi sai, với điều kiện số khung "đứng yên vì không chắc" không quá 20%.

| Phương án | Ưu | Nhược |
|---|---|---|
| **Top-1 ≥ ngưỡng** | Dễ hiểu, dễ test, khớp cách spike chấm | Âm lưng chừng giữa hai âm → đứng yên |
| Chênh lệch top-1 − top-2 | Tách tốt hơn khi hai âm gần nhau | Thêm một định nghĩa chưa có số đo |
| Trộn hướng theo xác suất (Glide, concept C3) | Đi chéo được | Đi nhanh cả ở khung mà top-1 đã chặn, trái nguyên tắc "thà đứng yên" (critique a11y C-1) |

**Hệ quả nếu duyệt:** giữ R4.3; Glide chỉ còn là P1 sau khi thử bằng mic thật.

> **Ý kiến chủ dự án:** _…_

---

## D-04 — Tốc độ tăng tuyến tính theo độ to, có trần

| | |
|---|---|
| Trạng thái | ✏️ Đổi 30/11 theo nghiên cứu Phase I: **mặc định tốc độ cố định**; tốc độ theo độ to chỉ là dự phòng nếu H3 trượt. Xem `docs/interaction-research/BAO-CAO.md` §2, §5 |
| Spec kỹ thuật | R4.5, Glossary `Speed_Range`, `Max_Speed`; Property 19; design.md · Threshold tuning |
| Thẻ liên quan | [R04](02-yeu-cau/R04-gate-im-lang-va-do-tin-cay.md) |

**Vấn đề.** Paper gốc dùng độ to để điều khiển tốc độ, và paper 2009 ghi nhận người dùng mỏi thanh quản 📄. Khoảng độ to càng rộng, người dùng càng phải nói to để đi nhanh.

**Đề xuất.** Tốc độ = 0 tại mức THẢ, tăng thẳng lên tốc độ tối đa (🔧 480 px/s) tại THẢ + 6 dB (🔧). Khoảng 6 dB được chọn thấp để đỡ mệt giọng; bản ghi tinh chỉnh quyết định giá trị cuối trong {6, 12, 18, 24} dB.

| Phương án | Ưu | Nhược |
|---|---|---|
| **Tuyến tính có trần, khởi điểm 6 dB** | Đơn điệu, dễ test, ít phải nói to | Có thể "bão hoà" sớm, khó đi chậm chính xác (ghế B) |
| Khởi điểm 12–24 dB | Kiểm soát tốc độ mịn hơn | Phải nói to hơn nhiều |
| Hai cấp tốc độ (concept C2) | Dễ đoán | Nhảy 3,2 lần tại một mức, dễ vượt mục tiêu (critique a11y B2) |
| Tốc độ cố định | Không cần nói to | Mất kênh điều khiển tốc độ; có thể làm tuỳ chọn P1 |

> **Ý kiến chủ dự án:** _…_

---

## D-05 — Concept sản phẩm: C1 VoiceDraw & Fitts Lab

| | |
|---|---|
| Trạng thái | ⏸ (gate G1 trên Orca) |
| Nguồn | `docs/clarification/product/concepts.md`, `critique/judge.md`, `critique/a11y.md`; prototype `http://127.0.0.1:8770/prototypes/index.html` |
| Chi tiết | [01-san-pham.md](01-san-pham.md) |

**Vấn đề.** Ba concept được đề xuất; cần chọn một để chốt spec.

| Concept | Làm gì | Critique giám khảo | Critique a11y |
|---|---|---|---|
| **C1 VoiceDraw & Fitts Lab** | Hiệu chỉnh → vẽ bằng giọng → đo bits/s | Làm, có sửa; mạnh nhất với giám khảo (có số đo Fitts, có ảnh PNG) | Làm, có sửa |
| C2 VocalDeck Workbench | Kéo, ghim tài liệu bằng giọng | Bỏ: vấn đề người dùng yếu; PDF cần thư viện ~500 KB | Bỏ |
| C3 VocalHaunt | Lướt 360° + trò chơi theremin | Chỉ giữ nút Glide; trò chơi đang giả lập bằng phím | Bỏ trò chơi; Glide sau khi thử mic thật |

**Đề xuất.** Làm C1. Glide (từ C3) là P1, chỉ làm sau khi thử bằng mic thật và phải dùng gate top-1 (D-03). Bỏ C2 và trò chơi của C3.

**Rủi ro đã biết:** giám khảo dự đoán Potential Impact chỉ ~5/10, vì vẽ và đo Fitts chưa phải việc hằng ngày, và chưa có lời kể của người dùng thật.

> **Ý kiến chủ dự án:** _…_

---

## D-06 — Bố cục vừa màn hình 1366×768, không cuộn

| | |
|---|---|
| Trạng thái | ⏸ |
| Spec kỹ thuật | Sửa R7 (thêm kích thước tối thiểu hỗ trợ), design.md · Design parameters (`Stage` hiện ghi tối thiểu 960 × 540) |
| Nguồn | critique a11y A2 |

**Vấn đề.** Con trỏ giọng nói không cuộn được trang. Cột nút của prototype có 8 nút × 72 px + khoảng cách = 688 px; trang cao ~900 px. Trên laptop 1366×768 (vùng hiển thị ~650 px), Undo, Export, Recalibrate và Stop Mic rơi xuống dưới mép màn hình, và người dùng không với tới được.

**Đề xuất.** Mọi màn hình vừa khít chiều cao cửa sổ (`100dvh`), không có thanh cuộn. Tối đa 5 nút dwell hiện cùng lúc; các nút còn lại nằm sau một nút "More". Kiểm tra ở 1366×768.

| Phương án | Ưu | Nhược |
|---|---|---|
| **≤ 5 nút + "More"** | Vừa màn hình; nút ít thì khó bấm nhầm | Thêm một bước dwell cho nút ít dùng |
| Thu nhỏ nút xuống dưới 70 px | Nhét đủ 8 nút | Vi phạm Min_Target_Px; khó trỏ trúng bằng giọng |
| Hai cột nút | Đủ chỗ | Lấy bớt diện tích canvas vẽ |

> **Ý kiến chủ dự án:** _…_ (Màn hình demo của bạn là bao nhiêu?)

---

## D-07 — Nút Stop Mic đặt riêng một góc, dwell 1,5 giây

| | |
|---|---|
| Trạng thái | ⏸ |
| Spec kỹ thuật | Sửa R8.7, R12.9; design.md · Design parameters (thêm `Stop_Dwell_Time`) |
| Nguồn | critique a11y A1 |

**Vấn đề.** Bấm nhầm Stop Mic là lỗi đắt nhất: phiên kết thúc, và để bật mic lại trình duyệt bắt buộc một cú bấm tay.

**Đề xuất.** Stop Mic nằm riêng ở một góc, không cạnh nút "Next screen", và cần dwell 1,5 giây thay vì 0,6 giây.

| Phương án | Ưu | Nhược |
|---|---|---|
| **Góc riêng + dwell 1,5 s** | Khó bấm nhầm; vẫn dừng được bằng giọng | Dừng khẩn cấp chậm hơn 0,9 giây |
| Giữ như mọi nút khác | Nhất quán | Rủi ro bấm nhầm (đã thấy trong prototype) |
| Chỉ dừng bằng chuột/bàn phím | Không bao giờ bấm nhầm | Người dùng không tự dừng được mic: trái R12 |

> **Ý kiến chủ dự án:** _…_

---

## D-08 — Bút nhấc sau 500 ms im lặng; Undo xoá cả nét

| | |
|---|---|
| Trạng thái | ✏️ Thay bằng D-18 (30/11): nét kết thúc khi im lặng ≥ 500 ms rồi tự về Move; không còn nút bật/tắt Draw/Move |
| Spec kỹ thuật | Sửa R9.1, R9.2, R9.5, R9.6; Property 28, 30, 31 |
| Nguồn | critique a11y A3; critique judge (nét kéo ngang canvas khi đi tới cột nút) |

**Vấn đề.** Spec hiện tại nhấc bút ngay khi gate đóng. Một hơi thở cũng làm gate đóng, nên một nét bị cắt thành hàng chục mảnh, và mỗi lần Undo chỉ xoá một mảnh.

**Đề xuất.** Bút chỉ nhấc khi im lặng liên tục ≥ 500 ms (🔧). Một lần Undo xoá trọn nét từ lúc hạ bút tới lúc nhấc bút.

| Phương án | Ưu | Nhược |
|---|---|---|
| Nhấc ngay khi gate đóng (spec hiện tại) | Đơn giản; khớp yêu cầu latency nhấc bút R9.2 | Nét đứt theo nhịp thở; Undo vô dụng |
| **Nhấc sau 500 ms im lặng** | Nét liền khi thở ngắn | Khi dừng hẳn, bút còn hạ thêm 0,5 s (con trỏ đứng yên nên không vẽ thêm) |
| Chỉ nhấc bút bằng nút Draw/Move | Kiểm soát hoàn toàn | Mỗi lần di chuyển phải dwell một lần |

**Hệ quả nếu duyệt:** tiêu chí latency nhấc bút ở R9.2 đổi nghĩa (đo từ lúc hết 500 ms).

> **Ý kiến chủ dự án:** _…_

---

## D-09 — Màn Fitts báo hai con số và không có số tự đặt

| | |
|---|---|
| Trạng thái | ⏸ |
| Spec kỹ thuật | Sửa R10.4, R10.8, R10.9 |
| Nguồn | critique judge (block C1) |

**Vấn đề.** Wireframe của concept C1 có ghi "Err: 8%", một con số không ai đo. Ngoài ra thời gian di chuyển đang bao gồm 600 ms dwell (thêm thời gian im lặng nếu D-01 được duyệt), nên bits/s thấp hơn cách đo trong paper 2009.

**Đề xuất.**
- Màn Fitts chỉ hiện số đo từ lượt chạy thật, ghi rõ "đo" hay "proxy".
- Báo hai giá trị: bits/s có tính và không tính thời gian dwell/dừng.
- Giữ ghi chú nhóm đối chứng của Harada 2009 (n = 9, 10 buổi) và câu "không phải kết quả lâm sàng".

| Phương án | Ưu | Nhược |
|---|---|---|
| **Hai số + nhãn nguồn** | Trung thực; so sánh với paper rõ hơn | Màn hình nhiều chữ hơn |
| Chỉ một số (có dwell) | Đơn giản | Thấp hơn paper một cách không công bằng |
| Chỉ một số (trừ dwell) | Đẹp hơn | Che mất chi phí thật của cách bấm |

> **Ý kiến chủ dự án:** _…_

---

## D-10 — Design system "Lantern" và các sửa lỗi tương phản

| | |
|---|---|
| Trạng thái | ⏸ (gate G1) |
| Nguồn | `docs/clarification/product/design-system/DESIGN-SYSTEM.md`, `tokens.css`; critique a11y §2, critique judge §2 |
| Chi tiết | [05-ui-ux.md](05-ui-ux.md) |

**Đề xuất.** Dùng "Lantern": nền tối, màu nhấn cam bí ngô, các quy tắc thiết kế bao hàm (inclusive): trạng thái luôn bằng chữ, nút ≥ 72 px, cách nhau 16 px, không font hay CDN bên ngoài. ✅ Màu chữ và trạng thái đo được 7,5:1 trở lên trên nền.

**Phải sửa trước khi dùng (critique chỉ ra):**

| Lỗi | Bằng chứng | Sửa |
|---|---|---|
| Vòng dwell không đủ 3:1 | cam `#FF8A3D` trên rãnh `#6E6884` ≈ 2,25:1 | Rãnh sáng hơn hoặc thêm dấu hiệu thứ hai |
| Vòng dwell biến mất khi nút đang bật | ≈ 1,04:1 ở trạng thái `aria-pressed` | Màu riêng cho trạng thái bật |
| Chữ trạng thái 14 px | dưới mức tối thiểu 16 px | Tăng lên 16 px; nhãn cạnh con trỏ lật khi gần mép |
| Live region đọc mỗi khung | `onPrompt` gọi mỗi khung lúc nghỉ | Chỉ thông báo khi đổi pha |
| Theme Halloween chưa xuất hiện | không trang nào dùng lớp `vj-decor` | Thêm lớp trang trí (không ảnh hưởng tương phản) |
| Không có trạng thái "đã lưu" / "hoàn thành" | Export chỉ gọi `announce` | Hiện xác nhận trên màn hình |

**P1:** chế độ Rest, chỉnh thời gian dwell và tốc độ tối đa.

> **Ý kiến chủ dự án:** _…_

---

## D-11 — Stack: TypeScript thuần, DOM native, 0 dependency khi chạy

| | |
|---|---|
| Trạng thái | ⏸ (gate G2) |
| Nguồn | `docs/clarification/architecture/STACK.md` (Codex), ADR-001, 003, 006; review `architecture/review.json` |
| Chi tiết | [03-kien-truc.md](03-kien-truc.md) |

**Đề xuất.** Ứng dụng tĩnh build bằng Vite, TypeScript strict. Không dùng framework UI. Ba màn hình viết bằng HTML ngữ nghĩa, CSS thường và các module DOM nhỏ. Canvas 2D để vẽ. npm workspaces, Node 26. Deploy tĩnh lên Vercel; S3 + CloudFront để sau.

**Dependency:** 0 gói chạy trên trình duyệt; 6 gói cho phát triển: `typescript`, `vite`, `vitest`, `fast-check`, `@playwright/test`, `@types/node`.

| Lựa chọn framework | Kết luận của Codex |
|---|---|
| **Không framework** | Chọn: 3 màn hình không đủ lớn để bù cho mô hình lập trình thứ hai |
| Web Components / Lit | Xem lại nếu cần nhúng widget vào trang khác |
| Preact / React / Svelte / Solid | Thêm runtime hoặc compiler; khả năng tiếp cận vẫn phụ thuộc HTML đầu ra |

**Rủi ro:** viết DOM tay dễ lặp code khi UI lớn lên; Vercel có thể chưa hỗ trợ Node 26 (phải kiểm ngày 1, review kiến trúc).

> **Ý kiến chủ dự án:** _…_

---

## D-12 — Xử lý âm thanh: AudioWorklet chỉ thu âm, DSP là bản port `vj-core.js`

| | |
|---|---|
| Trạng thái | ⏸ (gate G2) |
| Nguồn | ADR-002; spike `vj-core.js`, `spikes/vj/REPORT.md` |

**Đề xuất.** AudioWorklet chạy trên luồng âm thanh, chỉ chép mẫu và gửi sang luồng chính. Toàn bộ DSP (khung, MFCC, Gaussian, gate) là bản port `vj-core.js` sang TypeScript trong gói `@vj/dsp`, dùng chung cho trình duyệt và Node.

| Phương án | Ưu | Nhược |
|---|---|---|
| **Port spike, chạy ở luồng chính** | ✅ đã đo: sai số MFCC 4,2e-6, xử lý ~2 ms/khung, đủ dư | Luồng chính bận (UI nặng) có thể làm trễ |
| DSP chạy trong AudioWorklet | Ít trễ hàng đợi hơn | Khó test trên Node; phải giữ hai bản code |
| Web Worker riêng | Tách khỏi UI | Thêm một tầng gửi tin nhắn |
| WASM | Có thể nhanh hơn | Ranh giới build mới; chưa có số đo cho thấy cần |
| Thư viện Meyda | Có sẵn MFCC | Mặc định khác spike → mất bằng chứng parity |

**Khi nào đổi:** chỉ khi đo p95 > 100 ms trên máy demo, đã loại trừ phần UI.

> **Ý kiến chủ dự án:** _…_

---

## D-13 — Độ chính xác đo bằng Node; trình duyệt chỉ đo latency, im lặng, riêng tư

| | |
|---|---|
| Trạng thái | ⏸ (5 ghế tranh luận đồng thuận; chủ dự án chưa duyệt) |
| Spec kỹ thuật | R5.11; SYNTHESIS S1; ADR-005 |

**Vấn đề.** Khi dùng mic giả trên Chromium, file WAV bắt đầu ở một vị trí không biết trước, nên không gán được nhãn cho từng khung. ✅ Spike từng có một lượt chạy bị lệch vì máy bận (độ chính xác người w10 xuống 70,4%).

**Đề xuất.** Chạy lại bản ghi qua đúng code DSP trên Node để đo độ chính xác: kết quả xác định và lặp lại được. Trình duyệt chỉ kiểm độ trễ, im lặng, giao diện và quyền riêng tư.

| Phương án | Ưu | Nhược |
|---|---|---|
| **Node replay** | Xác định, nhanh, không phụ thuộc tải máy | Không kiểm đường thu âm thật của trình duyệt |
| Đo trong trình duyệt | Gần thực tế hơn | Không căn được nhãn; kết quả dao động |

> **Ý kiến chủ dự án:** _…_

---

## D-14 — Thêm thời điểm nhận khung vào `RawFrame`

| | |
|---|---|
| Trạng thái | ⏸ |
| Nguồn | review kiến trúc (Kiro sonnet), finding **block** duy nhất |

**Vấn đề.** Contract `RawFrame` trong design không có thời điểm luồng chính nhận khung. Nếu làm đúng theo design, phần "thời gian xử lý" trong độ trễ bị tính thiếu, và con số độ trễ chính bị báo thấp hơn thực tế.

**Đề xuất.** Thêm trường `receivedAtMs` vào `RawFrame` (không tính vào phép so sánh bằng nhau của Property 2), hoặc truyền thời điểm nhận qua callback của `FrameSource`. Đồng thời: `queueMs < 0` bị kẹp về 0 và được đếm trong báo cáo.

> **Ý kiến chủ dự án:** _…_

---

## D-15 — Theo dõi agent: dùng sẵn Orca, thêm báo cáo sinh tự động

| | |
|---|---|
| Trạng thái | ⏸ (gate G3) |
| Nguồn | `docs/clarification/observability/PROPOSAL.md`, `INVENTORY.md`, `plugin-spike.md` |

**Đề xuất.** Làm ngay (~1,5 giờ):
- Mỗi phase/sprint là một Orca Run; mỗi worker chạy trên một Orca task; mỗi lần duyệt là một Orca gate.
- `scripts/run-kiro.sh` đưa các lần chạy Kiro vào Orca task.
- `scripts/build-room.py` sinh lại `docs/BUILD-ROOM.md` từ dữ liệu Orca và log, mỗi số gắn nhãn Quan sát / Agent tự báo / Chưa rõ.

Plugin panel trong Orca để sau ngày nộp.

| Phương án | Chi phí | Ghi chú |
|---|---|---|
| **A. Orca có sẵn + báo cáo sinh tự động** | ~1,5 h | Ảnh chụp, không cập nhật liên tục |
| B. A + panel chỉ đọc trong Orca | +0,5 ngày | ✅ spike: chạy được qua CLI polling; ❓ chưa chạy trong app thật |
| C. A + panel điều khiển đầy đủ | +1,5–2 ngày | Quá đắt trước deadline |
| D. Dashboard riêng | ~1–1,5 ngày | Trùng với Orca |

> **Ý kiến chủ dự án:** _…_

---

## D-16 — Khi trễ tiến độ, cắt Fitts trước

| | |
|---|---|
| Trạng thái | 🔒 Duyệt 30/11: Fitts xuống P1; thứ tự cắt Fitts → thêm độ dày → đường tròn |
| Spec kỹ thuật | requirements.md · Introduction ("Scope order if the schedule slips") |

**Đề xuất.** Thứ tự giữ lại khi thiếu giờ: (1) xác nhận trên giọng bạn (R5), (2) vẽ trong Voice Studio (R9), (3) Fitts (R10) là phần cắt đầu tiên.

**Đánh đổi:** cắt Fitts là mất con số duy nhất để so với paper. Ghế C, D, E muốn giữ Fitts ở P0; ghế B chấp nhận cắt nếu Fitts đe doạ hai phần kia.

| Phương án | Ưu | Nhược |
|---|---|---|
| **Cắt Fitts trước** | Giữ phần dùng được (vẽ) và bằng chứng giọng thật | Video mất "con số chứng minh" |
| Cắt bớt Voice Studio (bỏ Freeze/Clear) | Giữ được Fitts | Trải nghiệm rảnh tay kém hơn |
| Cắt theme Halloween | Đỡ công nhất | Rủi ro trượt vòng 1 (chủ đề) |

> **Ý kiến chủ dự án:** _…_

---

## D-17 — Sửa 3 lỗi block còn lại của review spec

| | |
|---|---|
| Trạng thái | ⏸ |
| Nguồn | `docs/spec-debate/review1.json` (Kiro `vj-spec-review`, haiku) |

| # | Lỗi | Đề xuất sửa |
|---|---|---|
| 1 | Công thức bits/s ở R10.4 và ở `fitts.ts` trong design khác nhau | Chọn một định nghĩa (R10.4, chuẩn ISO 9241-9), sửa design theo; thêm một test oracle độc lập |
| 2 | Task 1 (khung dự án + stub) không có test đi kèm, nên theo luật gate không bao giờ READY | Thêm task test cho task 1: kiểm tra stub đúng chữ ký, workspace build được, `tsc` sạch |
| 3 | Đo độ trễ ở task 13 cần bản ghi giọng của bạn, nhưng bản ghi chưa có | Task 13 dùng proxy làm hồi quy và đánh dấu PENDING phần cần bản ghi của bạn; không chặn READY |

> **Ý kiến chủ dự án:** _…_
