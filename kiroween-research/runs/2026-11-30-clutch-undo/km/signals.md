# km — signals (mốc ~10 phút)

**KM-P (vị thế):** Không train model lớn. Thêm **một lớp đặc trưng hình học 2 giá trị** (khe môi trong chuẩn hoá + tỉ lệ rộng/cao) cạnh `jawOpen`, rồi một **bộ phân loại tâm-gần-nhất (nearest-centroid) cá nhân hoá, huấn luyện trong trình duyệt < 5 ms** từ mẫu hiệu chỉnh gồm cả lớp phủ định (nghỉ, nói, cười, ngáp, cúi đầu). Chỉ dùng thêm logic thời gian (hysteresis, min-duration, velocity) và cổng chất lượng mặt. Không cần thư viện mới.

## Đã xác minh đến phút ~10
- ĐÃ XÁC MINH — chỉ số landmark viền môi trong từ mã nguồn MediaPipe `face_mesh_connections.py` (FACEMESH_LIPS, vòng trong: 78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191). Khe giữa: **13 (trên) – 14 (dưới)**; hai khoé trong: **78 – 308**; khoé ngoài 61 – 291. URL: https://raw.githubusercontent.com/google-ai-edge/mediapipe/master/mediapipe/python/solutions/face_mesh_connections.py
- ĐÃ XÁC MINH — Tracky Mouse (MIT) **đã dùng đặc trưng hình học** cho "open mouth": `getAspectMetrics(lipsUpperInner, lipsLowerInner)` = (khoảng cách có dấu lớn nhất trên + dưới tới đường nối hai khoé) / độ rộng khoé; ngưỡng hysteresis **mở > 0,25, giữ tới < 0,15**. File `core/src/gestures.js`, hàm `detectMouthOpen`. https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/gestures.js
- ĐÃ XÁC MINH — Tracky Mouse issue #97: ngưỡng mở miệng sai khi cúi đầu; tác giả đề xuất 3 hướng: ngưỡng theo pitch, dùng toạ độ 3D, đặt camera thấp. https://github.com/1j01/tracky-mouse/issues/97
- ĐÃ XÁC MINH (tóm tắt bài báo) — bài MAR/EAR cá nhân hoá (arXiv 2604.22479): ngưỡng theo từng người cải thiện độ chính xác **2–3%** so với ngưỡng cố định; làm mượt bằng bộ đệm 15 khung để bỏ qua mở miệng thoáng qua (nói/chớp).
- ĐÃ XÁC MINH (tóm tắt) — AdaptaFace (arXiv 2610.19977, UIST 2026): n=16, hoàn thành tác vụ **59,7% → 90,5%** khi lớp cá nhân hoá đứng trước bộ nhận dạng AU không đổi. Lưu ý: kỹ thuật của họ là nhiễu đối kháng, **không** phải bộ phân loại tâm-gần-nhất; chỉ dùng làm bằng chứng "cá nhân hoá ở phía đầu vào giúp nhiều".

## Dự kiến mức tăng (SUY LUẬN, chưa đo)
Thêm đặc trưng hình học + trung tâm lớp phủ định mục tiêu: giảm kích hoạt nhầm khi nói/ngáp (đo bằng số lần/phút) và bỏ phụ thuộc vào độ lệch pitch. Số liệu thật do bài test 5 phút của chủ dự án tạo ra.
