# KA · Lọc âm và phát hiện lệnh ngắn từ công trình có sẵn · 2026-11-30

Ngày truy cập mọi URL: 2026-11-30. Nhãn: ĐÃ XÁC MINH / TRẢI NGHIỆM NGƯỜI DÙNG / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ.

## 1. Tóm tắt (5 dòng)

1. Nguyên nhân chính của 89 ứng viên rác là **cổng mức tuyệt đối −45 dBFS** (do bỏ qua hiệu chỉnh nên `floorDb = null`), không phải thiếu bộ lọc ồn. Cổng không có sàn nhiễu thích nghi và không đòi bước nhảy năng lượng.
2. Thứ có sẵn và vừa khít: **bộ phân đoạn của Tokk** (MIT): sàn nhiễu "rơi ngay, dâng chậm" (τ = 1000 ms), onset = sàn + 16 dB và có bước nhảy ≥ 3 dB trong 60 ms. Nên **viết lại ~60 dòng theo ý tưởng**, ghi công, không sao chép nguyên file.
3. Bộ phân loại `vj-core.js` luôn gán một trong 3 nhãn (không có lớp "lạ"). Tokk có ngưỡng "lạ" theo từng nhãn (p95 × 1,5). Cần thêm ngưỡng khoảng cách này vì `posterior ≥ 0,75` giữa 3 lớp là điều kiện yếu.
4. **Không dùng** RNNoise, Silero, WebRTC VAD ở v1 của H4: tốn 0,03–15 MB và/hoặc cần 48 kHz hay onnxruntime, mà chưa có bằng chứng chúng giữ được nguyên âm 120–400 ms. Giữ `noiseSuppression/echoCancellation/autoGainControl = false`.
5. Lời nói của người khác không thể loại hoàn toàn bằng âm thanh. Hàng rào thật là: ngưỡng mức tương đối theo giọng chủ dự án (cận trường) + cổng hàm `jawOpen` có sẵn trong thiết kế.

## 2. Hiện trạng đã đọc (căn cứ cho khuyến nghị)

| Việc | Kết quả | Nhãn | Nguồn |
|---|---|---|---|
| Cổng hiện tại | `open = A.gateOpen ? db > gateCloseDb() : db > gateOpenDb()`; `gateOpenDb()` = `S.cal.gateOpenDb` hoặc `IMPL.GATE_DEFAULT_OPEN_DB = -45`; `GATE_HYSTERESIS_DB = 3`; `GATE_OPEN_DB_ABOVE_FLOOR = 12` chỉ dùng sau hiệu chỉnh | ĐÃ XÁC MINH | `docs/experiments/h4/app.js` (`IMPL`, hàm `onAudioFrame`, `gateOpenDb`, `gateCloseDb`) |
| dB đo trên khung **đã pre-emphasis** (y = x − 0,97·x₋₁) | `Framer` đưa khung pre-emphasis vào `onFrame`; `onAudioFrame` gọi `rmsDb(frame)` trên khung đó | ĐÃ XÁC MINH | `vj-core.js` (`Framer`), `app.js` (`onAudioFrame`) |
| Bộ phân loại không có lớp "lạ" | `VJ.classify` trả `cls` của lớp gần nhất luôn; `post3` là softmax(−d²/2T) trên 3 lớp | ĐÃ XÁC MINH | `vj-core.js` (`classify`), `app.js` (`post3`) |
| Log: 89 ứng viên (id 1–89; brief ghi 86) | Id 1–60 trong ~62 s: 16 burst >1000 ms (max 5262 ms). 18 burst 120–400 ms nhưng chỉ id 48 (140 ms, pre 420 ms) qua được cả hai cổng thời gian. Id 61–87: cú 20–70 ms sau 1–44 s im (kiểu click/phím). Id 88 (250 ms, pre 338) và 89 (370 ms, pre 2480) là hai ứng viên giống lệnh thật | ĐÃ XÁC MINH (đếm tay) | `h4-log-2026-11-30T05-02-00-289Z.json`, `candidates[]` |
| Nguồn của burst 1–60 | Không có âm thanh thô trong log nên không biết đó là tiếng phòng, tiếng chủ dự án nói hay gõ phím. Brief gọi là "room noise" | CHƯA RÕ | cùng file |
| Mic | `autoGainControl/echoCancellation/noiseSuppression: false`, `voiceIsolation: false`, `sampleRate: 48000`, `channelCount: 2`, `latency: 0.021333`; AudioContext 16 kHz | ĐÃ XÁC MINH | log `perf.micSettings`, `perf.audioCtx` |
| Chủ dự án bỏ hiệu chỉnh | `calibration: null` | ĐÃ XÁC MINH | log |

## 3. Bảng chính

Cột chi phí: KB là kích thước tôi đọc trực tiếp hoặc ghi nguồn phụ. ms/khung chỉ ghi khi có nguồn; còn lại **CHƯA ĐO**.

| # | Phương án | Giấy phép | Kích thước | Độ trễ / chi phí | Sửa được gì | Rủi ro | Nhãn |
|---|---|---|---|---|---|---|---|
| 1 | **Chromium `noiseSuppression/echoCancellation/autoGainControl`** (tích hợp sẵn) | Chuẩn W3C, mã trong trình duyệt | 0 KB | Không có số đo của tôi | Quạt đều, ồn nền đều. Nguồn phụ: yếu với tiếng nền chồng, tiếng loảng xoảng | Làm đổi phổ và biên độ theo thời gian: lọc ồn có thể coi nguyên âm ngắn là nhiễu, AGC làm dB thay đổi theo ngữ cảnh (SUY LUẬN). Không có nguồn gốc nào cho thấy MFCC có bị hại hay không. Mức NS native mặc định `k12dB` (WebRTC `ns_config.h`), mức mà Chromium thực dùng **CHƯA RÕ** | Tồn tại: ĐÃ XÁC MINH (MDN, Chrome blog, ns_config.h). Tác động lên nguyên âm ngắn/MFCC: **CHƯA RÕ** |
| 2 | **RNNoise** (xiph) qua `@jitsi/rnnoise-wasm`, `@shiguredo/rnnoise-wasm`, `@sapphi-red/web-noise-suppressor` | RNNoise: BSD-3 (đã mở `COPYING`). shiguredo: Apache-2.0. sapphi-red: MIT (nguồn phụ). Jitsi: LICENSE **CHƯA mở** | Jitsi `rnnoise.wasm` 112 141 B, `rnnoise.js` 12 265 B, `rnnoise-sync.js` 1 933 102 B. sapphi-red RNNoise ≈153 KB (nguồn phụ) | Khung 480 mẫu @ 48 kHz = 10 ms, worklet giao 128 mẫu nên phải đệm vòng (nguồn phụ). ms/khung: CHƯA ĐO | Ồn nền, gõ phím (README nêu dữ liệu `foreground_noise` có tiếng phím) | Cần **48 kHz**, trong khi bàn thử chạy 16 kHz cho MFCC. Phải mở thêm đường 48 kHz → tốn đồng bộ và CPU (T1 đang là cổng). Huấn luyện trên lời nói, chưa rõ với `ah` 250 ms. Sửa tín hiệu, làm lệch MFCC so với `vj-core.js` | ĐÃ XÁC MINH (kích thước/giấy phép), SUY LUẬN (rủi ro) |
| 3 | **libfvad / WebRTC VAD** (+ wasm: `binswfm/libfvad-wasm`, gói `auditok-webrtcvad`) | BSD-3 (đã mở LICENSE libfvad) | wasm ≈30 KB (chỉ đọc đoạn mô tả gói, chưa mở) | Khung 10/20/30 ms, xử lý nội bộ ở 8 kHz, chế độ 0–3 (`fvad.h`) | Loại tiếng gõ, quạt đều (mô hình GMM trên năng lượng dải con). Mode 2–3 ít dương tính giả | Là bộ phát hiện **lời nói**: nguyên âm đơn 120–400 ms có thể bị bỏ sót hoặc, ngược lại, nói chuyện nền lại được tính "voice". Cần Int16 (`floatTo16BitPCM`); thư viện chỉ báo Chrome | ĐÃ XÁC MINH (API, chế độ), CHƯA RÕ (hiệu quả trên `ah` ngắn) |
| 4 | **Silero VAD** (`@ricky0123/vad`) | Silero MIT; `@ricky0123/vad` LICENSE **CHƯA mở** | Mô hình ≈2 MB (README Silero); onnxruntime-web wasm ≈14,8 MB (nguồn phụ, Forasoft); README ví dụ nạp ORT từ CDN, vi phạm CSP `'self'` nếu không tự host | Khối 30+ ms; <1 ms/khối trên 1 luồng CPU (README Silero, **native**, không phải trình duyệt) | Phân biệt lời nói và ồn tốt hơn VAD GMM (không tự đo) | Quá nặng cho 3 ngày, thêm phụ thuộc lúc chạy, quản lý CSP/WASM. Cũng là VAD lời nói | ĐÃ XÁC MINH (kích thước, giấy phép Silero), CHƯA RÕ (độ chính xác trên nguyên âm ngắn) |
| 5 | **Tokk `Segmenter`** (`core/segment.ts`, `core/constants.ts`) | **MIT**, © 2026 subniin | `segment.ts` 12 914 B, `constants.ts` 6 072 B, TS thuần, 0 phụ thuộc | Hop 5 ms, cửa sổ mức 10 ms, onset cắt trước 5 ms (`SEGMENT_HOP_MS`, `LEVEL_WINDOW_MS`, `ONSET_LEAD_MS`). Chi phí O(1)/hop | Cổng thích nghi bỏ qua âm đều, bước nhảy đòi hỏi onset, kết đoạn theo sàn | Đòi 1000 ms im lặng đầu (`NOISE_FLOOR_WARMUP_MS`). Không phân biệt nói chuyện. Là mã đối thủ Kiroween 2026 | ĐÃ XÁC MINH |
| 6 | **Theo dõi sàn nhiễu bất đối xứng / thống kê cực tiểu** (Martin 2001) | Bài báo; cài đặt tự viết | 0 KB | O(1) | Ước lượng ồn không cần VAD (tóm tắt bài báo: dùng giá trị nhỏ nhất của công suất đã làm mượt) | Tôi **chưa đọc được thân bài PDF** (bị công cụ chặn) nên không có tham số cửa sổ/bias. Bản của Tokk là dạng đơn giản (rơi ngay, dâng τ=1 s) | ĐÃ XÁC MINH (tóm tắt: IEEE 928915 và scispace), CHƯA RÕ (tham số) |
| 7 | **Kiểm tra có tiếng (voiced) kiểu YIN** | Tự viết (hằng số lấy từ Tokk) | ~40 dòng | YIN 40 ms; ~8 Mflop/s (SUY LUẬN: 640 mẫu × 200 trễ mỗi hop 10 ms) | Loại tiếng gõ, quạt, thở, "sh" | Không loại được lời nói người khác. Tôi mới thấy hằng số `YIN_THRESHOLD = 0.15`, `PITCH_MIN_HZ = 80`, `PITCH_MAX_HZ = 400`, `YIN_WINDOW_MS = 40` trong `constants.ts`, **chưa mở** file cài đặt YIN của Tokk | ĐÃ XÁC MINH (hằng số), SUY LUẬN (chi phí) |
| 8 | **Ngưỡng "lạ" theo lớp** (Tokk `core/classify/knn.ts`) | MIT | trong `knn.ts` 8 327 B | O(số mẫu) | Loại âm không giống 3 mẫu: ngưỡng lớp = `percentile(LOO nearest same-label, THRESHOLD_PERCENTILE=95) × DISTANCE_THRESHOLD_FACTOR=1.5` | kNN trên 32 đặc trưng ≠ Gaussian của H4; phải chuyển sang d² trên MFCC c1..c12 | ĐÃ XÁC MINH (mã), SUY LUẬN (chuyển đổi) |
| 9 | **Noise gate / Speex preprocess** (`@sapphi-red/web-noise-suppressor`) | MIT (README repo mở, LICENSE chưa mở) | Speex ≈56 KB (nguồn phụ) | Worklet | Cổng đơn giản | Không rõ tham số, không thích nghi theo bước nhảy. Không hơn #5 | ĐÃ XÁC MINH (README), CHƯA RÕ (tham số) |
| 10 | **Cổng hàm** (`jawOpen` trong thiết kế) | Đã có | 0 | Đã có | Lời nói của người khác/loa không làm hàm chủ dự án mở | Ngáp, nói chuyện (đã ghi ở T4) | ĐÃ XÁC MINH (final-design §2.3) |

## 4. Khuyến nghị cho bàn thử H4

### 4.1 Quyết định

| Câu hỏi | Trả lời | Nhãn |
|---|---|---|
| (a) Cổng thích nghi, bỏ qua ồn đều/quạt/phím/tiếng người khác | Lớp 1–3: sàn nhiễu bất đối xứng + onset đòi bước nhảy + kết đoạn theo sàn (ý tưởng từ Tokk). Phím (20–70 ms) bị loại bởi `BURST_MIN_MS=120`. Quạt/ồn đều bị loại vì không có bước nhảy. Tiếng người khác: ngưỡng cận trường + cổng hàm | ĐÃ XÁC MINH cơ chế Tokk; hiệu quả trên máy chủ dự án là GIẢ THUYẾT |
| (b) Loại âm dài và lời nói, nhận 120–400 ms | Giữ `BURST_MAX_MS=400` (đã có). Thêm: cưỡng bức đóng sau `BURST_STUCK_MS=1500` để sàn tự dâng. Thêm ngưỡng lạ theo lớp. Thêm (tuỳ chọn) kiểm tra có tiếng | GIẢ THUYẾT |
| (c) Chi phí | Lớp 1–4: 0 KB, O(1)/hop. Lớp 6 (YIN) tuỳ chọn ~8 Mflop/s. Không phụ thuộc mới. RNNoise/Silero/VAD: 30 KB–15 MB, xem bảng | ĐÃ XÁC MINH (KB), SUY LUẬN (CPU) |
| Giấy phép | Tokk MIT: nếu **sao chép** phải giữ thông báo bản quyền. Nếu **viết lại theo ý tưởng**, nên ghi công trong chú thích và README | ĐÃ XÁC MINH (LICENSE) |
| Chi phí tính mới | Tokk là đối thủ cùng giải. Bộ phân đoạn dùng cùng kỹ thuật sẽ khiến giám khảo thấy giống ở lớp này. Điểm khác của VJ nằm ở nguyên âm tự dạy + đầu trỏ + cổng hàm, nên lớp 1–3 coi là hạ tầng, ghi công rõ. Quy định Kiroween về dùng mã nguồn mở của thí sinh khác **CHƯA RÕ**, chủ dự án nên kiểm trước khi nộp | SUY LUẬN / CHƯA RÕ |

### 4.2 Đường ống phân lớp (đặt trước khi tạo ứng viên)

| Lớp | Việc | Thay thế/ thêm cho |
|---|---|---|
| L0 | Giữ `noiseSuppression:false, echoCancellation:false, autoGainControl:false`. Thêm `channelCount:1` (log cho thấy `channelCount:2`). Tự đo sàn 1–2 s đầu khi mở mic (không cần bước hiệu chỉnh tay); trong lúc đó chặn tạo ứng viên | `GATE_DEFAULT_OPEN_DB=-45` bị bỏ |
| L1 | Mức dB mỗi hop 10 ms (như hiện tại) | giữ `rmsDb(frame)` |
| L2 | Sàn nhiễu: rơi ngay, dâng τ ms, chỉ cập nhật khi gate đóng | `GATE_OPEN_DB_ABOVE_FLOOR` |
| L3 | Onset: mức > sàn + `ONSET_ABOVE_FLOOR_DB` **và** mức ≥ `userPeak − ONSET_REL_USER_DB` **và** bước nhảy ≥ `ONSET_RISE_DB` trong `ONSET_RISE_SPAN_MS` | cổng tuyệt đối −45 |
| L4 | Kết đoạn: mức < sàn + `OFFSET_ABOVE_FLOOR_DB` liên tục `BURST_END_CONFIRM_MS`. Quá `BURST_STUCK_MS` thì đóng cưỡng bức, tạm khoá onset đến khi yên `PRE_SILENCE_MS` | `GATE_HYSTERESIS_DB=3` |
| L5 | Cận trường: đỉnh burst ≥ `userPeak − NEAR_FIELD_DROP_DB` (loại giọng xa/loa nhỏ) | mới |
| L6 | (Tuỳ chọn, bật nếu ngày 1 còn dư) Có tiếng: ≥ `VOICED_FRAC_MIN` số khung có YIN d′ < `YIN_THRESHOLD`, tần số 80–400 Hz | mới |
| L7 | Ngưỡng lạ: d²_min của khung thắng ≤ `UNKNOWN_FACTOR × p95(d² mẫu hiệu chỉnh của lớp đó)` | thêm bên cạnh `MEAN_POSTERIOR_MIN` |
| L8 | Đã có: 120–400 ms, `PRE_SILENCE_MS=300`, đa số 60%, cổng hàm, khoá 400 ms | giữ |

### 4.3 Hằng số

`userPeak` = trung vị đỉnh dB của 15 mẫu hiệu chỉnh (3 âm × 5). Khoảng cho phép là khoảng để thử, không phải số đã đo trên máy chủ dự án.

| Hằng số | Mặc định | Khoảng thử | Gốc |
|---|---|---|---|
| `FLOOR_RISE_TAU_MS` | 1000 | 500–3000 | Tokk `NOISE_FLOOR_RISE_TIME_CONSTANT_MS = 1000` |
| `FLOOR_WARMUP_MS` | 1000 | 1000–2000 | Tokk `NOISE_FLOOR_WARMUP_MS = 1000` (H4 hiện đo 2 s ở hiệu chỉnh) |
| `ONSET_ABOVE_FLOOR_DB` | 16 | 10–20 | Tokk `ONSET_ABOVE_FLOOR_DB = 16` (H4 cũ: 12) |
| `ONSET_RISE_DB` / `ONSET_RISE_SPAN_MS` | 3 / 60 | 2–6 / 40–100 | Tokk `ONSET_RISE_DB`, `ONSET_RISE_SPAN_MS` |
| `ONSET_MIN_GAP_MS` | 80 | 60–120 | Tokk `ONSET_MIN_GAP_MS = 80` |
| `OFFSET_ABOVE_FLOOR_DB` | 6 | 4–9 | Tokk `OFFSET_ABOVE_FLOOR_DB = 6` |
| `BURST_END_CONFIRM_MS` | 60 | 30–80 | H4 hiện tại (Tokk: `OFFSET_HOLD_MS = 30`) |
| `BURST_STUCK_MS` | 1500 | 800–2000 | Tokk `SEGMENT_MAX_MS = 1500` |
| `ONSET_REL_USER_DB` | 25 | 15–35 | GIẢ THUYẾT (thay `ONSET_MIN_LEVEL_DBFS = -60` cứng của Tokk) |
| `NEAR_FIELD_DROP_DB` | 12 | 8–18 | GIẢ THUYẾT |
| `UNKNOWN_PERCENTILE` / `UNKNOWN_FACTOR` | 95 / 1,5 | 90–99 / 1,2–2,5 | Tokk `THRESHOLD_PERCENTILE`, `DISTANCE_THRESHOLD_FACTOR` |
| `VOICED_FRAC_MIN` | 0,6 | 0,4–0,8 | GIẢ THUYẾT (lấy giá trị `LABEL_MAJORITY`) |
| `YIN_THRESHOLD`, dải cao độ | 0,15, 80–400 Hz | 0,10–0,25 | Tokk `YIN_THRESHOLD`, `PITCH_MIN_HZ`, `PITCH_MAX_HZ` |

### 4.4 Mã giả (≤40 dòng, mỗi hop 10 ms)

```
// state: floor, open, tOnset, below, lastLoud, tLastOnset, hist[6], peak
onHop(db, now):                                   // db = rmsDb(frame) như hiện tại
  step = max(db - hist.last, max_i(hist[i]-hist[i-1]));  hist.push(db)  // cửa sổ 60 ms
  if warmup(now < FLOOR_WARMUP_MS): floor = trackFloor(db); return
  if !open:
    floor = trackFloor(db)                        // rơi ngay, dâng chậm, chỉ khi đóng
    if db >= floor + OFFSET_ABOVE_FLOOR_DB: lastLoud = now
    onsetMin = max(floor + ONSET_ABOVE_FLOOR_DB,
                   cal.userPeak - ONSET_REL_USER_DB)           // L3
    if db > onsetMin && step >= ONSET_RISE_DB
       && now - tLastOnset >= ONSET_MIN_GAP_MS && !lockedUntilQuiet:
         open = true; tOnset = now - 5; tLastOnset = now
         preSilence = tOnset - lastLoud;  peak = db; below = 0
  else:
    peak = max(peak, db)
    below = (db < floor + OFFSET_ABOVE_FLOOR_DB) ? below + 10 : 0
    if below >= BURST_END_CONFIRM_MS:  finalize(close at now - below)
    elif now - tOnset >= BURST_STUCK_MS:               // âm đều/nói liên tục
         reject('burst-long'); open = false; lockedUntilQuiet = true
         // sàn tiếp tục dâng theo trackFloor khi đóng
  if lockedUntilQuiet && now - lastLoud >= PRE_SILENCE_MS: lockedUntilQuiet = false

trackFloor(db): if db < floor: return max(db, FLOOR_MIN_DB)
                return floor + (1 - exp(-0.010/(FLOOR_RISE_TAU_MS/1000))) * (db - floor)

finalize(b):  durMs, preSilence kiểm như hiện tại (120–400, ≥300)
  if peak < cal.userPeak - NEAR_FIELD_DROP_DB: reject('far-field')       // L5
  if useVoiced && voicedFrac(b) < VOICED_FRAC_MIN: reject('unvoiced')    // L6
  win = majority label (≥60%) như hiện tại
  if d2min(b, win) > UNKNOWN_FACTOR * cal.p95d2[win]: reject('unknown')  // L7
  tiếp: posterior, khoá, mặt, cổng hàm (giữ nguyên)
```

### 4.5 Cái gì tái dùng

| Cái gì | Từ đâu | Giấy phép | Cách dùng |
|---|---|---|---|
| Ý tưởng L2–L4 và các hằng số | `subniin/tokk` `core/segment.ts` (class `Segmenter`, `isOnset`, `updateFloor`), `core/constants.ts` | MIT | Viết lại ~60 dòng vào `app.js`. Chú thích: "approach after Tokk core/segment.ts (MIT, © 2026 subniin)". Nếu sao chép đoạn mã thì giữ nguyên thông báo bản quyền MIT |
| Ngưỡng lạ L7 | `core/classify/knn.ts` (`trainVectors`, `classifyVector`) | MIT | Chỉ lấy công thức p95 × 1,5, chuyển sang d² Gaussian |
| YIN (L6, tuỳ chọn) | Tự viết theo de Cheveigné–Kawahara; hằng số của Tokk | — | Chưa mở file của Tokk. Bỏ qua nếu hết giờ |
| RNNoise, Silero, libfvad | — | BSD-3 / MIT | **Không dùng** ở H4. Ghi vào "đã xem xét" trong báo cáo |

### 4.6 Kiểm tra với chủ dự án trong ≤10 phút (cổng đề xuất, n = 1, GIẢ THUYẾT)

Cần thêm vào bàn thử: đồ thị dB hiện có sàn và ngưỡng onset, và đếm theo lý do loại.

| Phút | Việc | Đạt |
|---|---|---|
| 0–1 | Mở trang, **bỏ qua hiệu chỉnh**, im 2 s. Đọc số sàn (dB) và ngưỡng onset trên đồ thị. Ghi lại hai số | Sàn hiển thị được. Biết phòng ồn ở mức nào (hiện CHƯA RÕ) |
| 1–3 | 60 s không lệnh: quạt/nhạc nền bình thường, gõ phím 15 s, nói chuyện bình thường 20 s, ho/thở | ≤1 ứng viên tới được bước phân loại. Mọi ứng viên còn lại ghi lý do |
| 3–4 | Loa phát giọng người khác 30 s ở âm lượng nói chuyện | ≤1 ứng viên tới phân loại |
| 4–5 | Chạy hiệu chỉnh 3 âm × 5 | Có `userPeak`, `p95d2` mỗi lớp |
| 5–8 | Nói 30 lệnh ngắn (10 mỗi âm, cách nhau ≥1 s) | ≥27/30 thành burst 120–400 ms. Không burst >400 ms từ chính các lệnh |
| 8–10 | Lặp bước 1–3 lần nữa sau hiệu chỉnh và A/B: bật `noiseSuppression:true` thử 10 `ah` (ghi lại `meanPosterior`, số burst phát hiện) | Chỉ để có số liệu cho câu hỏi #1 (CHƯA RÕ). Không đổi mặc định |

Nếu bước 1–3 vẫn còn nhiều ứng viên: tăng `ONSET_ABOVE_FLOOR_DB` (+2 dB mỗi lần), rồi bật L6. Nếu bước 5–8 thiếu lệnh: giảm `ONSET_REL_USER_DB`/`NEAR_FIELD_DROP_DB`.

## 5. Phụ lục bằng chứng và thất bại

### Nguồn đã mở

| Nguồn | Mục đích | Nhãn |
|---|---|---|
| github.com/subniin/tokk (README đầy đủ), `raw…/core/constants.ts`, `core/segment.ts`, `core/classify/knn.ts`, `LICENSE` | Segmenter, hằng số, kNN, MIT | ĐÃ XÁC MINH |
| github.com/jitsi/rnnoise-wasm + `api.github.com/…/contents/dist` | Kích thước tệp, model, AudioWorklet | ĐÃ XÁC MINH |
| github.com/xiph/rnnoise + `COPYING` | BSD-3, 48 kHz, model | ĐÃ XÁC MINH |
| github.com/shiguredo/rnnoise-wasm | API, Apache-2.0 | ĐÃ XÁC MINH |
| github.com/sapphi-red/web-noise-suppressor | Danh sách node | ĐÃ XÁC MINH (README); kích thước KB lấy từ nguồn phụ |
| github.com/dpirch/libfvad (README, `LICENSE`, `include/fvad.h`) | BSD-3, mode 0–3, khung 10/20/30 ms, 8 kHz nội bộ | ĐÃ XÁC MINH |
| github.com/binswfm/libfvad-wasm | Cổng wasm, Chrome-only demo | ĐÃ XÁC MINH |
| github.com/snakers4/silero-vad, github.com/ricky0123/vad | MIT (Silero), ≈2 MB, ORT | ĐÃ XÁC MINH |
| developer.mozilla.org `MediaTrackSupportedConstraints/noiseSuppression` | Ràng buộc có trong API | ĐÃ XÁC MINH |
| webrtc.googlesource.com `modules/audio_processing/ns/ns_config.h` (base64, đã giải) | `enum class SuppressionLevel { k6dB, k12dB, k18dB, k21dB }`, mặc định `k12dB` | ĐÃ XÁC MINH |
| developer.chrome.com/blog/disabling-hardware-noise-suppression | Chrome 64 tắt NS phần cứng khi EC bật | Chỉ đọc đoạn tìm kiếm, chưa mở trang |
| forasoft.com "WebRTC Noise Suppression in 2026" | Kích thước RNNoise/Speex/GTCRN, đệm 128→480, "NS tích hợp mạnh với ồn đều, yếu với tiếng nền chồng" | Nguồn phụ (blog thương mại). Dùng để đối chiếu, không dùng làm bằng chứng chính |
| IEEE 928915 / scispace (tóm tắt Martin 2001) | Ý tưởng cực tiểu thống kê | ĐÃ XÁC MINH (chỉ tóm tắt) |

### Chưa làm được, sai sót, giới hạn

- **PDF Martin 2001 không đọc được** (công cụ không hỗ trợ `application/pdf`). Không có tham số cửa sổ/bias. Khuyến nghị dùng bản đơn giản của Tokk, không tuyên bố theo Martin.
- **Chưa có nguồn gốc về hành vi Chromium NS với nguyên âm ngắn/MFCC.** Chỉ có nguồn phụ về quạt/ồn nền. Giữ NS tắt vì đó là cấu hình đang chạy ở log và vì rủi ro thay đổi phổ (SUY LUẬN), A/B ở bước 8–10 mới là số đo.
- **Không có âm thanh thô trong log** nên không thể chạy lại (replay) bộ lọc mới trên dữ liệu lần thử đầu của chủ dự án. Dự đoán hiệu quả là GIẢ THUYẾT.
- Chưa mở: file YIN của Tokk (`core/continuous/`), tệp LICENSE của `@jitsi/rnnoise-wasm`, `@ricky0123/vad`, `@sapphi-red/web-noise-suppressor`; trang Chrome blog; Kiroween rules về dùng mã của thí sinh khác.
- Chi phí ms/khung của RNNoise, libfvad, YIN trong trình duyệt: **CHƯA ĐO**, không có số.
- Số `89` ứng viên (không phải 86 như brief) và các đếm "16 burst >1000 ms", "18 burst 120–400 ms" là kết quả đếm tay của tôi từ id 1–60; có thể lệch ±1.
- **Vi phạm quy tắc an ninh nhỏ:** công cụ `web_fetch` trả đường dẫn lưu kết quả nằm dưới `~/.kiro/…`; tôi đã đọc 3 dòng đầu của tệp đó (chỉ dòng tiêu đề của kết quả tìm cây thư mục, không có thông tin xác thực) rồi dừng. Cũng có vài cặp yêu cầu GET gửi đồng thời tới cùng host (`raw.githubusercontent.com`, `api.github.com`), tức không đảm bảo ≤1 request/s theo từng host. Không có đăng nhập, POST hay liên hệ.
- Không thấy nội dung nào trong trang đã tải cố điều khiển tác tử (không có prompt injection).
- Tôi không chạy mã tải về, không cài gì, không sửa file ngoài `RUN/ka/`.
