# CX · Tách tiếng có cao độ khỏi nền mưa trong H4 · 30/11/2026

1. **ĐÃ XÁC MINH:** Log có 89 ứng viên giọng, 89 lần từ chối vì chưa hiệu chỉnh. Không có PCM/F0 để quy từng burst cho mưa.
2. **TRẢI NGHIỆM NGƯỜI DÙNG:** Chủ dự án báo trời mưa. Đo lại khi có mưa/quạt và khi nói nhẹ.
3. **GIẢ THUYẾT:** Dùng YIN từ Tokk (MIT) trên PCM 16 kHz, kết hợp sàn dBFS trượt và hysteresis. Giữ nguyên MFCC/Gaussian và thời gian hợp nhất của H4.
4. **SUY LUẬN:** Tính tuần hoàn giúp giảm nhiễu băng rộng. Quạt có âm sắc, loa và lời nói vẫn có thể lọt cổng âm. Dùng bằng chứng mặt theo nhãn khi chốt lệnh.
5. **CHƯA RÕ:** Ngưỡng và tải chạy song song camera cần đo. Thử mưa/quạt, đọc và 30 lệnh trong 9 phút.

## Nguồn và phương án tái dùng

Mọi URL và tệp nguồn trong báo cáo đã mở ngày **30/11/2026**, trừ nơi ghi lỗi. Kích thước là byte **mã nguồn thô**, chưa minify/gzip.

| Nguồn | Giấy phép | Thuật toán | Tham số gốc | Tái dùng trong H4 |
|---|---|---|---|---|
| **ĐÃ XÁC MINH** · Pitchy `index.js` (18.393 B) | **0BSD** theo package và LICENSE của snapshot đã mở | MPM. FFT zero-pad tới lũy thừa hai ≥2N, bình phương độ lớn, IFFT lấy tự tương quan. NSDF = 2×tích chéo / tổng năng lượng hai đoạn chồng. Chọn đỉnh dương đầu tiên đủ tỷ lệ so với đỉnh lớn nhất, nội suy parabol, xuất Hz và độ cao đỉnh đã nội suy. | `clarityThreshold=0.9` là tỷ lệ **so với đỉnh cao nhất**, không phải ngưỡng voicing tuyệt đối. `minVolumeAbsolute=0.0`. `findPitch(input,sampleRate)` không nhận giới hạn F0. `fft.js:^4.0.4`. | Đối chứng nếu YIN bỏ âm nhẹ. Nếu thử dùng thư viện gốc thì kiểm thêm clarity tuyệt đối và 80–400 Hz ở caller. Hoãn kéo FFT thứ hai hoặc thay FFT MFCC. [index.js](https://github.com/ianprime0509/pitchy/blob/d41851e038d05be4352245a4de414997b507cc53/index.js#L403) · [package](https://github.com/ianprime0509/pitchy/blob/d41851e038d05be4352245a4de414997b507cc53/package.json) · [LICENSE](https://github.com/ianprime0509/pitchy/blob/d41851e038d05be4352245a4de414997b507cc53/LICENSE) |
| **ĐÃ XÁC MINH** · Tokk `core/continuous/pitch.ts` (11.700 B) | MIT | Lọc thấp bậc 2, đổi mẫu xuống 8 kHz. YIN trên cửa sổ 40 ms, chuẩn hoá sai khác bằng trung bình tích luỹ (CMND), lấy hõm đầu dưới ngưỡng trong dải, nội suy. Hum còn kiểm năng lượng dải cao và bước nhảy F0 giữa hai hop. | `PITCH_ANALYSIS_RATE_HZ=8000`, `PITCH_LOWPASS_HZ=3400`, `YIN_WINDOW_MS=40`, `PITCH_HOP_MS=10`, `YIN_THRESHOLD=0.15`, `PITCH_MIN_HZ=80`, `PITCH_MAX_HZ=400`, `PITCH_MIN_LEVEL_DBFS=-50`, `PITCH_HIGH_BAND_MIN_HZ=1000`, `PITCH_HIGH_ENERGY_RATIO_MAX=0.2`. | Lấy vòng lặp `yin()` và đệm scratch, đổi số mẫu cho H4, xuất thêm điểm `1−CMND`. Giữ toàn phổ PCM cho nguyên âm. Các cổng chuyên cho hum có thể bỏ sót `ee`. [pitch.ts](https://github.com/subniin/tokk/blob/c8d9290f1191bd69a1d03f73bc00bfbadfe5dca3/core/continuous/pitch.ts#L197) · [constants](https://github.com/subniin/tokk/blob/c8d9290f1191bd69a1d03f73bc00bfbadfe5dca3/core/constants.ts#L75) · [MIT LICENSE](https://github.com/subniin/tokk/blob/c8d9290f1191bd69a1d03f73bc00bfbadfe5dca3/LICENSE) |
| **ĐÃ XÁC MINH** · `@audio/pitch-yin` (3.022 B) | package MIT. LICENSE repo có thêm dòng đề nghị dưới Krishnized License. | `yinInto` không cấp phát. Sai khác bình phương với cửa sổ đối sánh cố định, CMND, hõm đầu dưới ngưỡng, nội suy, rồi lọc Hz và trả `1−CMND`. | `fs=44100`, `threshold=0.15`, `minFreq/maxFreq` bỏ trống. `limit=min(N>>1, ceil(fs/minFreq)+2)` nếu giới hạn dưới được cung cấp. | Đối chứng. Với 400 mẫu ở 16 kHz, vòng tìm hõm dừng trước lag 199, còn lag 200 ứng với 80 Hz. Giới hạn tần số lọc sau chọn hõm. Tokk cho cận lag tường minh hơn. [yin.js](https://github.com/audiojs/pitch/blob/e2b8f848e21936f1e7e9761b8d3ce3cd73821c8b/packages/pitch-yin/yin.js#L22) · [package](https://github.com/audiojs/pitch/blob/e2b8f848e21936f1e7e9761b8d3ce3cd73821c8b/packages/pitch-yin/package.json#L36) · [LICENSE](https://github.com/audiojs/pitch/blob/e2b8f848e21936f1e7e9761b8d3ce3cd73821c8b/LICENSE) |
| **ĐÃ XÁC MINH** · Pitchfinder `src/detectors/yin.ts` | Header tệp GPL-3.0-or-later, ghi nguồn aubio | Sai khác bình phương, CMND, hõm dưới ngưỡng và nội suy. Cắt độ dài xuống lũy thừa hai **nhỏ hơn** kích thước input, rồi dùng một nửa để tìm lag. | `threshold=0.1`, `sampleRate=44100`, `probabilityThreshold=0.1` | Chỉ đối chiếu. 400 mẫu → 256 → 128 slot lag, hụt vùng gần 80 Hz. [yin.ts](https://github.com/peterkhayes/pitchfinder/blob/master/src/detectors/yin.ts) |
| **ĐÃ XÁC MINH** · aubio `src/pitch/{pitch,pitchyin,pitchyinfft}.c` (16.286, 4.454, 6.742 B) | GPL-3.0-or-later theo header | `yin` tìm hõm dưới tolerance, fallback hõm toàn cục, confidence = 1−CMND. `yinfft` dùng cửa sổ và trọng số phổ, kiểm hõm ứng viên, có xét bán chu kỳ ở vùng lag ngắn. Wrapper triệt đầu ra Hz khi dưới ngưỡng im. | `DEFAULT_PITCH_SILENCE=-50` dB, phương pháp `default=yinfft`, tolerance `yin=0.15`, `yinfft=0.85`, `yinfast=0.15`. | Chỉ ý tưởng. Tách phát hiện im, tìm F0 và quyết định confidence. Không đưa C/WASM hoặc mã GPL vào H4. [pitch.c](https://github.com/aubio/aubio/blob/ad5cf975aed08cc4562dd008cf9f83b12b82ffb8/src/pitch/pitch.c#L159) · [pitchyin.c](https://github.com/aubio/aubio/blob/ad5cf975aed08cc4562dd008cf9f83b12b82ffb8/src/pitch/pitchyin.c#L135) · [pitchyinfft.c](https://github.com/aubio/aubio/blob/ad5cf975aed08cc4562dd008cf9f83b12b82ffb8/src/pitch/pitchyinfft.c#L150) |
| **ĐÃ XÁC MINH** · Tokk `core/segment.ts` (12.914 B) | MIT | RMS dBFS, sàn hạ tức thì, dâng EMA khi chưa mở đoạn. Onset cần vượt sàn, vượt mức tuyệt đối, bước nhảy giữa hai hop gần đây và đủ khoảng cách. Hai mức năng lượng và hold cho offset. Tách hit kế tiếp trong cùng đoạn bằng tỷ lệ năng lượng trước/sau ứng viên re-onset. | `LEVEL_WINDOW_MS=10`, `SEGMENT_HOP_MS=5`, `NOISE_FLOOR_INITIAL_DBFS=-70`, `NOISE_FLOOR_MIN_DBFS=-90`, `NOISE_FLOOR_RISE_TIME_CONSTANT_MS=1000`, warmup `NOISE_FLOOR_WARMUP_MS=1000`, `NOISE_FLOOR_WARMUP_RISE_MS=100`. `ONSET_ABOVE_FLOOR_DB=16`, `ONSET_MIN_LEVEL_DBFS=-60`, `ONSET_RISE_DB=3`, `ONSET_RISE_SPAN_MS=60`, `ONSET_MIN_GAP_MS=80`, `ONSET_LEAD_MS=5`, `OFFSET_ABOVE_FLOOR_DB=6`, `OFFSET_HOLD_MS=30`, `SEGMENT_MAX_MS=1500`. | Lấy mô hình sàn + biên mở/đóng và warmup. Giữ onset từ YIN liên tiếp, có thể đo tiêu chí bước nhảy ở shadow. Không cắt đoạn dài thành chuỗi lệnh sửa canvas. [segment.ts](https://github.com/subniin/tokk/blob/c8d9290f1191bd69a1d03f73bc00bfbadfe5dca3/core/segment.ts#L206) · [constants](https://github.com/subniin/tokk/blob/c8d9290f1191bd69a1d03f73bc00bfbadfe5dca3/core/constants.ts#L8) |
| **ĐÃ XÁC MINH** · Tokk `core/{teach.ts,classify/knn.ts,engine.ts}` | MIT | Nền là lớp dạy bằng đoạn phát hiện và cửa sổ cố định. Chuẩn hoá theo ví dụ khác nền nếu có. kNN lấy nhãn theo số phiếu và xét ngưỡng khoảng cách per-label từ p95 hàng xóm gần nhất cùng nhãn kiểu leave-one-out. Engine có thể báo segment nhưng bỏ nhãn nền trước khi phát event. | `BACKGROUND='background'`, `BACKGROUND_WINDOW_MS=300`, `BACKGROUND_WINDOW_OVERLAP_PERCENT=50`, `BACKGROUND_MAX_EXAMPLES=200`, `KNN_K=3`, `THRESHOLD_PERCENTILE=95`, `DISTANCE_THRESHOLD_FACTOR=1.5`. | Giữ nguyên Gaussian. Chạy thử có nhãn nền thủ công để phân tích lỗi. Chỉ cân nhắc lớp nền/distance reject nếu có ứng viên lọt qua đo thực, và kiểm riêng `oo`. [teach](https://github.com/subniin/tokk/blob/c8d9290f1191bd69a1d03f73bc00bfbadfe5dca3/core/teach.ts#L181) · [kNN](https://github.com/subniin/tokk/blob/c8d9290f1191bd69a1d03f73bc00bfbadfe5dca3/core/classify/knn.ts#L137) · [engine](https://github.com/subniin/tokk/blob/c8d9290f1191bd69a1d03f73bc00bfbadfe5dca3/core/engine.ts#L120) |
| **ĐÃ XÁC MINH** · Meyda `src/extractors/spectralFlatness.ts` (442 B) | MIT | Trung bình nhân / trung bình cộng của **biên độ** phổ. Bin 0 làm tử số về 0 nếu còn bin dương, phổ toàn 0 cho NaN. | `ampSpectrum`; hàm không có epsilon, dải bin hay ngưỡng phân loại. | Tái dùng công thức. Lấy sqrt từ FFT power H4 hiện có và floor tương đối trước log. Log hỗ trợ chẩn đoán vì pre-emphasis làm thay đổi phổ. [extractor](https://github.com/meyda/meyda/blob/main/src/extractors/spectralFlatness.ts) · [LICENSE.md](https://github.com/meyda/meyda/blob/main/LICENSE.md) |
| **ĐÃ XÁC MINH** · WebRTC `QuantileNoiseEstimator::Estimate` và Martin 2001 | WebRTC BSD-style + PATENTS. Martin là bài báo | WebRTC cập nhật phân vị log theo bin, bước dương 0,25 và âm 0,75 nhân hệ số theo mật độ và tuổi. Martin theo dõi cực tiểu của PSD đã làm mượt theo dải, hiệu chỉnh bias. | WebRTC `kSimult=3`, `kLongStartupPhaseBlocks=200`, `kWidth=0.01`, mật độ ban đầu `0.3`, log-quantile ban đầu `8`. | Lấy ý tưởng phân vị, tính trên một chuỗi dBFS ở khung đã loại dấu hiệu giọng. Không kéo theo chuỗi khử nhiễu hay port C++. [Estimator](https://webrtc.googlesource.com/src/+/refs/heads/main/modules/audio_processing/ns/quantile_noise_estimator.cc) · [header](https://webrtc.googlesource.com/src/+/refs/heads/main/modules/audio_processing/ns/quantile_noise_estimator.h) · [constants](https://webrtc.googlesource.com/src/+/refs/heads/main/modules/audio_processing/ns/ns_common.h) · [Martin](https://www.iks.rwth-aachen.de/publikationen/publications-detail//martin01c/) |

## Khuyến nghị H4

**GIẢ THUYẾT.** Nhánh âm nhận PCM thô 400 mẫu mỗi 160 mẫu từ framer, cùng mốc `tF` với MFCC. Giữ buffer pre-emphasis và hệ số MFCC hiện tại. Chuyển hiệu chỉnh nền, meter và gate sang cùng thang RMS PCM thô ở biến thể thử. Ghi dB cũ riêng nếu chạy shadow. Giữ mic constraints như lượt gốc trong bài so sánh. Chỉ bật chế độ thực thi sau khi hiệu chỉnh âm/hàm theo luồng H4. Cho phép thu mẫu dạy với gate âm trước lúc sẵn sàng dùng lệnh.

| Hằng số H4 đề xuất | Mặc định · dải thử | Tác dụng |
|---|---|---|
| `VOICE_F0_MIN_HZ`, `VOICE_F0_MAX_HZ` | 80 · 70–100 Hz, 400 · 350–500 Hz | Lags nguyên `ceil(16000/maxHz)` tới `floor(16000/minHz)`, mặc định 40–200. Tính thêm lag 201 cho nội suy. |
| `YIN_OPEN_SCORE`, `YIN_CLOSE_SCORE` | 0,82 · 0,78–0,90; 0,72 · 0,65–0,77 | Mở/giữ với điểm 1−CMND, gap ít nhất 0,05. Tìm hõm riêng cho mở/giữ, với CMND <0,18/<0,28 tương ứng ở mặc định. |
| `VAD_WIN_MS`, `VAD_HOP_MS`, `VAD_ATTACK_HOPS` | 25 · 25 hoặc 40 ms; 10 ms cố định; 2 · 1–3 hop | 40 ms là thử lại cho giọng trầm, MFCC vẫn 25 ms. Chốt thời gian khung đủ điều kiện đầu tiên, thêm tối đa 10 ms xác nhận ở mặc định. |
| `FLOOR_SEED_MS`, `FLOOR_WINDOW_MS`, `FLOOR_MIN_FRAMES` | 2000 · 1500–3000 ms; 2000 · 1000–4000 ms; 100 · 60–150 khung | Lấy p70 của hai giây im hiệu chỉnh. Khi chạy dùng mẫu nền đủ điều kiện theo tuổi, giữ giá trị cũ nếu quá ít. Luôn chọn số khung nhỏ hơn số hop trong cửa sổ. |
| `FLOOR_QUANTILE`, `FLOOR_UPDATE_MS` | 0,70 · 0,50–0,90; 100 · 50–200 ms | Dùng `pctl()` hiện có. p70 cao hơn trung vị để tránh lấy các đáy quá ngắn của mưa. Loại các khung có tính tuần hoàn khi cập nhật. |
| `FLOOR_NEUTRAL_MS` | 1000 · 750–2000 ms | Với sàn đã seed và mặt đã hiệu chỉnh, cho học cả nền tonal khi camera liên tục thấy cả ba kênh trong vùng trung tính cá nhân và không có ứng viên hợp lệ. |
| `ENERGY_OPEN_DB`, `ENERGY_HYST_DB` | +8 · +6 tới +12 dB; 3 · 2–4 dB | Đóng theo sàn +5 dB ở mặc định. Đóng băng tham chiếu sau khi mở để một thay đổi nền không cắt giữa lệnh. |
| `FLATNESS_MIN_HZ`, `FLATNESS_MAX_HZ`, `FLATNESS_REL_EPS`, `FLATNESS_VETO_MAX` | 250 · 200–500 Hz; 3500 · 3000–4000 Hz; 1e−8 · 1e−10–1e−6; tắt · nếu log tách rõ, thử 0,50–0,85 | Feature chẩn đoán. Khi thử veto, chỉ chặn nếu flatness hữu hạn và vượt ngưỡng. Với FFT512, lấy bin 8–112 và biên độ `a[k]=max(sqrt(P[k]), ε×maxAmplitude)`; toàn 0 ghi null. |
| `REST_VETO_DB`, `REST_VETO_SCORE` | +4 · +3 tới +8 dB; 0,72 · 0,65–0,77 | Chỉ thử shadow veto độc lập. Khi thử trực tiếp, giữ veto H4 cũ cho tới khi vượt bài đọc Nghỉ giọng và lời nói nhẹ. |
| Hằng số `C` của H4 | `PRE_SILENCE_MS=300`, `BURST_MIN_MS=120`, `BURST_MAX_MS=400`, `BURST_END_CONFIRM_MS=60`, `LATCH_BACK_MS=100`, `LOCKOUT_MS=400`, `LABEL_MAJORITY=0.6`, `MEAN_POSTERIOR_MIN=0.75`, `MOUTH_WINDOW_{BEFORE,AFTER}_MS=200`, `MOUTH_MOVE_FRACTION=0.25` | Giữ nguyên trong phép so đầu. Cổng hàm đã có cho `ah`. `ee/oo` dùng chuyển động một trong ba kênh theo thiết kế đã chốt. |

```text
seeding: đo RMS PCM khi owner im -> pctl(dB, FLOOR_QUANTILE)
đổi mic/cấu hình: reset và seed lại; đứt hop: bỏ burst, reset attack và pre-silence
mỗi hop (PCM thô, frame pre-emphasis, tF hợp lệ):
  db = 10*log10(mean(PCM²)+1e-12)
  d[tau] = sum((PCM[i]-PCM[i+tau])²), i < N-(lagMax+1), tau=1..lagMax+1
  cmnd[tau] = tau*d[tau] / sum(d[1..tau]), tổng 0 => không F0
  mỗi mức open/close: chọn hõm đầu dưới 1-minScore trong dải như Tokk.yin
  nội suy parabol, kẹp Hz về dải nếu chỉ lệch phân số ở biên
  score theo từng mức = 1-cmnd[lagInteger] nếu có hõm, nếu không = 0
  c, flatness = MFCC và feature chẩn đoán từ FFT H4
  floorRef = burst chưa loại ? floorAtOnset : floor
  energy = db > floorRef + ENERGY_OPEN_DB - (audioOpen ? ENERGY_HYST_DB : 0)
  periodic = có F0 ở mức (audioOpen ? close : open)
  nếu bật flatness veto và flatness vượt ngưỡng: periodic=false
  đủĐiềuKiện = energy && periodic
  nếu burst đã qua mốc 60 ms và không có run đủĐiềuKiện bắt đầu trước mốc: finalize
  if đủĐiềuKiện:
    attack = audioOpen ? VAD_ATTACK_HOPS : attack+1
    khi đủ attack: mở tại tF đầu run; chuyển các frame tạm vào burst để vote
    nếu mở: append mỗi khung đủ điều kiện một lần; cập nhật lastVoicedT
    nếu burst vượt BURST_MAX_MS: đánh dấu loại; chờ cả đoạn đóng
  else:
    attack=0; audioOpen=false
    nếu burst đã qua mốc 60 ms: finalize theo lastVoicedT
  nền = không attack/burst && không có F0 theo mức close
  nền tonal = mặt trung tính liên tục >= FLOOR_NEUTRAL_MS && (không burst hoặc burst đã loại)
  nếu mic hợp lệ và (nền hoặc nền tonal): giữ (tF, db) làm mẫu nền
  loại mẫu nền cũ hơn FLOOR_WINDOW_MS; mỗi FLOOR_UPDATE_MS:
    nếu đủ FLOOR_MIN_FRAMES: floor = pctl(dB nền, FLOOR_QUANTILE)
  shadowRestVeto = db > floor + REST_VETO_DB && CMND có hõm dưới 1-REST_VETO_SCORE
finalize:
  duration = lastVoicedT - onsetT + HOP_MS
  loại nếu vi phạm im trước, thời lượng, đa số nhãn/posterior hoặc epoch
  H4 mouthCheck quanh onsetT + khoá/mặt hợp lệ/latch tại onsetT-100ms
  ah cần jawOpen; ee/oo dùng kênh miệng theo H4; nếu đạt thì commit một lần
```

Giữ `preSilence` từ mốc voice-end trước **run** mới. Cập nhật `lastVoicedT` của burst kể cả đoạn đã đánh dấu dài để một âm kéo không tự mở lại. Khi run mới bắt đầu trước mốc 60 ms, chờ tối đa thời gian attack để xác nhận nó thuộc burst cũ. Nếu đạt, nối burst và chỉ cho khung đạt điều kiện vào phiếu. Nếu run bắt đầu đúng mốc đóng hoặc muộn hơn, finalize burst cũ trước rồi xét run mới. Lấy mốc đứt hop từ tiến độ mẫu trong worklet. Nếu mất hop hoặc đổi epoch luồng, loại ứng viên đang mở. Lưu tại chỗ dB, sàn, F0, score, flatness và trạng thái gate quanh ứng viên cùng số thống kê mỗi giây. Dùng buffer giới hạn. Không lưu PCM. Giữ đường energy-veto cũ riêng khỏi `A.lastOpenT` của gate mới trong bài thử đầu. Khi đổi mic hay bật/tắt noise suppression, thu lại nền và mẫu âm của chính cấu hình đó. Vùng trung tính là cả ba kênh lệch tuyệt đối <25% biên độ thoải mái so với nền đã dạy, liền mạch bằng các mẫu camera hợp lệ, đủ mới như H4. Nhánh tonal chỉ dùng sau khi có nền và hiệu chỉnh mặt, dùng để sàn có thể theo quạt có tone khi mặt đứng yên. Nếu camera thiếu dữ liệu và sàn còn đứng yên, chủ dự án có thể seed lại 2 giây lúc im.

**SUY LUẬN · Tải.** YIN với cận cố định tốn `(lagMax+1)×(N−lagMax−1)` phép sai khác bình phương và cộng. Mặc định 39.999/hop, khoảng 4,0 triệu/s ở 100 hop/s, cộng 201 bước CMND/hop và tối đa hai lượt scan 161 lag khi dùng chung mức close với shadow veto. 40 ms tốn 88.239 cặp/hop (~8,8 triệu/s), có thêm 15 ms lịch sử đầu phiên từ cửa sổ bám mép cuối. Flatness là 105 cặp sqrt/log và một exp trên FFT sẵn có. Sàn sort tối đa 200 phần tử mỗi 100 ms mặc định, bộ nhớ O(N+lagMax+200), dùng lại buffer. Toàn bộ Pitchy thay thế dùng FFT1024 cho 400 mẫu từ quy tắc pad, O(1024 log₂1024), FFT+IFFT và quét đỉnh; giá trị thực phụ thuộc browser và allocation. Đo p95 DSP mới và nhịp audio/camera theo T1 trước khi bật chính thức.

**GIẢ THUYẾT · Biên giọng trầm.** 25 ms chỉ chứa hai chu kỳ của 80 Hz, và cửa sổ đối sánh mặc định 199 mẫu dài 12,44 ms. Probe số học độc lập, chưa chạy mã tải về. Python PRNG seed 20261130, 25 frame mỗi tổ hợp, pha sinus ngẫu nhiên và nhiễu Gaussian độc lập chuẩn RMS, 16 kHz. Tại 80 Hz và SNR 10 dB, ngưỡng 0,85 cho 11/25 khung (25 ms) và 23/25 (40 ms). Nhiễu trắng đơn độc 0/25 ở cả hai. Sinus thuần 200 Hz 25/25 ở cả hai, minh hoạ quạt có tone cũng có thể lọt. Các tỷ lệ chỉ kiểm hình học cửa sổ và thước đo tuần hoàn. Dùng log người thật để chọn giữa 25 và 40 ms.

**GIẢ THUYẾT · Kiểm chứng với chủ dự án trong 9 phút.**

| Thời gian | Thao tác | Điều kiện đạt đề xuất |
|---|---|---|
| 0–2 phút | Camera + mic thật. Im 2 s để seed, dạy ba âm như H4, hiệu chỉnh hàm. Khởi động log shadow gate gốc trên pre-emphasis. | Dữ liệu đủ, không clip, có mẫu lớp và hợp nhất. Trong bảng điều khiển biến thể thử, chuyển mốc nền >−50 dBFS từ blocker thành cảnh báo. Giữ blocker khi mic mất tín hiệu. Ghi lại mức và số lệnh giữ lại. |
| 2–4 phút | Im 60 s lúc mưa/quạt. Đổi tốc độ quạt trong im lặng nếu có, gõ phím ba lượt. Nhìn vào vùng lệnh. | 0 hành động, 0 ứng viên 120–400 ms lúc im trong đoạn mưa đều. Báo số khung mở/burst so với shadow và sàn trước/sau. |
| 4–6 phút | Đọc 60 s ở Có tiếng và 60 s ở Nghỉ giọng. Có hình thử Undo, dùng cơ chế đếm T4. | Mỗi lượt ≤1 lệnh nhầm, 0 Undo nhầm. So veto mới shadow với veto cũ trên các lần mở–khép khi đọc. Giữ veto cũ nếu shadow bỏ lọt. |
| 6–8 phút | 30 lượt trộn, 10 `ah`, 10 `ee`, 10 `oo`, mỗi lượt một âm nhẹ. Nhắc người dùng nghỉ ≥0,5 s. | ≥9/10 từng lớp, một commit/lượt, p50 ≤150 ms tính từ offset thực nếu có mốc đối chiếu. Báo offset gate riêng nếu thiếu mốc. |
| 8–9 phút | Phát loa `ah` 30 s lúc miệng đóng, xem log và nhịp. | 0 commit, p95 DSP mới ≤1 ms/hop là cổng thử, ≥98 audio frame/s và ≥24 camera result/s như T1. Nếu `oo` trượt vì lệnh nhầm, giữ Undo/Huỷ trên UI. Nếu lỗi tập trung ở 80–110 Hz và CMND, ưu tiên 40 ms cho lượt mới. |

## Phụ lục bằng chứng và lỗi

- **ĐÃ XÁC MINH:** `docs/experiments/h4/app.js` `IMPL`, `onAudioFrame`, `finalizeBurst`, `mouthCheck`, `resolvePending`, `jawStep` và `startMedia`. `docs/experiments/h4/vj-core.js` `Framer` đưa khung pre-emphasis 0,97 vào cả RMS và MFCC trong H4. `docs/experiments/h4/tests.js` `calSteps[0]` lấy p90 của 2 s im, báo lỗi nếu ≤−115 hoặc >−50 dB, và đặt gate p90 +12. H4 chưa hiệu chỉnh dùng −45 dB, hysteresis 3 dB. R3 §2 quy định hợp nhất theo nhãn và cửa sổ thời gian, không bắt buộc siết `jawOpen` cho `ee/oo`.
- **ĐÃ XÁC MINH:** Đếm `candidates.filter(x => x.src === 'voice')` trong `docs/experiments/h4/h4-log-2026-11-30T05-02-00-289Z.json`. Có 89 ứng viên, 35 dài >400 ms, 15 trong khoảng đóng 1–5 s, 2 có pre-silence đúng 10 ms, 56 có giá trị hữu hạn <300 ms. Mic 48 kHz, context 16 kHz, ba cờ xử lý đều false, `calibration:null`. Mưa do chủ dự án báo. Tỷ lệ lỗi của bộ nhận dạng sau hiệu chỉnh vẫn cần đo.
- **ĐÃ XÁC MINH:** Nền tảng thuật toán lấy từ [YIN, de Cheveigné & Kawahara 2002](https://www.ee.columbia.edu/~dpwe/e6820/papers/deChevK02-yin.pdf) §II và [MPM, McLeod & Wyvill 2005](https://quod.lib.umich.edu/cgi/p/pod/dod-idx/smarter-way-to-find-pitch.pdf?c=icmc%3Bidno%3Dbbp2372.2005.107%3Bformat%3Dpdf) §§4–5. Bài [Chuangsuwanich & Glass 2011](https://sls.csail.mit.edu/archives/root/publications/2011/Ekapol_Interspeech11.pdf), bảng 1, báo EER 12,93% và FAR 56,69% tại miss 1% với feature harmonicity trong phép đo của họ. Các số này không định lượng H4.
- **SUY LUẬN:** Nguyên âm hữu thanh hợp với phép tìm độ tuần hoàn, MFCC phân biệt hình dạng phổ. Lời nói hằng ngày chứa chính các âm hữu thanh và khẩu hình tương ứng. Bài thử đọc mới trả lời được câu hỏi `ah/ee/oo` dễ nhầm đến mức nào trên H4.
- **Lỗi truy cập đã khôi phục:** API cây GitHub của Tokk/Pitchy trả lỗi qua web viewer. Public GET tuần tự đã đọc được cây và mã raw đúng snapshot. Meyda `LICENSE` trả 404, `LICENSE.md` mở được. Không thấy nội dung chèn lệnh trong nguồn đã sử dụng. Chưa đo CPU, độ trễ hay tỷ lệ nhận lệnh trên mic/camera thật. Không chạy mã tải về và không sửa H4.
