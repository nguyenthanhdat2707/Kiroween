# KA · signals (sớm) · 2026-11-30

Truy cập tất cả URL dưới đây ngày 2026-11-30.

| # | Tín hiệu | Nhãn | Nguồn |
|---|---|---|---|
| 1 | **Log của chủ dự án**: 89 ứng viên (id 1–89; brief ghi 86, log có 89 dòng). Trong ~62 s đầu (id 1–60) cổng −45 dBFS mở/đóng liên tục: 16 burst >1000 ms (tới 5262 ms), pre-silence phần lớn 70–280 ms. Chỉ 4 ứng viên (id 48, 61, 88, 89) có pre-silence ≥300 ms **và** 120–400 ms. Phần sau (id 61–87) là các cú 20–70 ms sau 1–44 s im lặng (giống click/phím, không phải nguyên âm). Mic: `noiseSuppression:false, echoCancellation:false, autoGainControl:false`, `sampleRate:48000`, `channelCount:2`, `latency:0.021333`. | **ĐÃ XÁC MINH** (tôi đếm tay từ `h4-log-2026-11-30T05-02-00-289Z.json`, trường `candidates[].durMs/preSilenceMs`) | file log |
| 2 | **Tokk có sẵn đúng cơ chế cần**: sàn nhiễu theo dõi "rơi nhanh, dâng chậm" (`NOISE_FLOOR_RISE_TIME_CONSTANT_MS = 1000`), onset = mức > sàn + `ONSET_ABOVE_FLOOR_DB = 16` **và** ≥ `ONSET_MIN_LEVEL_DBFS = -60` **và** có bước nhảy ≥ `ONSET_RISE_DB = 3` dB trong `ONSET_RISE_SPAN_MS = 60`; âm đều/dốc chậm không mở đoạn; kết đoạn khi mức < sàn + `OFFSET_ABOVE_FLOOR_DB = 6` trong `OFFSET_HOLD_MS = 30`; `SEGMENT_MAX_MS = 1500`. Giấy phép MIT, `Copyright (c) 2026 subniin`. | **ĐÃ XÁC MINH** | `core/constants.ts`, `core/segment.ts` (class `Segmenter`, `isOnset`, `updateFloor`) tại github.com/subniin/tokk, main |
| 3 | Tokk: đoạn đầu 1000 ms là hiệu chỉnh (`NOISE_FLOOR_WARMUP_MS`), âm trong đó mất. Không có VAD/giọng nói, không phân biệt tiếng người nói với tiếng gõ (README §14.1 chỉ nêu giới hạn đặc trưng; nhãn `background` do kNN học). | **ĐÃ XÁC MINH** | README tokk §6.1, §14.1; `constants.ts` |
| 4 | RNNoise (BSD) có bản wasm Jitsi: `dist/rnnoise.wasm` 112 141 B, `rnnoise.js` 12 265 B, `rnnoise-sync.js` 1 933 102 B (wasm inline base64). Đầu vào 48 kHz mono. Bản Jitsi dùng model cũ 0.1 (async) và 0.2 (sync). | **ĐÃ XÁC MINH** (API GitHub contents + README) | github.com/jitsi/rnnoise-wasm, github.com/xiph/rnnoise |
| 5 | Silero VAD qua `@ricky0123/vad` cần onnxruntime-web; trang README tải ORT từ CDN (vi phạm CSP/không-mạng của H4 trừ khi tự host). | **ĐÃ XÁC MINH** | github.com/ricky0123/vad |

## Hướng sơ bộ
Gate hiện tại đo mức tuyệt đối (−45 dBFS) nên bất kỳ tiếng nền/nói chuyện nào ≥ ngưỡng đều mở gate hàng giây. Phần đầu (A) bộ phát hiện onset kiểu Tokk (sàn thích nghi + bước nhảy) là thay thế trực tiếp, MIT, ~13 KB nguồn TS. Phần (B) loại tiếng nói/tiếng gõ cần đặc trưng phổ bổ sung (tỉ lệ năng lượng, flatness, độ ổn định cao độ), chưa cần RNNoise/Silero. Đang kiểm: hành vi Chromium `noiseSuppression`, WebRTC VAD, Martin 2001.
