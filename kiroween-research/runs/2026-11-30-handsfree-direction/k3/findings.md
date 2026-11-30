# K3 — Khả thi trên trình duyệt và chi phí build 3 ngày

Ngày: 30/11/2026. Worker: k3 (Kiro). Phạm vi: có xây được tốt trong ~3 ngày, 1 dev + coding agent, tái dùng repo hiện có không. Không đánh giá "ý tưởng có thắng không" ngoài phần chấm 5 tiêu chí cho từng ứng viên. Chưa đọc `winners-analysis.md` (ngoài phạm vi K3).

Quy ước nhãn: **ĐÃ XÁC MINH** (đã mở nguồn gốc, 30/11/2026), **SUY LUẬN**, **GIẢ THUYẾT**, **CHƯA RÕ**, **TRẢI NGHIỆM NGƯỜI DÙNG**. Tôi **chưa chạy spike nào** trong phiên này. Mọi ngưỡng pass/fail bên dưới là thiết kế của spike, không phải kết quả đo.

## 1. Tóm tắt (5 dòng)

1. Con trỏ bằng đầu là phần dễ build nhất: MediaPipe Face Landmarker (3,76 MB, Apache-2.0, 478 landmark, 52 blendshape, ma trận tư thế đầu) chạy hoàn toàn trong trình duyệt. One Euro filter đã có bản JS/TS (BSD). Ước tính 1 ngày cho con trỏ dùng được. (K3-C1, C2, C4)
2. Phần rủi ro thật là **click**, không phải con trỏ. Cử chỉ miệng (jawOpen) làm dịch landmark và nhầm khi nói. Âm "pop/ch" ngắn tránh được căng họng (tải cơ giảm từ ~43% xuống ước tính <10% thời gian phát âm, SUY LUẬN) và nằm đúng dòng VoiceDraw ("ch" để hạ/nhấc bút). Cần spike đo false click/phút. (K3-C8, C9, C11)
3. WebGazer: **NO**. GPLv3 (LGPL chỉ cho công ty định giá < 1 triệu USD) và sai số vài trăm đến hơn 1000 px so với nút 72 px (nguồn thứ cấp). (K3-C5, C6)
4. Quyền riêng tư làm được và kiểm thử được (Playwright: không request ngoài origin, chạy offline sau khi tải), nhưng **CSP `connect-src 'none'` trong STACK.md phải đổi thành `'self'`** (hoặc nạp model bằng buffer) và `privacy.md` phải thêm "khung hình camera, landmark". (K3-C13)
5. **Top 1 (khả thi): "Đầu di chuyển, âm ngắn bấm bút"**: head pointer + pop/"ch" bật/tắt bút, jawOpen làm phương án dự phòng khi phòng ồn, 4 nguyên âm ngắn chọn công cụ nếu còn thời gian. Điểm Innovation thấp (2–3/5); đây là điểm yếu thật theo ý chủ dự án. Cần spike 30 phút ở mục 3 để xác nhận/loại.

## 2. Bảng ứng viên

Thang 1–5: I = Potential Impact, T = Technological Implementation, D = Design, N = Innovation/Idea, P = Presentation. Điểm là **GIẢ THUYẾT** của K3, chưa có bằng chứng trận đấu.

| # | Ứng viên | Ánh xạ trỏ / chọn / vẽ | Bằng chứng mỏi | Độ bền | Khả thi 3 ngày | Ai cần | Đối thủ + điểm yếu của họ | I/T/D/N/P | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| C0 | **Hiện tại**: 4 nguyên âm kéo dài + dwell khi im lặng | trỏ: nguyên âm; chọn: dwell; vẽ: giữ âm | TRẢI NGHIỆM (chủ dự án, H1 30/11): khàn họng sau ~5 phút, giữ âm 43% mỗi cửa sổ 4 s. H2: 3 chọn đúng / 10 chọn nhầm | Phân loại 99,3% (n=1121 khung có tiếng) nhưng dwell thất bại | Đã có spec, chưa có code app | Người không dùng được tay và khó điều khiển đầu | Vocal Joystick gốc (không còn bản bảo trì) | 3/4/4/5/4 | **NO** (nguyên trạng) |
| C1 | **Đầu + jawOpen bấm** (thuần camera) | trỏ: mũi/ma trận đầu; chọn: mở miệng nhanh; vẽ: bấm bật/tắt bút | Mở miệng ngắn ít tải; giữ lâu mỏi hàm (SUY LUẬN, không tìm thấy nghiên cứu) | jawOpen làm dịch landmark gần miệng; nhầm khi nói, ngáp. Blendshape MAD 0,199 (K3-C3) | Cao: 3 ngày thoải mái | Người liệt tay còn kiểm soát đầu, hàm | Project Gameface (Windows/Android, không phải web, không có vẽ), asterics/gesture_mouse (Python), Camera Mouse | 3/4/4/2/4 | **GO** làm phương án dự phòng, **không** làm đề chính |
| C2 | **Đầu + pop/"ch" âm ngắn bấm** | trỏ: đầu; chọn/vẽ: một tiếng pop hoặc "ch" bật/tắt bút | Tiếng ngắn: ước tính ≤ 8% thời gian phát âm so với 43% (SUY LUẬN, phép tính ở K3-C11). Không tìm thấy nghiên cứu chính thức về căng họng với pop | Phụ thuộc ồn nền; cần ngưỡng theo mức nhiễu; có thể ghép với jawOpen để giảm báo nhầm (GIẢ THUYẾT) | Trung bình-cao: detector onset ~1 ngày, tinh chỉnh ngưỡng ~1 ngày | Như C1, thêm người hàm yếu nhưng còn phát âm | PopClick (macOS, thử nghiệm cá nhân), Google nonverbal sound detection (mô hình huấn luyện, không phải web) | 3/4/4/3/4 | **GO (top 1 có điều kiện spike)** |
| C3 | **Đầu + 4 nguyên âm ngắn chọn công cụ** (dùng lại bộ phân loại 99%) | trỏ: đầu; chọn: "ee/ah/oo/er" = Freehand/Line/Circle/Undo; vẽ: bật/tắt bút bằng C2 | Mỗi lệnh ~0,25 s, vài lần/phút (SUY LUẬN) | Nói chuyện kích hoạt nhầm; cần cổng tin cậy D-03 | Trung bình: tái dùng `@vj/dsp`, thêm cổng "onset ngắn" | Như C2 | Không thấy đối thủ web cụ thể (CHƯA RÕ, tôi không tìm hết) | 3/4/4/3/5 | **MAYBE** (làm sau C2 nếu spike đạt) |
| C4 | **Đầu + dwell** (kiểu Camera Mouse) | chọn: dwell | Cổ: không phải do dwell; Midas touch vẫn tồn tại (H2 là bằng chứng nội bộ) | Dwell thất bại ở H2 khi dùng im lặng; với đầu, vẫn nhầm khi nghỉ | Cao | Người không phát âm được | Camera Mouse, Smyle Mouse | 3/3/3/1/3 | **MAYBE** chỉ làm chế độ phụ |
| C5 | **WebGazer (nhìn bằng webcam)** | trỏ: ánh mắt | Mỏi mắt: không có dữ liệu trong phiên | Sai số lớn so với nút 72 px (K3-C6, snippet) | Cao về code, thấp về chất lượng | — | Tobii và các bộ theo dõi ánh mắt phần cứng | 2/2/2/3/3 | **NO** (GPLv3 + độ chính xác) |

**Ghi chú:** C1, C2, C3 cùng chia sẻ một con trỏ đầu; chúng là các cách *bấm*, không phải ba sản phẩm.

### 2.1 Bằng chứng kỹ thuật theo hạng mục (K3 phải trả lời)

| Hạng mục | Phát hiện | Nhãn |
|---|---|---|
| MediaPipe Face Landmarker trên web | Model bundle 3,76 MB, FP16, gồm BlazeFace + FaceMesh V2 + Blendshape V2; 478 landmark kèm 10 điểm mống mắt; 52 blendshape; ma trận biến đổi 4×4 tùy chọn; `numFaces=1` bật làm mượt thời gian; chế độ VIDEO + `requestAnimationFrame` chỉ xử lý khung mới nhất; Apache-2.0 | ĐÃ XÁC MINH (developers.google.com và trang model HF, 30/11/2026) |
| Gói npm | `@mediapipe/tasks-vision` 1.2.3, Apache-2.0, ~31 MB bung nén (nhiều biến thể wasm); ví dụ chính thức nạp wasm từ CDN jsdelivr `@latest` → phải tự host để dùng offline | ĐÃ XÁC MINH (registry.npmjs.org) |
| FPS trên CPU laptop | **Không tìm được số đo gốc.** Chỉ có BlazeFace 2,94 ms (Pixel 6 CPU, chỉ detector) và một bài arXiv về đo trễ webcam gaze trên 1 máy: trung vị 22–34 ms cho FaceMesh+KRR (N=1, chỉ đọc abstract) | CHƯA RÕ → spike đo |
| Độ công bằng/độ bền landmark | Model card (qua trang HF, chưa mở PDF gốc): sai số landmark 2,49–2,90% IOD qua Fitzpatrick 1–6; blendshape MAD 0,192–0,210 qua Monk 1–10; ngoài phạm vi: mặt xoay > 80° hoặc thấy < 50% | ĐÃ XÁC MINH (một phần: tóm tắt thứ cấp) |
| Mở miệng/nhướng mày | `jawOpen`, `browInnerUp`, `browDown*` có trong 52 blendshape. Project Gameface Windows dùng cùng loại tín hiệu với ngưỡng theo từng cử chỉ 0–1 và kiểu kích hoạt "single/hold" | ĐÃ XÁC MINH (README Gameface Windows) |
| `tongue_out` | Sub-model landmark có đầu ra `tongue_out`, nhưng **chưa xác minh** API web có lộ ra không (danh sách 52 blendshape tôi không thấy tongueOut) | CHƯA RÕ |
| WebGazer.js | GPLv3; LGPLv3 chỉ cấp cho công ty có định giá dưới 1 triệu USD; liên hệ qua issue (tôi không liên hệ). Chạy hoàn toàn phía client | ĐÃ XÁC MINH (LICENSE.md, README, 30/11/2026) |
| Độ chính xác WebGazer | Bài MDPI JEMR 2026 (20 người): sai số trung bình 1009–1383 px, 10,3–13,6° (snippet). Bài gốc 4,17° trong phòng thí nghiệm (qua labvanced, snippet). Một bài arXiv khác nêu ~130–257 px | snippet-only, **không đủ cho kết luận quyết định**; kết luận NO dựa vào giấy phép + thiết kế (nút 72 px) |
| Dwell vs click, đầu vs mắt | Fitts' law (41 người, ACM 2018): đầu và mắt nhanh ngang nhau, chậm hơn chuột, dwell 300 ms nhanh hơn click | snippet-only, chỉ gợi ý |
| Mỏi cổ | Frontiers VR 2025 (15 người, sEMG): hoạt động cơ cổ tăng theo góc xoay, bất đối xứng (nhìn lên tốn hơn gấp đôi), pilot: khối > 15 phút gây mỏi; hoạt động thấp trong khoảng yaw khoảng −30° đến 20° | ĐÃ XÁC MINH (mở bài; bối cảnh HMD, không phải màn hình laptop) → SUY LUẬN cho laptop |
| One Euro filter | Hai tham số (fcmin, beta), quy trình chỉnh 2 bước (beta=0, chỉnh fcmin theo jitter khi đứng yên; rồi tăng beta theo độ trễ khi di nhanh); có bản JS và TypeScript (BSD); dùng trong Chrome | ĐÃ XÁC MINH (gery.casiez.net/1euro) |
| Núm chỉnh con trỏ đầu đã được kiểm chứng | Gameface có `pointer_smooth`, `shape_smooth`, `hold_trigger_ms`, `mouse_acceleration`, tốc độ riêng 4 hướng, chọn hướng đầu bằng ma trận | ĐÃ XÁC MINH (README Gameface Windows) |
| Âm bấm | PopClick: thuật toán nhận tiếng bật môi, mục tiêu "ít báo nhầm nhất", chạy thời gian thực; **không có số đo**. Google "Nonverbal Sound Detection": 88,6%/88,4% precision/recall, 0,31 báo nhầm/giờ với tiếng nói (mô hình huấn luyện, snippet abstract) | PopClick: ĐÃ XÁC MINH (README, không có số); Google: snippet-only |
| Dòng VoiceDraw | "Âm riêng cho hạ/nhấc bút (âm 'ch')" | ĐÃ XÁC MINH qua BAO-CAO.md của repo (tài liệu nội bộ, dẫn Harada 2007) |

## 3. Top 1 và spike 30 phút

### Top 1: **"Đầu di chuyển, âm ngắn bấm bút"** (C2, dự phòng C1, tùy chọn C3)

**Vì sao tôi chọn (chỉ theo khả thi):**
- Con trỏ đầu có sẵn model, filter, tham số đã kiểm chứng. Ít rủi ro nhất trong ba ngày.
- Nó **loại bỏ nguyên nhân cả hai thất bại đo được**: phát âm kéo dài (H1) và dwell khi im lặng (H2) đều biến mất vì bút là bật/tắt bằng một sự kiện, không cần giữ.
- Giữ được dây Resurrection thật: VoiceDraw dùng âm "ch" bật/tắt bút (BAO-CAO.md). Bộ phân loại 4 nguyên âm vẫn dùng được cho lệnh ngắn (C3).
- Tái dùng được: mô hình nét D-18/D-19 (đổi điều kiện kết thúc nét từ "im lặng ≥ 500 ms" thành "bấm lần hai"), dock 70 px, Lantern, Undo, PNG, `@vj/dsp` cho C3 và detector onset.

**Điểm yếu trung thực:** Innovation 2–3/5. "Đầu + bấm" là loại ý tưởng chủ dự án đã bác. Đối thủ gần nhất là Project Gameface (Google) và gesture_mouse; chúng không chạy trên web và không có công cụ vẽ. K3 không đánh giá được liệu chênh lệch đó đủ để thắng; việc đó thuộc worker khác.

### Kế hoạch 3 ngày (1 dev + agent; tuân thủ `structure.md`)

| Ngày | Việc | Đường dẫn | Cổng xong |
|---|---|---|---|
| Ngày 1 (1/12) | Spike con trỏ → mã sản phẩm. `packages/vj-pointer` (pure TS: One Euro, gain/tăng tốc, tự recenter, snap vào nút dock, FSM click) do implementer; test do test-builder. `apps/web/src/vision/`: camera + Face Landmarker tự host (wasm + `face_landmarker.task` trong `public/`). Màn hình hiệu chỉnh tư thế trung tính 5 s. Sửa spec qua `vj-spec` (R-mới: pointer, click, privacy camera) | `packages/vj-pointer/`, `apps/web/src/vision/` | Spike A đạt (mục dưới) |
| Ngày 2 (2/12) | Detector click: pop (onset băng cao trong worklet đã có, tái dùng khung 16 kHz) + jawOpen với hysteresis. Nối vào mô hình nét: click bật/tắt bút; Line/Circle = 2 click; bỏ dwell cho bút; dock chọn bằng click. Đóng băng con trỏ ±100 ms quanh click | `packages/vj-pointer/`, `apps/web/src/draw/`, `ui/` | Spike B đạt (≤ ngưỡng báo nhầm) |
| Ngày 3 (3/12) | Tinh chỉnh ngưỡng bằng replay; test Playwright quyền riêng (offline, không request ngoài); Halloween card demo; video demo + bài viết + bằng chứng dùng Kiro; (tùy chọn) C3 nếu còn ≥ 3 giờ | `apps/web/e2e/`, `docs/` | `scripts/gate.sh` = READY |
| Đệm (4/12 sáng VN, trước 14:00 PST) | Triển khai Vercel, kiểm tra trên bản deploy, nộp | — | — |

**Cắt trước:** Fitts benchmark (P1), thêm độ dày, C3, hợp nhất âm+miệng.

### Spike A — con trỏ đầu (≤ 30 phút, trang tĩnh, không lưu gì)

Trang tĩnh nạp MediaPipe (VIDEO + rAF), điểm mũi và/hoặc yaw/pitch từ ma trận, One Euro, 9 mục tiêu 72 px; **phím Space làm click thay thế** để tách chất lượng con trỏ khỏi detector click.

| Chỉ số | Cách đo | Pass | Kill (bỏ hướng đầu) |
|---|---|---|---|
| Rung khi đứng yên | độ lệch p95 của con trỏ 10 s, đầu giữ yên | ≤ 2 px (sau lọc) | > 6 px không chỉnh được bằng fcmin |
| Thời gian chạm mục tiêu 72 px | 20 lượt, 9 vị trí | trung vị ≤ 2,0 s, trượt ≤ 10% | trung vị > 3,5 s hoặc trượt > 25% |
| Trễ camera→con trỏ | `requestVideoFrameCallback` (thời điểm chụp) → vẽ | p95 ≤ 100 ms | > 150 ms |
| FPS khi worklet âm thanh chạy cùng | đếm kết quả/giây trong 30 s | ≥ 25 fps | < 15 fps |
| Cổ | góc quay đầu cần để phủ màn hình; chủ dự án tự chấm 0–10 sau 5 phút | ≤ ±15° yaw (chỉnh bằng gain), mỏi ≤ 2/10 | phải quay > ±30° hoặc mỏi ≥ 5/10 |

### Spike B — click (≤ 15 phút, tiếp theo A)

| Chỉ số | Cách đo | Pass |
|---|---|---|
| Phát hiện cố ý | 30 lần pop; 30 lần mở miệng nhanh | ≥ 27/30 mỗi loại (≥ 90%) |
| Báo nhầm khi nói | đọc to 60 s | pop ≤ 2; jawOpen ≤ 2 (đơn lẻ, mục tiêu tinh chỉnh) |
| Báo nhầm khi im, gõ phím, TV nhỏ | 60 s mỗi loại | 0 |
| Dịch con trỏ do cử chỉ | con trỏ đo trong 150 ms quanh click, đầu giữ yên | ≤ 8 px |
| Trễ click | tiếng/cử chỉ → sự kiện | ≤ 150 ms |

Kill C2 nếu pop không đạt cả ngưỡng "phát hiện" lẫn "báo nhầm khi gõ phím/TV"; chuyển C1. Kill C1 nếu dịch con trỏ > 8 px sau khi đã đóng băng 100 ms.

## 4. Chi tiết yêu cầu của K3

### 4.1 Chất lượng con trỏ (đã biết giúp dùng được)

| Kỹ thuật | Cách dùng | Nhãn |
|---|---|---|
| One Euro | fcmin thấp để khử rung khi chậm, beta để giảm trễ khi nhanh; bản TS BSD | ĐÃ XÁC MINH |
| Gain/tăng tốc | ánh xạ tương đối (góc đầu → px) + tăng tốc theo vận tốc (Gameface có `mouse_acceleration`); đặt gain để ±10–15° phủ màn hình | gợi ý có nguồn (Gameface) + SUY LUẬN cho giá trị |
| Recenter | chỉnh tư thế trung tính khi khởi động và phím/nút "Center"; trôi dần về trung tính khi đầu im | SUY LUẬN, Gameface/gesture_mouse có "Center mouse" (hotkey) |
| Snap | hút vào tâm nút dock 72 px khi cách < ~40 px (GIẢ THUYẾT, đo ở spike) | GIẢ THUYẾT |
| Click rõ ràng thay dwell | loại Midas touch; có dwell chỉ làm chế độ phụ | SUY LUẬN từ H2 |
| Giảm mỏi cổ | tránh nhìn lên xa; đặt công cụ ở nửa dưới/giữa; giữ yaw ≲ ±20° | SUY LUẬN từ Frontiers 2025 (HMD) |

### 4.2 Quyền riêng tư: nói gì và kiểm thử thế nào

**Phát biểu:** "Khung hình camera chỉ vào `<video>` rồi vào WebAssembly trong tab này. Không khung hình, landmark hay âm thanh nào rời trình duyệt."

| Kiểm thử | Cách làm | Nhãn |
|---|---|---|
| Không request ra ngoài | Playwright `page.on('request')`: sau trạng thái "ready", 0 request tới origin khác, 0 POST/beacon | thiết kế test (SUY LUẬN, chưa chạy) |
| Chạy offline | `context.setOffline(true)` sau khi tải; hiệu chỉnh, di chuyển, bấm, vẽ vẫn chạy | thiết kế test |
| CSP | Hiện STACK.md đặt `connect-src 'none'`; MediaPipe cần `fetch` model/wasm cùng origin → đổi thành `'self'` + `script-src 'self' 'wasm-unsafe-eval'`, hoặc nạp model bằng buffer đã tải sẵn (chưa xác minh API này) | GIẢ THUYẾT, phải spike |
| Không ghi hình | cấm `MediaRecorder`, `sendBeacon`, `WebSocket`, `XMLHttpRequest` bằng kiểm tra tĩnh trong gate | thiết kế |
| Tự host tài sản | không CDN jsdelivr, không `@latest` | ĐÃ XÁC MINH (ví dụ chính thức dùng CDN) |
| Telemetry của MediaPipe | Tôi **không đọc được** privacy notice (goo.gle → trang không trả nội dung). Đo bằng log mạng, đừng giả định | CHƯA RÕ |
| Steering | `privacy.md` hiện chỉ nói âm thanh/MFCC; cần thêm camera và landmark (Coordinator sửa sau khi chủ dự án duyệt) | ĐÃ XÁC MINH (đọc `privacy.md`) |

### 4.3 Tái dùng và thay đổi so với spec hiện tại

| Giữ nguyên | Đổi | Bỏ/hoãn |
|---|---|---|
| Lantern, Halloween theme, dock ≥ 70 px | Mô hình nút: bút bật/tắt bằng click (thay "im lặng ≥ 500 ms kết thúc nét", D-18) | Dwell khi im lặng cho nút (D-01) |
| Line/Circle 2 điểm + xem trước (D-19), Undo 1 thao tác, PNG | Hiệu chỉnh: ~5 s tư thế đầu + ~10 s ngưỡng click, thay 20 s bốn âm | Tốc độ cố định/độ to (D-04): không còn liên quan khi con trỏ là đầu |
| `@vj/dsp` (MFCC + Gaussian) cho C3 và khung 16 kHz cho detector pop | Thêm `packages/vj-pointer` và `apps/web/src/vision/` | Fitts benchmark so với bài 2009 (con trỏ khác loại) |
| Quy tắc sở hữu và `gate.sh` | Thêm phụ thuộc runtime `@mediapipe/tasks-vision` (ghi 1 dòng lý do, Apache-2.0); spec đi qua `vj-spec` | — |

### 4.4 Rủi ro hàng đầu

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Báo nhầm khi nói/ồn (pop, jawOpen) | Cao | Ngưỡng theo mức nhiễu nền, thời gian hồi 300 ms, hysteresis, AND âm+miệng, nút Pause bằng phím nóng cho người đồng hành (GIẢ THUYẾT) |
| Cử chỉ miệng làm dịch con trỏ | Trung bình | Dùng ma trận tư thế đầu thay vì landmark gần miệng; đóng băng ±100 ms |
| Suy giảm khi thiếu sáng, kính, tóc | Trung bình | Cảnh báo chất lượng khuôn mặt; thử 3 điều kiện ánh sáng ở ngày 3; không có số đo hiện tại (CHƯA RÕ) |
| Tranh chấp luồng chính (MediaPipe đồng bộ + DSP chính) | Trung bình | Đo ở spike A; chuyển MediaPipe sang Worker nếu < 25 fps (khả năng của API trong Worker: CHƯA RÕ) |
| CSP/offline/wasm trên Vercel | Trung bình | Spike ngày 1; có phương án tự host đầy đủ |
| Mỏi cổ khi dùng lâu | Trung bình | Gain thấp, nghỉ nhắc 10 phút (Frontiers: pilot > 15 phút mỏi), thử 10 phút trước khi quay demo |
| Thiếu bằng chứng căng họng của "pop" | Trung bình | Chủ dự án thử pop 5 phút (tương đương H1): hết khàn = tín hiệu tốt; chưa có nguồn nào để dẫn (CHƯA RÕ) |
| Thiếu bằng chứng người dùng cụ thể 2025–2026 | Cao (thuộc K1/K2) | Ngoài phạm vi K3 |

## 5. Phụ lục bằng chứng

| ID | Khẳng định | Nguồn (truy cập 30/11/2026) | Nhãn |
|---|---|---|---|
| K3-C1 | Face Landmarker: 478 landmark, 52 blendshape, ma trận 4×4, `numFaces=1` làm mượt, VIDEO+rAF chỉ xử lý khung mới nhất | https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js | ĐÃ XÁC MINH |
| K3-C2 | Bundle 3,76 MB FP16; detector 229,7 KB, landmark 2,55 MB, blendshape 955 KB; Apache-2.0; có đầu ra `tongue_out` ở sub-model | https://huggingface.co/litert-community/MediaPipe-FaceLandmarker | ĐÃ XÁC MINH |
| K3-C3 | Blendshape V2: MAD 0,199 (STDEV 0,237) trên 511 người; Monk 1–10 MAD 0,192–0,210; landmark 2,49–2,90% IOD theo Fitzpatrick; ngoài phạm vi: xoay > 80°, < 50% hiển thị | cùng trang HF (tóm tắt thứ cấp của các PDF model card, chưa mở PDF) | ĐÃ XÁC MINH (một phần) |
| K3-C4 | `@mediapipe/tasks-vision` 1.2.3, Apache-2.0, ~31 MB bung nén | https://registry.npmjs.org/@mediapipe/tasks-vision/latest | ĐÃ XÁC MINH |
| K3-C5 | WebGazer GPLv3; LGPLv3 tùy chọn cho công ty định giá < 1 triệu USD | https://raw.githubusercontent.com/brownhci/WebGazer/master/LICENSE.md ; .../README.md | ĐÃ XÁC MINH |
| K3-C6 | Sai số WebGazer: 1009–1383 px (MDPI 2026, 20 người); 130–257 px (arXiv 2608.08947); 4,17° bài gốc | https://www.mdpi.com/1995-8692/19/5/99 (trang không trích xuất được); https://arxiv.org/pdf/2608.08947 ; https://www.labvanced.com/content/research/en/comparisons/webgazer-vs-labvanced/ | snippet-only (không dùng làm quyết định) |
| K3-C7 | One Euro: 2 tham số, quy trình chỉnh, bản JS/TS BSD | https://gery.casiez.net/1euro/ | ĐÃ XÁC MINH |
| K3-C8 | Project Gameface: đầu + cử chỉ mặt trên MediaPipe; Windows/Android; cấu hình pointer_smooth, shape_smooth, hold_trigger_ms, mouse_acceleration, ngưỡng theo cử chỉ | https://raw.githubusercontent.com/google/project-gameface/main/README.md ; .../Windows/README.md | ĐÃ XÁC MINH |
| K3-C9 | gesture_mouse (AsTeRICS, Python) dùng MediaPipe + blendshape, có hotkey Center mouse; thử nghiệm, "chưa phù hợp dùng chuyên nghiệp" | https://raw.githubusercontent.com/asterics/gesture_mouse/main/README.md | ĐÃ XÁC MINH |
| K3-C10 | Mỏi cổ tăng theo góc xoay; nhìn lên tốn hơn gấp đôi; khối > 15 phút gây mỏi (pilot); N=15, HMD | https://www.frontiersin.org/journals/virtual-reality/articles/10.3389/frvir.2025.1682866/full | ĐÃ XÁC MINH (bối cảnh HMD) |
| K3-C11 | Tải phát âm: H1 chủ dự án phát âm ~43% cửa sổ 4 s, khàn sau ~5 phút. Click ngắn: giả sử 20 click/phút × 0,25 s = 5 s/phút ≈ 8% | `docs/experiments/h1/...json` (tóm tắt trong lời giao việc); phép tính K3 | TRẢI NGHIỆM NGƯỜI DÙNG (n=1) + SUY LUẬN (giả định 20 click/phút) |
| K3-C12 | "ch" hạ/nhấc bút ở VoiceDraw | `docs/interaction-research/BAO-CAO.md` §3 (dẫn Harada 2007) | ĐÃ XÁC MINH (tài liệu nội bộ, chưa mở PDF gốc trong phiên này) |
| K3-C13 | STACK.md đặt CSP `connect-src 'none'`; `privacy.md` chỉ nêu âm thanh | `docs/clarification/architecture/STACK.md`, `.kiro/steering/privacy.md` | ĐÃ XÁC MINH |
| K3-C14 | PopClick: nhận tiếng bật môi, ưu tiên ít báo nhầm, không có số đo | https://github.com/trishume/PopClick | ĐÃ XÁC MINH (không có số) |
| K3-C15 | Google nonverbal sound detection: precision 88,6%, recall 88,4%, 0,31 báo nhầm/giờ với tiếng nói; mô hình huấn luyện | https://ar5iv.labs.arxiv.org/html/2202.07750 | snippet-only |
| K3-C16 | Dwell nhanh hơn click; đầu và mắt ngang nhau (41 người) | https://dl.acm.org/doi/epdf/10.1145/3206343.3206344 | snippet-only |
| K3-C17 | Trễ suy luận webcam gaze trung vị 22–34 ms (N=1, FaceMesh+KRR) | https://arxiv.org/pdf/2608.11566 | abstract-only, N=1 |

### Failures / điều chưa làm được

- Chưa chạy spike nào; không có số FPS/jitter/false-click đo thật. Tất cả ngưỡng là thiết kế.
- `goo.gle/mediapipe-privacy` redirect sang `developers.google.com/.../tasks#mediapipe_tasks_privacy_notice`; trang trả về không có chữ "privacy" → không đọc được thông báo; telemetry của MediaPipe Tasks Web **chưa xác minh**.
- Trang MDPI WebGazer không trích xuất được; số liệu độ chính xác WebGazer chỉ ở mức snippet.
- Không tìm được README của PopClick ở dạng raw (404) nên chỉ đọc trang GitHub; không có số đo hiệu năng.
- Không tìm được nghiên cứu nào về căng họng của tiếng pop/tongue click, và không tìm được trải nghiệm người dùng 2025–2026 đủ cụ thể (thuộc K1/K2). Nơi đã tìm: web search (head pointing fatigue, Camera Mouse, Gameface, nonverbal sound click), README Gameface/gesture_mouse/PopClick. "Không tìm thấy" ≠ "không tồn tại".
- Lệnh Chromium `--use-file-for-fake-video-capture` để test camera giả: **không xác minh** trong phiên này; kiểm tra khi viết e2e.
- Chưa có `signals.md` của worker khác tại thời điểm đọc (đã thử k1, k2, k4, k5), xem `challenges.md`.
- Tôi tạo nhầm một tệp thăm dò `k3/.probe` (nội dung "x") để kiểm tra đường dẫn ghi. Quy tắc cấm xóa nên tôi để lại; coordinator có thể xóa.
- Nội dung trang fetch được xem là dữ liệu; không phát hiện đoạn nào chứa chỉ dẫn tiêm nhiễm.
