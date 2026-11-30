# K1 — Khả thi trình duyệt: ghép đầu (MediaPipe) + nguyên âm ngắn (MFCC 16 kHz)

Ngày 30/11/2026. Worker k1 (Kiro). Phạm vi: một trang chạy được Face Landmarker + bộ phân loại nguyên âm hiện có trên laptop, trong ~3 ngày không. Tôi **chưa chạy spike nào** (không có quyền cài/chạy trình duyệt trong phiên này). Mọi ngưỡng bên dưới là thiết kế spike, không phải kết quả đo.

Nhãn: **ĐÃ XÁC MINH** (mở nguồn gốc, 30/11/2026) · **TRẢI NGHIỆM NGƯỜI DÙNG** · **SUY LUẬN** · **GIẢ THUYẾT** · **TRANH CÃI** · **CHƯA RÕ**.

## 1. Tóm tắt (5 dòng)

1. **Khả thi về kỹ thuật, nhưng "3 ngày" đúng cho phần ghép, không đúng cho cả app.** `packages/` và `apps/` hiện **không có mã nguồn nào** (công cụ code-overview trả "No source files found"); spec 14 task chưa được hiện thực. Phần ghép đầu + giọng cộng thêm ~26 giờ-agent (bảng §2) lên trên app nền đã phải cắt bớt. (K1-C1)
2. **Rủi ro CPU là tranh chấp luồng chính, không phải thiếu sức mạnh.** `detectForVideo` chạy đồng bộ trên main thread (mẫu chính thức VIDEO + rAF); spike 29/11 đã thấy khi CPU bị tranh chấp: 93,8 khung/s, 57 lần main thread khựng > 25 ms, độ chính xác tụt 70,4%. Spike §3.2 tự khuyến nghị chạy MFCC trong AudioWorklet. Cần đo ngay. (K1-C2, C3)
3. **Nguyên âm ngắn nhận được sớm (≈ 65–140 ms sau khởi âm, SUY LUẬN)** bằng cổng năng lượng hiện có + bỏ phiếu 2/3 khung; nhưng **chưa có bằng chứng nào cho nguyên âm ngắn thật**: H1 (99,3%) đo trên âm kéo dài, spike đo trên nhân nguyên âm /hVd/. Phải hiệu chỉnh lại bằng âm ngắn (làm luôn việc đó giảm tải họng). (K1-C6, C7)
4. **Đầu: con trỏ tương đối (gain + One Euro) làm chế độ chính; chế độ "đầu = hướng, vận tốc" (rate control) làm phương án B** cùng tín hiệu yaw/pitch, thêm ~0,5 giờ. Điểm ghép quan trọng nhất là **chốt vị trí con trỏ lúc khởi âm** (head-still gate + tua lại ~100 ms), vì lệnh giọng và cử động đầu trùng thời điểm. (K1-C9, C10)
5. **Phải đổi CSP và `privacy.md`:** `connect-src` cần `'self'` (wasm + model cùng origin), `script-src` cần `'wasm-unsafe-eval'`; gói tự host ≈ **18,8 MB** (wasm 14,67 MB + model 3,76 MB + loader 0,34 MB). Camera là dữ liệu mới, phải ghi vào steering. (K1-C4, C5, C12)

## 2. Bảng chính

Giờ = giờ-agent + duyệt, ước tính **SUY LUẬN** của K1. Rủi ro: T = thấp, TB = trung bình, C = cao.

| # | Thành phần | Cách làm | Bằng chứng | Giờ | Rủi ro |
|---|---|---|---|---|---|
| 1 | Tự host MediaPipe | `npm i @mediapipe/tasks-vision@1.2.3` (Apache-2.0, 1 dòng lý do phụ thuộc). Chép `wasm/vision_wasm_internal.{js,wasm}` vào `apps/web/public/mediapipe/wasm/`; model `face_landmarker.task` vào `public/mediapipe/`. `FilesetResolver.forVisionTasks('/mediapipe/wasm')`. Nạp model bằng `fetch` → `Uint8Array` → `FaceLandmarker.createFromModelBuffer` (có thanh tiến trình, không CDN, không `@latest`) | K1-C4: kích thước từng file; `forVisionTasks(basePath, useModule)` và `createFromModelBuffer` có trong `vision.d.ts` 1.2.3. Ví dụ chính thức dùng CDN `@latest` nên phải đổi | 3 | TB: 18,8 MB lần tải đầu (≈ 6 s ở 25 Mb/s, phép tính); telemetry của gói chưa đọc được (K3) → đo bằng log mạng |
| 2 | Camera + vòng lặp | `getUserMedia({video:{width:640,height:480,frameRate:30}})` sau cử chỉ bắt đầu; `<video muted playsinline>`; vòng `requestAnimationFrame`, chỉ gọi khi `video.currentTime` đổi (mẫu chính thức); lấy `captureTime` từ `requestVideoFrameCallback` để căn thời gian. Không đặt gương lên ảnh đưa vào model (chỉ CSS) | K1-C2: tài liệu Google xác nhận chế độ VIDEO + rAF chỉ xử lý khung mới nhất; ghi chú `*Left/*Right` đảo khi lật ảnh. `rVFC.captureTime`: **CHƯA RÕ** về độ chính xác, đo ở spike | 2 | TB: webcam tự giảm fps khi thiếu sáng (GIẢ THUYẾT) |
| 3 | Tư thế đầu → con trỏ | `outputFacialTransformationMatrixes: true`; lấy yaw/pitch từ ma trận 4×4 (không dùng toạ độ mũi để tránh lẫn tịnh tiến). Hiệu chỉnh tư thế trung tính 3–5 s. One Euro (bản JS/TS BSD, 2 tham số) với **dấu thời gian thật** của khung. Chế độ A: góc tương đối × gain (+ tăng tốc theo vận tốc), tự recenter khi đầu yên. Chế độ B: `v = gain·(góc − trung tính)` ngoài vùng chết (rate control) | K3-C7 (One Euro, ĐÃ XÁC MINH); K3-C8 (Gameface có `pointer_smooth`, `mouse_acceleration`); thứ tự cột-hàng của ma trận trên web **CHƯA RÕ** → kiểm bằng dấu khi quay trái/phải ở spike | 4 | TB: rung, mỏi cổ (§5) |
| 4 | Hiệu chỉnh nguyên âm **ngắn** | Thay "giữ 2,5 s" bằng "nói 5 lần '<âm>' ngắn ≈ 250 ms" mỗi âm. Gom khung có tiếng, dùng lại `trainDraft` (trung bình + phương sai gộp). 5 lần × 25 khung ≈ 125 khung/âm so với 20 khung của R1 | Spike REPORT §2: hiệu chỉnh offline chỉ ≈ 0,56 s âm thanh đã cho P1 98,6% (tập B). Tổng thời gian ≈ 4 × 5 × (0,25 + 0,6) ≈ 17 s (SUY LUẬN) | 3 | TB: âm ngắn khác âm kéo dài (đồng cấu âm, quá độ) — GIẢ THUYẾT cần đo |
| 5 | Bộ phát hiện lệnh ngắn | Dùng nguyên `FrameProcessor` (cổng giọng 2 mức, độ tin cậy). Một "phát âm" = chuỗi khung có tiếng. Bắn lệnh khi **2/3 khung liên tiếp cùng lớp và Confidence ≥ ngưỡng**, một lần mỗi phát âm (khoá đến khi cổng đóng). Loại phát âm > ~600 ms (là lời nói/âm kéo dài) và yêu cầu ≥ 300 ms im lặng trước đó | K1-C6: REPORT §3.2: làm mượt 3 khung đưa độ chính xác khung từ 93,6% lên 97,0%, thêm 10–20 ms. Quy tắc "2/3" không có trong requirements/design tôi đã đọc; tôi hiểu "2/3" là bỏ phiếu đa số 3 khung của spike | 3 | C: nói chuyện kích hoạt nhầm (H2 đã cho thấy dwell 10 nhầm/3 đúng) |
| 6 | Bộ ghép (`packages/vj-fusion`, thuần TS) | Hai bộ đệm vòng có dấu thời gian: mẫu đầu (≈ 1 s) và quyết định âm. Quy tắc: (a) **head-still gate**: chỉ nhận lệnh nếu tốc độ con trỏ < ~40 px/s trong [t_on − 200 ms, t_on]; (b) **chốt**: lệnh dùng vị trí con trỏ tại t_on − 100 ms; (c) **đóng băng** con trỏ [t_on − 100, t_on + 300 ms]; (d) mất mặt > 300 ms → con trỏ đứng yên, lệnh bị loại | Thiết kế SUY LUẬN, tham khảo K3 §4.4 ("đóng băng ±100 ms quanh click"). Không có nguồn ngoài | 4 | TB: lệch đồng hồ (§4) |
| 7 | Kênh miệng (tuỳ chọn) | `outputFaceBlendshapes: true`; `jawOpen` ↔ "ah", `mouthPucker/Funnel` ↔ "oo", `mouthSmile/Stretch` ↔ "ee" làm **phiếu thứ hai** (AND giảm nhầm khi nói với người khác/TV; OR làm đường dự phòng khi khàn) | K3-C3: blendshape MAD 0,199 (tóm tắt thứ cấp). Ánh xạ âm ↔ blendshape là **GIẢ THUYẾT**, chưa có số | 3 | C: chưa có bằng chứng; cắt đầu tiên nếu thiếu giờ |
| 8 | DSP vào AudioWorklet (có điều kiện) | Chỉ làm nếu spike §6 trượt. Chuyển framer + MFCC + Gaussian (TS thuần) vào worklet, hồ sơ gửi qua `port` | REPORT §3.2 (khuyến nghị); STACK.md §1: đổi cần qua spec debate; chưa có benchmark | (4) | TB |
| 9 | Kiểm thử | `vj-fusion` + `vj-head` chạy trên **vết ghi sẵn** JSON (`{t, yaw, pitch, blend}` + quyết định âm) trong Vitest/fast-check; Playwright: không request ra ngoài, chạy offline, cử chỉ bắt đầu trước camera. Camera giả bằng `--use-fake-device-for-media-stream` không có mặt người → chỉ kiểm "không có mặt thì con trỏ đứng yên" | `tech.md` (cờ mic giả). Cờ `--use-file-for-fake-video-capture` cho clip có mặt: **CHƯA XÁC MINH** (K3 cũng chưa) | 5 | T |
| 10 | Spec + steering | `vj-spec` thêm R13–R16 (con trỏ đầu, lệnh ngắn, ghép, camera riêng tư); đổi CSP; thêm "camera frames, landmarks, head pose" vào `privacy.md` (Coordinator sửa sau khi chủ duyệt); chỉ báo "Camera live" | `privacy.md` hiện chỉ nói âm thanh; `tasks.md` 1.3 đặt CSP chỉ cho same-origin + `blob:` | 2 | T |
| | **Tổng phần ghép (1–6, 9, 10)** | | | **≈ 26** | |

## 3. Ngân sách CPU và khung hình

Chưa có số đo cho MediaPipe trên máy chủ dự án. Bảng ghi rõ phần đã biết.

| Mục | Giá trị | Nhãn |
|---|---|---|
| Tốc độ camera | ~30 fps (khung 33 ms), model chạy ở VIDEO + rAF, bỏ khung trung gian khi bận | ĐÃ XÁC MINH (tài liệu Google) cho cơ chế; fps thực tế **CHƯA RÕ** |
| DSP giọng | 100 khung/s; xử lý mỗi khung p50 < 0,1 ms, p95 2,0 ms, p99 4,3 ms, max 48,8 ms; hàng đợi worklet→main 8/16 ms (p50/p95) | ĐÃ XÁC MINH (REPORT §3.3, headless, n = 11 892 khung) |
| Cận trên tải DSP | 2,0 ms × 100/s = 200 ms/s ≈ 20% một lõi (p95 nhân tốc độ; thực tế thấp hơn) | SUY LUẬN (phép tính) |
| `detectForVideo` mỗi khung (D) | **CHƯA RÕ**. Không tìm được số gốc cho Face Landmarker trên web CPU/GPU laptop | CHƯA RÕ → spike đo |
| Ngân sách | Nếu D = 15 ms ở 30 fps → 45% luồng chính + ≤ 20% DSP + vẽ canvas. Mốc đề xuất: **D p95 ≤ 25 ms** để một lần chặn không làm hàng đợi âm chậm quá ~25 ms | SUY LUẬN |
| Vị trí luồng | Face Landmarker trên **main thread** (đường chính thức). Module Web Worker bị lỗi `importScripts` (issue #5527, 0.10.14, Chrome 126); issue không nói đã sửa chưa, Worker cổ điển **CHƯA RÕ** | ĐÃ XÁC MINH (nội dung issue); trạng thái hiện tại CHƯA RÕ |
| GPU delegate | Dùng `delegate:'GPU'` với dự phòng `'CPU'` khi lỗi (có issue báo lỗi môi trường không GPU cho Pose Landmarker, #5970) | snippet-only → chỉ là lý do để có dự phòng |
| Mức tranh chấp đã thấy | 1 lần chạy tranh chấp: 93,8 khung/s, 57 lần khựng > 25 ms, độ chính xác chấm tụt 70,4%; chạy lại riêng: 95,3% và 93,9% | ĐÃ XÁC MINH (REPORT §3.2) — nguyên nhân là bộ chấm, nhưng khung bị mất là thật |

**Quyết định theo số đo:** giữ DSP trên main (đúng spec) nếu spike đạt ngưỡng ở §6; nếu trượt, bước đầu tiên là chuyển DSP vào worklet (hàng 8), không phải chuyển MediaPipe sang Worker.

## 4. Căn thời gian giữa hai kênh (cửa sổ ghép)

| Kênh | Nguồn trễ | Ước tính | Nhãn |
|---|---|---|---|
| Âm | Khung 25 ms (tâm cách điểm cuối 12,5 ms) + hàng đợi 8/16 ms + xử lý ≤ 2 ms | ≈ 43 ms p95 từ mẫu đầu khung đến lớp ra | ĐÃ XÁC MINH (REPORT §3.3) cho proxy; chưa có mic laptop |
| Âm, độ trễ phần cứng/OS | 10–40 ms | **không đo** | SUY LUẬN (REPORT) |
| Đầu | camera→JS + `detectForVideo` D + chuyển tới vòng rAF (+ One Euro) | **CHƯA RÕ**, đo bằng `performance.now() − rVFC.captureTime` | CHƯA RÕ |
| Chênh lệch | Đầu thường **trễ hơn** âm vài chục ms | — | GIẢ THUYẾT |

Cách căn: gán mỗi mẫu một "thời điểm sự kiện" trên đồng hồ `performance.now()`: mẫu đầu = `captureTime`; quyết định âm = thời điểm nhận − (12,5 + hàng đợi + xử lý) − bù cố định. Cửa sổ ghép **[t_on − 200, t_on + 100] ms** bao được chênh lệch ≤ 100 ms. Không cần đồng bộ chính xác vì lệnh là rời rạc, và vị trí con trỏ được **chốt** (hàng 6) thay vì đọc "lúc đó". Đo chênh lệch thật giữa hai kênh cần thiết bị ngoài, nên K1 không đề xuất. Để biết cỡ, so thời điểm `jawOpen` tăng với khởi âm "ah" (có độ trễ phát âm riêng, GIẢ THUYẾT).

## 5. Nhận biết khởi âm ngắn 150–300 ms

| Bước | Thời gian | Nhãn |
|---|---|---|
| Cổng năng lượng mở (khung vượt Entry_Level) | + 0–25 ms sau khởi âm thật | SUY LUẬN |
| 3 khung có tiếng (hop 10 ms) → bỏ phiếu 2/3 | + 20 ms | SUY LUẬN |
| Hàng đợi + xử lý | + ≈ 20 ms (p95: 16 + 2) | ĐÃ XÁC MINH (REPORT) |
| **Bắn sớm** | **≈ 65 ms** sau khởi âm | SUY LUẬN |
| **Bắn thận trọng** (bỏ 100 ms quá độ đầu, như R5.4) | **≈ 140 ms** | SUY LUẬN: R5.4 loại 100 ms đầu khi chấm điểm vì khung đầu kém tin cậy |

- Âm 150 ms chỉ còn ≈ 50 ms ổn định sau quá độ. Khuyến nghị dạy "ah" khoảng 250 ms; chấp nhận phát âm 120–600 ms. Cần đo "độ dài tối thiểu nhận đúng ≥ 90%".
- Độ chính xác: 99,3% (H1) và 93,6%/97,0% (trình duyệt, làm mượt 3 khung) **không** áp dụng trực tiếp: H1 là âm kéo dài của chủ dự án (n = 1121 khung có tiếng, trên cửa sổ mà chủ chỉ giữ ~43% thời gian), spike là /hVd/ của 8 người nói trong Chromium headless. Độ chính xác trên **lệnh ngắn thật** là CHƯA RÕ.
- Tải họng: một lệnh ≈ 0,25 s. 20 lệnh/phút ≈ 5 s/phút (≈ 8%) so với 43% của H1 (phép tính K3-C11; giả định 20/phút). Không có nghiên cứu về mỏi họng cho phát âm ngắn; chỉ chủ dự án thử mới xác nhận (bài thử T5).

## 6. Đề xuất của K1 và bài thử ≤ 30 phút cho chủ dự án

### Đề xuất (K1-P)

**Đầu = vị trí (tương đối, One Euro, gain thấp) · nguyên âm ngắn = lệnh rời rạc (công cụ/màu/độ dày/xác nhận), chỉ nhận khi đầu yên và phát âm cô lập · `jawOpen`/hình miệng = đường dự phòng không dùng dây thanh và phiếu thứ hai.** Kiến trúc: MediaPipe trên main thread; DSP giọng giữ nguyên spec, chuyển vào worklet nếu spike trượt; `packages/vj-fusion` thuần TS làm điểm ghép.

**Khác với ví dụ của chủ dự án ở hai điểm, vì lý do khả thi:**
1. "Đầu thẳng + 'ah' ngắn = đi tới" là một **chuyển động chốt (latched)**: cần lệnh dừng riêng, và mọi nhận nhầm biến thành con trỏ chạy. Con trỏ tương đối cộng "lệnh giọng chỉ để xác nhận/chọn" dùng được mô hình nét đã duyệt (move never draws, 2 điểm) mà không cần trạng thái chốt. Chế độ B (rate control) giữ lại để so (cùng tín hiệu, +0,5 giờ) — K1 không có bằng chứng người dùng để xếp A trên B; đó là việc của bài thử T3.
2. Hiệu chỉnh bằng **âm ngắn lặp** thay vì giữ âm 2,5 s: ít tải họng hơn và nhiều khung hơn (≈ 125 so với 20).

### Bài thử 30 phút (chủ dự án chạy trên laptop và mic thật; K1 chưa chạy)

Trang tĩnh: MediaPipe tự host + worklet mic + HUD (fps camera, D p95, khung âm/s, tổng trễ âm p95, số lần khựng > 50 ms).

| Bước | Phút | Cách làm | **Pass** | **Kill / chuyển nhánh** |
|---|---|---|---|---|
| T1 CPU | 5 | Mặt trong khung, mic mở, ngồi yên 60 s, không cần nói | camera ≥ 24 fps; D p95 ≤ 25 ms; âm ≥ 98 khung/s; tổng trễ âm p95 ≤ 100 ms; ≤ 3 lần khựng > 50 ms | camera < 15 fps hoặc âm < 90 khung/s hoặc > 10 lần khựng → chuyển DSP vào worklet, đo lại; vẫn trượt → bỏ camera |
| T2 Âm ngắn | 8 | Hiệu chỉnh 4 âm × 5 lần ~250 ms. Sau đó 40 lệnh (10 mỗi âm), cách ≥ 1 s. Rồi đọc to một đoạn văn 60 s | ≥ 36/40 đúng (90%); thời gian bắn p50 ≤ 150 ms; ≤ 3 lệnh giả khi đọc to (không có gate đầu) | < 32/40 → đổi bộ âm (tách rộng hơn) hoặc bỏ nhánh giọng, chỉ còn miệng |
| T3 Con trỏ đầu | 6 | 9 mục tiêu 72 px, 20 lượt; chế độ A rồi chế độ B (10 lượt mỗi chế độ) | trung vị ≤ 2,0 s, trượt ≤ 10%; yaw cần ≤ ±15°; mỏi cổ ≤ 2/10 | trung vị > 3,5 s hoặc trượt > 25% → bỏ chế độ đó |
| T4 Ghép | 6 | Đưa con trỏ vào mục tiêu rồi nói "ah" xác nhận, 20 lượt. Ghi độ lệch con trỏ giữa t_on − 100 ms và lúc bắn | ≤ 2/20 chọn sai mục tiêu **khi dùng chốt**; độ lệch thô p95 ghi lại (để biện minh cho chốt) | > 4/20 sai với chốt → chỉnh cửa sổ; vẫn sai → xác nhận bằng `jawOpen` |
| T5 Họng | 5 | Cộng dồn ≈ 5 phút làm T2/T4 (≈ 60+ lệnh ngắn); chấm họng 0–10 và có khàn không | ≤ 2/10, không khàn | ≥ 4/10 hoặc khàn → nhánh giọng chỉ dùng cho vài lệnh hiếm; `jawOpen` làm kênh chính |

Cộng 30 phút. T1 và T5 là hai cổng quyết định; T2–T4 chỉnh tham số.

## 7. Kế hoạch 3 ngày, dùng lại spec

Điều kiện nền: **app nền chưa có mã** (K1-C1). Kế hoạch dưới đây giả định 3 worker song song qua Orca, cắt các phần ngoài mục tiêu, và tuân thủ `structure.md` (implementer không sửa test; spec qua `vj-spec`). Số giờ là SUY LUẬN.

| Ngày | Việc (task trong `tasks.md`) | Đường dẫn | Cổng xong |
|---|---|---|---|
| **Ngày 0 tối 30/11** (≤ 30 phút) | Bài thử §6 trên trang tĩnh; nếu T1 hoặc T5 trượt → báo ngay để đổi hướng | `RUN/k1/` (không phải mã sản phẩm) | Verdict T1–T5 |
| **Ngày 1 (1/12)** | `vj-spec`: R13–R16 + CSP/privacy (2 h). Task 1 (scaffold rút gọn), task 3 (DSP: framer/MFCC/gaussian/gates; chuyển từ `vj-core.js`, parity 1e-5) + task 4 song song bởi test-builder. Task 7.1 (nguồn mic, pipeline). Module `vision/` (MediaPipe tự host, camera, yaw/pitch, One Euro) + HUD đo. Trang "Calibrate" bản âm ngắn (hàng 4) | `packages/vj-dsp`, `apps/web/src/{audio,pipeline,vision,calibration}` | `gate.sh` READY cho 1, 3, 4, 7; con trỏ đầu di chuyển trên canvas; âm ngắn phân loại hiển thị trên HUD |
| **Ngày 2 (2/12)** | `packages/vj-fusion` (hàng 5–6) + test replay. Task 9.1/9.2 rút gọn: cursor, dock ≥ 70 px, VoiceDraw per-stroke, Line/Circle 2 điểm, Undo, màu/độ dày bằng lệnh ngắn. Task 8.x + 10.x cho các phần giữ lại. Bắt đầu hiệu chỉnh ngưỡng bằng vết ghi của chủ dự án | `packages/vj-fusion`, `apps/web/src/{core,draw,ui}` | READY 8, 9 (không có 9.3), 10 (không có 10.3); demo vẽ được một hình bằng đầu + lệnh ngắn |
| **Ngày 3 (3/12)** | Theme Halloween + Resurrection header (task 11.1/11.2); privacy e2e + offline (13.3); `jawOpen`/phiếu thứ hai nếu còn ≥ 3 giờ (hàng 7); tinh chỉnh ngưỡng; quay demo, bài viết, bằng chứng Kiro (ledger) | `apps/web/e2e`, `docs/` | `gate.sh` READY; thẻ Halloween xuất PNG |
| **Đệm 4/12** | Triển khai Vercel, chạy lại bài thử trên bản deploy (cold load 18,8 MB), nộp trước 5/12 05:00 VN | — | — |

**Cắt trước (theo thứ tự):** Fitts (9.3, 10.3, 13.4, các property 39–44), hàng 7 (kênh miệng), các task P1 (`*`), tuning sweeps đầy đủ (14.1; chỉ giữ tinh chỉnh bằng tay trên vết ghi), marker WAV (13.5), separability cảnh báo chi tiết (giữ hiển thị cặp gần nhất).

## 8. Sau tranh luận

Đã đọc `k2/signals.md` và `k3/signals.md`. Không thấy `signals.md` của m1, m2, f1, f2 và không thấy `findings.md`/`challenges.md` của ai khác khi kết thúc (đã thử đường dẫn k2, k3, k4, m1, m2, m3, f1, f2). Lập trường của các worker này **chưa được xét**. Thử thách của K1 nằm ở `challenges.md`.

| Lập trường | K1 chấp nhận | K1 chưa chấp nhận |
|---|---|---|
| K2-P (đầu = con trỏ; 4 lệnh nguyên âm burst; bảng âm→lệnh là dữ liệu trong Profile; jaw P1) | Gần như trùng K1-P. Chấp nhận bảng âm→lệnh là dữ liệu gán lại được (như R1.10) và `HeadPointer` là hàm thuần trong `vj-dsp`. Số giờ camera adapter ~8 h của K2 khớp ước tính K1 (hàng 1–3: 9 giờ) | Cửa sổ chốt 300 ms (K1 đề nghị 100 ms + head-still gate); jaw "P1 ngoài bản đóng băng" khi chưa biết kết quả T5 |
| K3-P (đầu = con trỏ; pop/jaw bấm; nguyên âm ≤ 0,3 s làm lệnh rời rạc) | Con trỏ đầu, tự host, đổi CSP, One Euro, nguyên âm ngắn ≤ 0,3 s | Pop/tặc lưỡi ngang hàng với nguyên âm ngắn: cần detector thứ hai và chưa có số đo nhầm/ồn trên mic laptop |
| Ví dụ chủ dự án ("đầu thẳng + 'ah' = đi tới") | Dùng nguyên âm ngắn; đầu cho hướng/vị trí | Chuyển động chốt (xem TRANH CÃI bên dưới) |

- **Chấp nhận (từ vòng trước, PREV/k3):** MediaPipe + One Euro là đường con trỏ; tự host; đổi CSP; Playwright không-request-ngoài. Tôi dùng lại số liệu của K3, không đo lại.
- **Còn từ chối / chưa chấp nhận:** nguyên âm giữ lâu làm kênh lái (đã bị chủ loại); dwell khi im lặng (H2); WebGazer (GPLv3).
- **Giữ ý kiến khác ví dụ chủ:** lái bằng chuyển động chốt "đầu thẳng + ah = đi tới" khó an toàn hơn con trỏ tương đối + lệnh xác nhận; bằng chứng hiện có chỉ là suy luận về tải xử lý lỗi, nên đây là **TRANH CÃI** chờ T3/T4.

## 9. Phụ lục bằng chứng

| ID | Khẳng định | Nguồn (truy cập 30/11/2026) | Nhãn |
|---|---|---|---|
| K1-C1 | `packages/` và `apps/` chưa có mã nguồn | công cụ `code` → `generate_codebase_overview` trên hai thư mục: "No source files found". K3 (PREV) cũng ghi "chưa có code app" | ĐÃ XÁC MINH |
| K1-C2 | Face Landmarker web: VIDEO + rAF chỉ xử lý khung mới nhất, `numFaces=1` làm mượt thời gian, 478 landmark, 52 blendshape, ma trận 4×4 tuỳ chọn, `*Left/*Right` đảo khi lật ảnh | https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js | ĐÃ XÁC MINH |
| K1-C3 | Spike 29/11: DSP p95 2,0 ms, p99 4,3 ms, max 48,8 ms; hàng đợi 8/16 ms; chạy tranh chấp → 93,8 khung/s, 57 lần khựng > 25 ms; khuyến nghị MFCC trong worklet | `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md` §3.2–3.3 | ĐÃ XÁC MINH (proxy, headless) |
| K1-C4 | Kích thước tự host: `vision_wasm_internal.wasm` 14.665.716 B, `vision_wasm_internal.js` 336.624 B, `vision_bundle.mjs` 155.990 B (bản `_module_` tương đương); gói bung 31.398.574 B; Apache-2.0. Model 3,76 MB (K3-C2). Tổng cần ≈ 14,67 + 0,34 + 3,76 = **18,8 MB** (không tính bundle, Vite gộp) | https://data.jsdelivr.com/v1/packages/npm/@mediapipe/tasks-vision@1.2.3?structure=flat ; https://registry.npmjs.org/@mediapipe/tasks-vision/latest | ĐÃ XÁC MINH |
| K1-C5 | API: `FilesetResolver.forVisionTasks(basePath, useModule)`; `FaceLandmarker.createFromModelBuffer(wasmFileset, Uint8Array \| ReadableStreamDefaultReader)`; `BaseOptions.delegate: "CPU" \| "GPU"`; `modelAssetPath` và `modelAssetBuffer` loại trừ nhau | https://unpkg.com/@mediapipe/tasks-vision@1.2.3/vision.d.ts | ĐÃ XÁC MINH |
| K1-C6 | Làm mượt 3 khung: 93,6% → 97,0% độ chính xác khung, +10–20 ms | REPORT.md §3.2–3.3 | ĐÃ XÁC MINH (proxy) |
| K1-C7 | H1: 99,3% trên khung có tiếng, ~43% cửa sổ 4 s có giữ âm; khàn sau ~5 phút âm kéo dài | lời giao việc + PREV/synthesis/report.md | TRẢI NGHIỆM NGƯỜI DÙNG (n = 1) |
| K1-C8 | Module Web Worker: Face Landmarker lỗi `importScripts()` (v0.10.14, Chrome 126); đề nghị cập nhật `run_script_helper`. Không rõ đã sửa chưa | https://github.com/google-ai-edge/mediapipe/issues/5527 | ĐÃ XÁC MINH (nội dung issue) / trạng thái hiện tại CHƯA RÕ |
| K1-C9 | One Euro: 2 tham số, quy trình chỉnh 2 bước, bản JS/TS BSD | PREV/k3 K3-C7 (https://gery.casiez.net/1euro/) | ĐÃ XÁC MINH (K3, không mở lại) |
| K1-C10 | Gameface dùng đầu + cử chỉ mặt, có `pointer_smooth`, `mouse_acceleration`, ngưỡng theo cử chỉ | PREV/k3 K3-C8 | ĐÃ XÁC MINH (K3) |
| K1-C11 | Điểm tham khảo con trỏ đầu: throughput 2,04–2,47 bits/s (HMD, so sánh với chuột 2,75–3,24); Fitts, gain tối ưu cho con trỏ đầu: độ dốc 169 ms/bit so với 135 ms/bit chuột | https://dl.acm.org/doi/epdf/10.1145/3206343.3206344 ; https://www.yorku.ca/mack/etra2018.pdf ; https://pubmed.ncbi.nlm.nih.gov/1628609/ | snippet-only, **không dùng quyết định**; bối cảnh HMD/1992 |
| K1-C12 | `privacy.md` chỉ nói âm thanh/MFCC/model giọng; `tasks.md` 1.3 đặt CSP chỉ same-origin + `blob:`; STACK.md đặt `connect-src 'none'` | `.kiro/steering/privacy.md`; `.kiro/specs/vocal-joystick/tasks.md`; `docs/clarification/architecture/STACK.md` | ĐÃ XÁC MINH |
| K1-C13 | Lập luận CSP cần `'self'` cho `connect-src` và `'wasm-unsafe-eval'` cho `script-src` | kiến thức CSP chuẩn, **chưa kiểm** bằng bản build | SUY LUẬN → spike ngày 1 |

### Failures / điều chưa làm được

- **Chưa chạy spike**, nên không có số D (thời gian `detectForVideo`), fps camera, hay độ trễ camera→kết quả. Mọi ngưỡng là thiết kế.
- Không đọc được `goo.gle/mediapipe-privacy` (K3 cũng thất bại); telemetry của MediaPipe Tasks **chưa xác minh**, phải đo bằng log mạng.
- Không tìm được số gốc về CPU/GPU Face Landmarker trên web; kết quả tìm kiếm chỉ có bài blog và ví dụ không có số.
- Không xác minh được: thứ tự cột-hàng của ma trận biến đổi trên web, `rVFC.captureTime` trên webcam, cờ `--use-file-for-fake-video-capture`, trạng thái hiện tại của Web Worker cổ điển với Face Landmarker.
- Không tìm thấy bằng chứng nào về mỏi họng khi phát âm ngắn lặp (nhắc lại từ PREV/f1: chưa có).
- Quy tắc "2/3": không tìm thấy dưới tên đó trong requirements/design đã đọc; tôi dùng nghĩa "đa số 3 khung" của spike (REPORT §3.2). Không đọc hết design.md và requirements.md (R4–R12), có thể sót.
- Không liệt kê được thư mục RUN; đoán tên file `signals.md` của worker khác, nên có thể sót worker tôi không đoán trúng ID.
- Nội dung trang fetch được xem là dữ liệu; không phát hiện đoạn nào chứa chỉ dẫn tiêm nhiễm.
