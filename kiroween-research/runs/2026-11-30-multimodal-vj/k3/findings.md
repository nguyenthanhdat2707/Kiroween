# K3 — Xác minh claim quyết định (multimodal Vocal Joystick, 30/11/2026)

Worker: k3 (Kiro, verifier). Thời gian: 30 phút. Không chạy spike, không ghi ngoài `RUN/k3/`.
Ghi chú: `common-rules.md` và `k3.md` không có trên đĩa tại đường dẫn RUN; tôi dùng nguyên văn quy tắc đã được cung cấp trong prompt. Các worker khác của run này chưa có `signals.md`/`findings.md` khi tôi đọc, nên bảng dưới xác minh claim từ run trước (PREV) và từ nguồn gốc.

## 1. Tóm tắt (5 dòng)

1. Bốn trong năm claim về giấy phép và đối thủ đã xác minh đúng: WebGazer GPLv3, MediaPipe Apache-2.0, Gameface đã archived, Tokk MIT với sound trigger gồm tongue click và lip pop.
2. Điểm đáng chú ý nhất: Tokk đã làm đúng cơ chế "pop/tặc lưỡi làm bấm" trên web. Nếu chọn pop làm khác biệt, Innovation sẽ thấp. Recommendation phải nêu khác biệt khác (vẽ, không dwell, nghỉ an toàn).
3. Hai claim về mỏi (time-dose 17 phút, pilot >15 phút) không kiểm được vì nguồn trả 403 hoặc trang rỗng. Chúng không đổi kết luận "bỏ giọng kéo dài" vì owner đã khàn sau ~5 phút (H1, dữ liệu nội bộ).
4. Số 0.65 bps (M1-C3) không thấy trong bài York đã mở; số 2.67/5 mỏi có xác nhận.
5. Recommendation của K3: đầu làm con trỏ, bấm bằng âm không rung dây thanh hoặc há miệng ngắn, nguyên âm chỉ còn là lệnh rời rạc. Cần owner test 25 phút trước khi chốt.

## 2. Bảng xác minh (10 claim)

Nhãn: ĐÃ XÁC MINH = đã mở nguồn gốc, 30/11/2026. Ảnh hưởng = nếu claim sai, recommendation có đổi không.

| ID | Claim (nguồn run trước) | Kiểm tra (URL đã mở) | Kết quả | Ảnh hưởng nếu sai |
|---|---|---|---|---|
| K3-C1 | WebGazer là GPLv3 (LGPL chỉ cho công ty định giá < 1 triệu USD) | https://github.com/brownhci/WebGazer (selective, mục License) | **Xác nhận**: "Licensed under GPLv3. Companies have the option to license … LGPLv3 … under $1,000,000." | Có, nhưng kết luận NO vẫn đứng vì giấy phép là đủ |
| K3-C2 | MediaPipe (tasks-vision) là Apache-2.0, repo còn hoạt động | https://api.github.com/repos/google-ai-edge/mediapipe | **Xác nhận**: Apache-2.0, push 26/11/2026, không archived | Có: nếu sai, phải đổi thư viện nhận diện mặt |
| K3-C3 | Face Landmarker web: chạy VIDEO + requestAnimationFrame, `numFaces=1`, `outputFaceBlendshapes` | https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js (đã đi qua redirect khác origin, mở lại đúng origin) | **Xác nhận** các API và mẫu rAF. **Chưa xác nhận** con số 52 blendshape và 3,76 MB (trang không hiển thị trong đoạn đã chọn) | Thấp: chỉ ảnh hưởng ước lượng kích thước gói |
| K3-C4 | Ví dụ chính thức nạp WASM từ CDN `@latest` (cần tự host để offline) | cùng trang web_js | **Xác nhận**: `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm` | Có với cam kết riêng tư: nếu không tự host, "không gọi mạng" là sai |
| K3-C5 | Gameface đã archived; push cuối 30/08/2024; 631 sao | https://api.github.com/repos/google/project-gameface | **Xác nhận**: archived=true, pushed_at 2024-08-30, stars 631 | Có: Gameface là rival chính (không phải dự án đang bảo trì) |
| K3-C6 | Tokk là đối thủ có "tongue click / lip pop" trên web, Kiroween 2026, MIT | https://api.github.com/search/repositories?q=tokk+tongue+click+kiroween → subniin/tokk | **Xác nhận một phần**: repo MIT, TypeScript, tạo 20/11/2026, topic `kiroween`, mô tả "tongue clicks, lip pops … everything stays on the device". **Chưa xác nhận** đây là bài nộp chính thức của Kiroween 2026 (tôi không có trang cuộc thi) | **Cao**: quyết định khác biệt. Nếu Tokk không phải bài dự thi, mức rủi ro giảm nhưng cơ chế vẫn trùng |
| K3-C7 | CameraMouse (dwell) có mỏi 2.67/5, mức "moderate" | https://www.yorku.ca/mack/hcii2020a.html (selective "fatigue") | **Xác nhận**: 2.67 trên thang 1–5, n=12, game Snake, CameraMouse | Trung bình: dùng làm bằng chứng mỏi đầu, cỡ mẫu nhỏ |
| K3-C8 | CameraMouse+dwell throughput 0.65 bps | cùng trang | **Không thấy** trong phần đã đọc. Bài báo đo điểm game và số lần di chuyển, không phải bps | Thấp: con số này không được dùng trong recommendation. Hạ xuống CHƯA RÕ |
| K3-C9 | Giới hạn an toàn ≈17 phút phát âm liên tục (time dose) | https://pmc.ncbi.nlm.nih.gov/articles/PMC3158591/ | **Không kiểm được**: HTTP 403 | Thấp với kết luận: quyết định bỏ giọng kéo dài dựa vào H1 (khàn sau ~5 phút, dữ liệu owner). Số 17 phút không cần để đứng |
| K3-C10 | Pilot mỏi cổ >15 phút; mỏi tăng theo góc xoay (Frontiers VR 2025) | https://www.frontiersin.org/journals/virtual-reality/articles/10.3389/frvir.2025.1682866/full | **Không kiểm được**: trang trả về rỗng khi tìm "15 min"/"minutes" | Trung bình: đặt ngưỡng nhắc nghỉ 10 phút. Dùng như giả thuyết cho đến khi owner đo |
| K3-C11 | One Euro filter có bản JS/TS BSD | https://gery.casiez.net/1euro/ | **Xác nhận**: TypeScript (BSD, Casiez & Goguey), JavaScript (BSD) | Thấp: đổi filter không đổi recommendation |
| K3-C12 | Phát hiện âm không lời của Google: precision/recall 88,6%/88,4%, 0,31 báo nhầm/giờ | không có URL trong run trước | **Không kiểm được**: không có nguồn mở được | **Cao** cho lựa chọn pop: đây là con số duy nhất cho thấy bộ phát hiện pop đủ tốt. Nếu sai, pop phải đo lại từ đầu |

Claim không xác minh trong phiên này nhưng có trong PREV: WebGazer sai số "1009–1383 px" (MDPI snippet) và "4,17°" (lab). Hai con số mâu thuẫn và chỉ có snippet. Kết luận NO không dựa vào chúng, vì GPLv3 đã đủ.

## 3. Khuyến nghị và test 25 phút của owner

**Khuyến nghị (K3-P):** đầu làm con trỏ (MediaPipe Face Landmarker, tự host WASM và model, One Euro). Bấm bằng pop/tặc lưỡi hoặc há miệng giữ ngắn. Không dwell. Nguyên âm chỉ làm lệnh rời rạc ≤0.3 s.

**Khác biệt phải tìm (không phải cơ chế bấm):** nghỉ là an toàn tuyệt đối; vẽ hai điểm trên web không cài đặt; thanh hiển thị giây phát âm tích lũy. Pop đơn thuần đã có Tokk.

**Test 25 phút (owner, một laptop, webcam và mic thật):**

| Phần | Việc | Pass | Kill |
|---|---|---|---|
| A (10 phút) | Đầu điều khiển con trỏ, 9 mục tiêu 72 px, mỗi mục 2 lần | Thời gian trung vị ≤ 2,0 s; trượt ≤ 10%; jitter p95 khi đứng yên ≤ 2 px | Trung vị > 3,5 s hoặc trượt > 25% |
| B (10 phút) | 30 pop chủ ý; 60 s nói bình thường; 60 s gõ phím | Phát hiện ≥ 27/30; báo nhầm khi nói ≤ 2; khi gõ phím = 0 | Phát hiện < 25/30 hoặc báo nhầm khi nói > 4 |
| C (5 phút) | Pop liên tục 5 phút, tự chấm khàn họng 0–10 | Khàn ≤ 0 (không có triệu chứng) | Bất kỳ khàn nào (> 0) |

Kết luận: đạt cả A, B, C thì chọn đầu + pop. Trượt B hoặc C thì chuyển sang há miệng giữ ngắn. Trượt cả hai thì quay lại đầu + dwell có giới hạn.

## Sau tranh luận (run này)

- **Chấp nhận:** M1 đúng khi nói dwell kém (H2 đã cho thấy). F2 đúng khi nói click chủ động là cần thiết.
- **Giữ phản đối:** nguyên âm kéo dài làm owner khàn (đã chứng minh bằng H1). Ý "giữ 4 nguyên âm 1 giây để chỉnh tinh" của F2 vẫn tiêu tốn giọng; K3 không chấp nhận.
- **Rút lại:** K3 (PREV) gán Innovation 2–3/5 cho "đầu + pop" nhưng chưa tính Tokk. Tokk làm trùng cơ chế pop. Điểm Innovation của pop phải thấp hơn cái tôi đã ghi.
- **Còn tranh cãi:** pop có căng môi/lưỡi khi lặp lại không. Chưa có nguồn. Chỉ owner đo được (test C).

## 4. Phụ lục bằng chứng

| Nguồn | Truy cập | Loại |
|---|---|---|
| https://github.com/brownhci/WebGazer | 30/11/2026 | ĐÃ XÁC MINH (selective) |
| https://api.github.com/repos/google-ai-edge/mediapipe | 30/11/2026 | ĐÃ XÁC MINH (JSON) |
| https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker/web_js | 30/11/2026 | ĐÃ XÁC MINH (selective) |
| https://api.github.com/repos/google/project-gameface | 30/11/2026 | ĐÃ XÁC MINH (JSON) |
| https://api.github.com/search/repositories?q=tokk+tongue+click+kiroween | 30/11/2026 | ĐÃ XÁC MINH (JSON, 1 kết quả) |
| https://www.yorku.ca/mack/hcii2020a.html | 30/11/2026 | ĐÃ XÁC MINH (một phần) |
| https://gery.casiez.net/1euro/ | 30/11/2026 | ĐÃ XÁC MINH |
| https://pmc.ncbi.nlm.nih.gov/articles/PMC3158591/ | 30/11/2026 | 403, không kiểm được |
| https://www.frontiersin.org/journals/virtual-reality/articles/10.3389/frvir.2025.1682866/full | 30/11/2026 | Trang rỗng, không kiểm được |

Tổng số request web: 9, tuần tự, ≤1 request/giây. Không upload, không đăng nhập, không liên hệ ai.

## failures

- Không tìm thấy `common-rules.md` và `k3.md` tại đường dẫn RUN. Dùng quy tắc trong prompt.
- Không có `signals.md`/`findings.md` của worker khác trong run này khi đọc. Thách thức nhắm vào run PREV, ghi rõ trong `challenges.md`.
- Không kiểm được 3 nguồn: PMC (403), Frontiers (trang rỗng), Google nonverbal detection (không có URL).
- Không xác minh được Tokk có phải bài dự thi chính thức Kiroween 2026 không.
- Không có nội dung nào trong các trang đã mở chứa chỉ dẫn lạ hay prompt injection.
- Không chạy spike nào. Mọi ngưỡng trong mục 3 là thiết kế, chưa có số đo.
