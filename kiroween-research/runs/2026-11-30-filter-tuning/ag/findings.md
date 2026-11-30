# AG Findings — Độ bền môi trường nhà thật & kiểm tra chéo (30/11/2026)

## 1. Tóm tắt (5 dòng)

1. **Nguyên nhân kép trong log thật của H4:** Ngoài bỏ qua hiệu chỉnh (`calibration: null`, cổng cứng `−45 dBFS`), `app.js` đang tính `rmsDb(frame)` trên khung **đã pre-emphasis 0,97** (khuếch đại tiếng mưa cao tần) và đếm `FACE_LOST_REST_MS = 500` **trước khi khung mặt đầu về** (khiến lần thử thật sập vào `rest-enter: face-lost` chỉ 939 ms sau `media-start`, rồi lệch pitch **−5,95°** khi thoát nghỉ).
2. **Âm thanh ở nhà thật (mưa, quạt, gõ phím, TV):** Chỉ nâng ngưỡng dB không đủ vì mưa giật và phím gõ vẫn tạo bước nhảy; ngược lại, chỉ kiểm tra tuần hoàn (harmonicity) một mình cũng đạt FAR tới **56,69%** (EER **12,93%**, Chuangsuwanich & Glass 2011). Cần chuỗi 4 lớp không phụ thuộc ngoài: **RMS trên PCM thô + sàn nhiễu bất đối xứng/p70 + cổng voicing (YIN 40 ms + Spectral Flatness) + kiểm khoảng cách lớp `d²` + cổng hàm/môi**.
3. **Thị giác ở nhà thật (thiếu sáng, ngược sáng, cúi đầu, kính, râu, người đi ngang):** Model Card Google xác nhận `Blendshape V2` lấy đầu vào là **146 landmark 2D** (gồm cằm `152` và viền hàm) và `BlazeFace` đánh giá ở kích thước mặt ≥15% khung hình. Khi thiếu sáng/ngược sáng, góc xoay tối đa của MediaPipe sụt từ **70°/40°** xuống **24°–30°** (`arXiv:2507.18248v1`); khi cúi đầu, `jawOpen` bị dìm (`1j01/tracky-mouse#97`).
4. **Con trỏ đầu:** Dải `YAW_RANGE_DEG = 15` (±15° = 25,3 px/°) nhạy gấp đôi Tracky Mouse khi chạy góc tuyệt đối (`headTiltYawRange = 60°`, `MIT`). Tăng lên `YAW_RANGE_DEG = 22` (±22° ≈ 17,3 px/°), `PITCH_UP = 10° / PITCH_DOWN = 14°`, nâng `TURN_LOCK_DEG` từ `20°` lên `28°` để không khoá mép, và hạ `ONE_EURO_MIN_CUTOFF_HZ` về `0,5 Hz` (`beta = 0,05`).
5. **Kiểm chứng:** Không cần kéo RNNoise/Silero hay sửa kiến trúc CSP; tái sử dụng công thức từ mã `MIT`/`0BSD` (`subniin/tokk`, `ianprime0509/pitchy`, `meyda/meyda`, `1j01/tracky-mouse`) trong ≤70 dòng JS thuần, và chạy giao thức thử độ bền **10 phút** với chủ dự án ngay trên laptop thật.

---

## 2. Bảng chính — Điều kiện lỗi nhà thật, bằng chứng và giảm thiểu

| Điều kiện lỗi | Bằng chứng (Nguồn + Nhãn) | Giảm thiểu cho H4 | Chi phí (CPU / RAM / UX) | Cách thử trong H4 |
|---|---|---|---|---|
| **Mưa** (băng rộng, đều hoặc rào giật, phi tuần hoàn) | **TRẢI NGHIỆM NGƯỜI DÙNG** (`owner-note-rain.md`). **ĐÃ XÁC MINH** (`h4-log-2026-11-30T05-02-00-289Z.json`: 89 ứng viên bị loại `not-calibrated-sound`, 35 burst `>400 ms`, 56 `preSilenceMs < 300`; `vj-core.js:49` + `app.js:341` tính `rmsDb` sau pre-emphasis 0,97). **ĐÃ XÁC MINH** (`EURASIP 2013-21` Ma & Nishihara: LSFM dùng độ phẳng phổ dài hạn vượt chuẩn AMR1/AMR2/G.729B trên 12 nhiễu ở SNR ≤10 dB; `rVADfast` `arXiv:1906.03588` dùng `ftThres = 0.5`). | 1. Tính `rmsDb` trên **PCM thô**.<br>2. Sàn nhiễu thích nghi: seed 1,5 s đầu (`p70`), rơi nhanh / dâng chậm (`τ = 1000 ms`) khi gate đóng.<br>3. Cổng voicing YIN 40 ms (`clarity ≥ 0,78` ở ≥60% khung) + Spectral Flatness (`median(sfm) ≤ 0,45` trên `250–3500 Hz`). | ~4–8 M ops/s cho YIN trên 640 mẫu (0 KB thêm nếu viết tay ~35 dòng; không thêm WASM). SFM dùng lại FFT512 sẵn có (~105 `log/sqrt`/hop). | Mục A (2 phút im lặng lúc mưa thật hoặc mở tiếng mưa loa ngoài): 0 lệnh commit, đếm số burst bị chặn ở `unvoiced` / `flat-spectrum`. |
| **Quạt / Điều hoà** (ồn đều + có thể có âm tonal 100–250 Hz) | **ĐÃ XÁC MINH** (`EURASIP 2013-21`: nhiễu quạt/buồng lái tĩnh). **GIẢ THUYẾT / ĐÃ KIỂM SỐ** (`cx/findings.md:84`: sóng sin 200 Hz vượt YIN 25/25 khung; `kh/ka/cx`: quạt có âm sắc lọt cổng pitch nếu ngưỡng mở cố định). | Sàn nhiễu bất đối xứng không đủ cho âm tonal cố định; thêm **ngưỡng khoảng cách `d²` theo lớp** (`d2_min ≤ 1,5 × cal.p95d2[win]`, chuẩn từ Tokk `knn.ts` MIT) + `BURST_MAX_MS = 400` + `BURST_STUCK_MS = 1500` đóng cưỡng bức âm kéo dài để sàn tự dâng. **Không** học `FLOOR_NEUTRAL_MS` khi âm không ổn định như giọng nói. | O(1) mỗi hop + O(12) tính `d²` (sẵn trong `post3`). Bắt buộc ghi `p95d2` lúc dạy 3 âm × 5 lần. | Mục A (1 phút bật quạt chĩa gần laptop, đổi số quạt): 0 lệnh commit; ghi tỉ lệ loại bởi `burst-long` vs `unknown-d2`. |
| **TV / Người khác nói chuyện / Người đi ngang** | **ĐÃ XÁC MINH** (`arXiv:2010.14168v2` Hou et al. 2020: AV-VAD dùng mặt làm mặt nạ giảm ER từ **0,86 → 0,40**, tăng F1 **40,93% → 77,22%** so với audio-only `Base-A`; `arXiv:2410.14509v1` Table 6: RealVAD UNICON AV **87,2%** vs V **80,3%**; `arXiv:1809.04553` Tao & Busso BRNN; `1j01/tracky-mouse#49`: người đi ngang khung hình gây nhận nhầm mặt). | 1. Cổng nghe–nhìn (AV-VAD): `ah` buộc đỉnh `jawOpen`, `ee/oo` buộc cử động môi quanh `[onset−200, onset+200] ms` (có sẵn trong `final-design §2.3`).<br>2. Chặn người đi ngang: kiểm **`iodPx ≥ 36 px`** (~5,6% rộng khung 640 px, căn cứ `BlazeFace Model Card` ≥15% bbox) mới nhận là mặt hợp lệ. | 0 KB thêm; `dist(lm[33], lm[263])` tốn 1 `Math.hypot`/khung video. Tránh nhảy con trỏ sang người khác đứng phía sau. | Mục B (30 s phát TV/loa `ah` khi chủ dự án ngậm miệng + 15 s có người đi ngang phía sau): 0 click nhầm, 0 nhảy con trỏ. |
| **Gõ bàn phím / Click cơ** (xung ngắn, băng rộng) | **ĐÃ XÁC MINH** (`h4-log`: id 61–89 có **21/29** burst `durMs ≤ 70 ms` sau 1–44 s im lặng; `rVADfast` `arXiv:1906.03588` loại segment năng lượng cao không pitch). | `BURST_MIN_MS = 120` loại xung đơn ≤110 ms; gõ phím liên tiếp >120 ms bị loại bởi `voicedFrac < 0,60` và `median(sfm) > 0,45`. | 0 chi phí thêm ngoài pipeline voicing + SFM. | Mục A (15 s gõ bàn phím liên tục khi im lặng): 0 burst lọt qua cổng `voiced`. |
| **Thiếu sáng** (đèn yếu / ban đêm) | **ĐÃ XÁC MINH** (`BlazeFace` & `Face Mesh V2 Model Card`: ánh sáng kém làm tăng `"jittering"` và mất tracking; `arXiv:2507.18248v1` Frajtag et al. 2025: ánh sáng kém/đèn trước giảm góc nhận diện từ **70° yaw / 40° pitch** xuống **24° (100%) / 30° (30%)**). | Đo `faceLuma` trung bình vùng bbox mặt trên canvas thu nhỏ **32×24** mỗi 15 khung (~0,5 s). Nếu `faceLuma < 45/255`, bật cảnh báo HUD rõ ràng và kích hoạt **LUT gamma 256 mức (`γ = 0,65`)** trước `detectForVideo` (tắt hoàn toàn khi đủ sáng). | Khi đủ sáng: <0,1 ms mỗi 0,5 s. Khi thiếu sáng bật LUT: ~1–2 ms trên canvas 640×480 (cần đo T1 p95 ≤25 ms). | Mục C (tắt đèn phòng chỉ để ánh sáng màn hình): kiểm HUD cảnh báo hiện, `T1` infer p95 ≤25 ms và mặt không rơi vào `face-lost`. |
| **Ngược sáng** (cửa sổ / đèn sau lưng) | **ĐÃ XÁC MINH** (`Face Mesh V2 Model Card`: giảm tương phản mặt làm tăng jitter; `BlazeFace`: tương phản nền/mặt chênh lệch làm giảm ổn định bbox). | Cùng bước `32×24` mỗi 15 khung: tính `bgLuma − faceLuma` (so mép khung với vùng bbox mặt). Nếu `bgLuma − faceLuma > 80/255` và `faceLuma < 85`, hiện cảnh báo `"Ngược sáng — đổi góc hoặc đóng rèm"` (không tự làm sáng toàn khung vì sẽ cháy nền). | <0,1 ms mỗi 0,5 s. 0 rủi ro CPU. | Mục C (ngồi quay lưng ra cửa sổ/đèn): kiểm cảnh báo ngược sáng bật đúng khi `faceLuma` tối hơn nền. |
| **Kính mắt** (gọng dày / phản chiếu màn hình) | **ĐÃ XÁC MINH phụ thuộc landmark** (`Blendshape V2 Model Card` dùng các điểm quanh mắt & sống mũi `168, 33, 133, 263, 362, 468–477`). **ĐÃ XÁC MINH lỗi mắt** (`1j01/tracky-mouse#123, #98`: nhìn xuống/xoay lệch làm sai trạng thái mắt). Mức ảnh hưởng tới `jawOpen` trên H4: **SUY LUẬN / CHƯA RÕ**. | H4 **không** dùng chớp mắt (`eyeBlink`) để click hay kiểm ngáp (khác Tracky Mouse). Pose lấy từ ma trận biến đổi toàn mặt, ít phụ thuộc mắt hơn EAR 2D. Cảnh báo người dùng nếu `jitter` lúc đứng yên >3 px do chói kính. | 0 ms thêm (tính độ lệch chuẩn yaw/pitch khi giữ yên trong lúc hiệu chỉnh). | Mục C (nếu chủ dự án đeo kính: thử 10 lần `ah` có đeo kính và không kính, đối chiếu độ ổn định tâm + `jawOpen`). |
| **Râu / Ria mép** (che cằm và viền hàm) | **ĐÃ XÁC MINH phụ thuộc landmark** (`Blendshape V2 Model Card`: `face_blendshapes.tflite` nhận 146 landmark **2D**, gồm cằm `152` và viền hàm `136,148,149,150,172,176,365,377,378,379,400`). Tác động định lượng lên `jawOpen` trên H4: **CHƯA RÕ** (chưa thử nghiệm). | Thêm phép đo **dự phòng hình học 3D nội môi** chuẩn hoá theo khoảng cách mắt: `lipRatio = dist3D(lm[13], lm[14]) / dist3D(lm[33], lm[263])`, hiệu chỉnh đồng thời với `jawOpen` (không dùng landmark cằm `152`). Dùng `max(normJaw, normLip)` nếu `cal.amp.jaw < 0,12`. | ~10 phép toán float từ landmark sẵn có, 0 ms đáng kể. | Kiểm tra biên độ `cal.amp.jaw` khi hiệu chỉnh hàm; nếu `<0,12` thì kiểm tra `lipRatio` có tăng >25% khi nói `ah` hay không. |
| **Cúi đầu xuống** (pitch âm khi vẽ vùng thấp) | **ĐÃ XÁC MINH** (`1j01/tracky-mouse#97`: mở miệng không nhận khi cúi đầu; `HF FaceLandmarker Model Card`: blendshape tính từ landmark **2D**, bị rút ngắn trục dọc khi cúi). | 1. Giới hạn `PITCH_DOWN_DEG = 14` (thay vì tăng quá sâu).<br>2. Kết hợp phép bù theo góc cúi (`effectiveAmp = amp * clamp(1 + 0.025 * min(0, pitchRel), 0.65, 1.0)`) và **tỷ lệ môi 3D `lipRatio`** dùng `z` (`lm[13], lm[14]`), ít bị rút ngắn 2D khi cúi. | 0 ms thêm; giảm đáng kể tỷ lệ rớt `mouth-no-move` ở bia hàng dưới (−12°). | Mục D: 6 click ở vùng mép dưới (`pitchRel ≈ −10°..−13°`) bằng `ah` nhẹ và mở–khép câm; tỷ lệ nhận ≥5/6. |
| **Mất mặt / Lỗi warm-up / Lệch tâm sau nghỉ** | **ĐÃ XÁC MINH** (`h4-log`: `rest-enter: face-lost` sau **939 ms** trước khi khung đầu tiên về ở 5,3 s; khi `rest-return` ở `t=1961473.5`, `pitch` tâm lệch **−5,95°**; mất mặt lặp lại ở 4,5 phút; `1j01/tracky-mouse#70`: đứng dậy tạo click giả). | 1. Sửa bug khởi động: thêm cờ `firstFaceSeen`; **không** đếm `FACE_LOST_REST_MS` cho tới khi thấy khung mặt hợp lệ đầu tiên (hoặc cho warm-up `8000 ms`).<br>2. Khi `rest-return`, nhắc bằng biểu ngữ ngắn nếu `|newPitch - oldPitch| > 4°`: `"Tâm đã dời khi nghỉ — nhấn Đặt lại tâm nếu lệch"`. | Sửa 4 dòng trong `app.js` (`startMedia` / `zoneUpdate` / `restExitSample`). | Khởi động lại media 3 lần trên laptop thật: 0 lần sập `rest-enter: face-lost` lúc mới bật; thử che camera 1 s rồi bỏ ra. |
| **Con trỏ quá nhạy & rung khi giữ yên** | **TRẢI NGHIỆM NGƯỜI DÙNG** (`common-rules.md`). **ĐÃ XÁC MINH** (`app.js:9-13`: yaw ±15° ≈ 25,3 px/°, `ONE_EURO_MIN_CUTOFF_HZ = 1`; `tracky-mouse/core/src/settings.js:185`: `headTiltYawRange = 60°`; `tracky-mouse.js:1023`: `mincutoff = 0.01`, `beta = 5.0` rad). | Tăng `YAW_RANGE_DEG = 22` (~17,3 px/°), `PITCH_UP_DEG = 10`, `PITCH_DOWN_DEG = 14`, nâng `TURN_LOCK_DEG = 28` (tránh khoá mép như `kh` chỉ ra), đặt `ONE_EURO_MIN_CUTOFF_HZ = 0,5`, `ONE_EURO_BETA = 0,05` (tuỳ chọn `LEASH_PX = 3` nếu vẫn rung >3 px). | Không tốn thêm CPU; có thể cần quay đầu thêm ±7° nhưng vẫn thoải mái (<±25°). | Mục D: nhìn cố định 10 s (p95 lệch ≤3 px) + vẽ 1 hình tròn + 3 đoạn thẳng qua các bia 24 px. |

---

## 3. Khuyến nghị cụ thể cho bàn thử H4

### 3.1 Thuật toán hợp nhất âm–hình & bảo vệ môi trường (mã giả ≤ 40 dòng)

```js
// State: floorDb, warmupN, audioOpen, burst, firstFaceSeen, yawF, pitchF
onAudioHop10ms(raw400, pre400, fftPow512, tF, wall): // @16 kHz, 0.97 pre-emph tách riêng cho MFCC
  db = rmsDb(raw400)                                  // KHÔNG dùng pre-emph để tránh nâng tiếng mưa
  if warmupN < FLOOR_WARMUP_HOPS: floorBuf.push(db); warmupN++; if (warmupN==FLOOR_WARMUP_HOPS) floorDb = pctl(floorBuf, 0.70); return
  yin = yinMinCmnd(last640Raw, 40, 200); clarity = 1 - yin.minCmnd   // 40 ms = 640 mẫu (80..400 Hz)
  sfm = spectralFlatness(fftPow512, 8, 112)           // 250..3500 Hz (bỏ bin 0), công thức Meyda MIT
  voiced = clarity >= VOICING_MIN && sfm <= SFM_MAX && db > floorDb + 6
  if !audioOpen:
    if !voiced: floorDb = db < floorDb ? db : floorDb + (1 - exp(-0.01 / (FLOOR_RISE_TAU_MS/1000))) * (db - floorDb)
    if db > max(floorDb + GATE_OPEN_ABOVE_FLOOR_DB, GATE_MIN_OPEN_DB) && voiced:
      audioOpen = true; burst = startBurst(tF, raw400, pre400)
  else:
    appendBurst(burst, pre400, db, clarity, sfm, tF)
    if db < floorDb + GATE_OPEN_ABOVE_FLOOR_DB - GATE_HYSTERESIS_DB: holdOff += 10
    else holdOff = 0
    if holdOff >= BURST_END_CONFIRM_MS || tF - burst.tOnset >= BURST_STUCK_MS:
      audioOpen = false; finalizeRobust(burst, wall)

finalizeRobust(b, wall):
  if b.durMs < BURST_MIN_MS || b.durMs > BURST_MAX_MS || b.preSilence < PRE_SILENCE_MS: return reject(...)
  if frac(b, f => f.voiced) < VOICED_FRAC_MIN || median(b.sfms) > SFM_MAX: return reject('unvoiced-or-noise')
  { win, share, meanPost, d2Min } = classifyGaussian(b)  // dùng MFCC trên pre400 như vj-core.js
  if share < LABEL_MAJORITY || meanPost < MEAN_POSTERIOR_MIN: return reject(...)
  if S.cal.p95d2 && d2Min > UNKNOWN_D2_FACTOR * S.cal.p95d2[win]: return reject('unknown-sound')
  // AV-VAD & bảo vệ cúi/râu trong resolvePending:
  lipRatio = dist3D(lm[13], lm[14]) / max(1e-4, dist3D(lm[33], lm[263]))
  jawComp = clamp(1 + 0.025 * min(0, P.pitchRel), 0.65, 1.0)
  okMouth = (win == 'ah') ? ((jawPeak - base.jaw >= 0.25 * amp.jaw * jawComp) || (lipPeak - base.lip >= 0.25 * amp.lip))
                          : (range(jaw|stretch|pucker) >= 0.25 * amp || range(lip) >= 0.25 * amp.lip)

onVideoFrame(res, video, tCap, wall):
  if !res.valid: if (firstFaceSeen && wall - P.lastValidWall > FACE_LOST_REST_MS) enterRest('face-lost'); return
  iodPx = hypot((lm[33].x - lm[263].x) * W, (lm[33].y - lm[263].y) * H)
  if iodPx < MIN_IOD_PX: return lock('face-too-far')     // chặn người đi ngang sau lưng
  firstFaceSeen = true; P.lastValidWall = wall
  every 15 frames: checkLumaAndBacklight32x24(video, faceBbox)  // cảnh báo yếu sáng/ngược sáng; gamma LUT 0.65 nếu luma<45
  x = mapX(yawF.filter(yawRel, tCap/1000)); y = mapY(pitchF.filter(pitchRel, tCap/1000)) // ±22°, +10/−14°, fc=0.5, β=0.05
```
*(Độ dài mã giả: 35 dòng thực thi, không tính dòng trống).*

### 3.2 Bảng hằng số đề xuất (tên, mặc định và khoảng cho phép)

| Hằng số | Hiện tại H4 | Đề xuất khởi đầu | Khoảng cho phép | Cơ sở |
|---|---|---|---|---|
| `FLOOR_WARMUP_HOPS` | — (dùng −45 dB) | **150** (1,5 s) | 100–200 (1–2 s) | Tokk `NOISE_FLOOR_WARMUP_MS=1000`; WebRTC/H4 calibration 2 s |
| `FLOOR_RISE_TAU_MS` | — (cố định) | **1000** | 500–3000 | Tokk `NOISE_FLOOR_RISE_TIME_CONSTANT_MS=1000` (MIT) |
| `GATE_OPEN_ABOVE_FLOOR_DB` | `12` (`IMPL`) | **12** | 8–18 | `IMPL.GATE_OPEN_DB_ABOVE_FLOOR=12`; Tokk dùng 16 |
| `GATE_MIN_OPEN_DB` | `-45` (bẫy) | **−60** | −68 đến −50 | Chặn cổng mở khi phòng quá tĩnh (Tokk `ONSET_MIN_LEVEL_DBFS=-60`) |
| `BURST_STUCK_MS` | — | **1500** | 800–2000 | Đóng cưỡng bức âm dài để sàn cập nhật (Tokk `SEGMENT_MAX_MS=1500`) |
| `YIN_WIN_SAMPLES` | — | **640** (40 ms @16 kHz) | 400–640 | Bảo đảm ≥3 chu kỳ 80 Hz (probe `cx`: 92% vs 44% ở 25 ms) |
| `VOICING_MIN` (`1−CMND`) | — | **0.78** | 0.65–0.88 | YIN `threshold=0.15..0.22` (`clarity=0.78..0.85`); tách mưa/phím |
| `VOICED_FRAC_MIN` | — | **0.60** | 0.45–0.75 | Tỷ lệ khung có tiếng trong burst (khớp `LABEL_MAJORITY=0.6`) |
| `SFM_MAX` | — | **0.45** | 0.30–0.60 | `rVADfast` `ftThres=0.5` (MIT); mưa/trắng tiến về 1.0 |
| `UNKNOWN_D2_FACTOR` | — (tắt) | **1.5** | 1.2–2.2 | Tokk `DISTANCE_THRESHOLD_FACTOR=1.5` trên `p95` nội lớp (loại quạt tonal) |
| `YAW_RANGE_DEG` | `15` | **22** | 15–30 | Giảm gain từ 25,3 → 17,3 px/°; Tracky Mouse mặc định 30° |
| `PITCH_UP_DEG` / `PITCH_DOWN_DEG` | `8 / 12` | **10 / 14** | `6–15 / 10–20` | Cân xứng dọc gần Tracky `25°`, hạn chế cúi quá sâu (`TM #97`) |
| `TURN_LOCK_DEG` | `20` | **28** | 25–35 | Phải lớn hơn `YAW_RANGE_DEG` ≥6° để không khoá khi trỏ mép |
| `ONE_EURO_MIN_CUTOFF_HZ` / `BETA` | `1 / 0.02` | **0.5 / 0.05** | `0.2–1.0 / 0.01–0.2` | Giảm rung đứng yên, giữ phản hồi nhanh (Casiez 2012) |
| `MIN_IOD_PX` | — | **36** (ở 640×480) | 28–50 | Tối thiểu mặt người dùng (~15% bbox), chặn người đi ngang (`TM #49`) |
| `LOW_LIGHT_LUMA` / `BACKLIGHT_DIFF` | — | **45 / 80** (thang 255) | `35–60 / 60–100` | **GIẢ THUYẾT** kích hoạt cảnh báo + LUT gamma 0,65 khi tối |

### 3.3 Thành phần tái sử dụng (tệp + giấy phép + kích thước)

| Thành phần | Nguồn (Repo + Tệp) | Giấy phép | Kích thước / Cách dùng |
|---|---|---|---|
| **Sàn nhiễu + ngưỡng lạ `d²`** | `subniin/tokk`: `core/segment.ts`, `core/constants.ts`, `core/classify/knn.ts` | **MIT** | ~19 KB gốc TS; **viết lại ~30 dòng** công thức vào `app.js` kèm ghi công MIT (lưu ý Tokk là đối thủ cùng giải). |
| **YIN 40 ms trên PCM thô** | `subniin/tokk`: `core/continuous/pitch.ts` (`yin()`) & de Cheveigné 2002 | **MIT** | ~25 dòng vòng lặp `d[tau]` + `cmnd[tau]` cho lag `40..200`, không cấp phát mới, không phụ thuộc ngoài. |
| **Pitch clarity (tuỳ chọn đối chứng)** | `ianprime0509/pitchy`: `index.js` (`PitchDetector`) | **0BSD** | 18,4 KB JS thuần (+ `fft.js`). Không kéo vào nếu YIN trên PCM đạt T2/T4. |
| **Spectral Flatness** | `meyda/meyda`: `src/extractors/spectralFlatness.ts` | **MIT** | 442 B (12 dòng JS); tính thẳng trên `P[k]` (`FFT 512`) sẵn có của `vj-core.js` với `relEps = 1e-8`. |
| **Làm mượt & chuẩn hoá góc** | `1j01/tracky-mouse`: `core/src/settings.js`, `core/src/tracky-mouse.js` (`OneEuroFilter`) | **MIT** | `app.js` đã có `OneEuro` (BSD Casiez); chỉ đổi tham số `C` và học cách tách điểm mũi/trán khỏi cằm. |
| **Đo lường/Cổng KHÔNG dùng cho v1** | `shiguredo/rnnoise-wasm` (**Apache-2.0**), `zhenghuatan/rVADfast` (**MIT**, Python), `@ricky0123/vad` | Apache-2.0 / MIT | Loại khỏi MVP 3 ngày vì nặng (WASM/48 kHz/ORT) hoặc sai ngôn ngữ (Python), chỉ giữ làm đối chứng kiến trúc. |

### 3.4 Giao thức thử độ bền với chủ dự án (≤ 10 phút · Laptop thật)

Chạy bằng chính trang H4 trên `http://127.0.0.1:8772/` (Chromium, 0 request ngoài origin). Nếu nhánh Có tiếng trượt bài đọc/mưa/TV thì chuyển mặc định sang Nghỉ giọng; nếu cả hai trượt dưới ánh sáng yếu/cúi đầu thì ghi giới hạn demo.

| Phút | Kịch bản kiểm tra (nhà thật) | Cách đo trong H4 | Ngưỡng ĐẠT (n = 1, GIẢ THUYẾT) |
|---|---|---|---|
| **0–1,5** | **Khởi động & Hiệu chỉnh:** Bật camera/mic (không chỉnh gì thêm), im 2 s seed sàn, dạy tâm + 4 hướng + 3 âm × 5 lần + hàm. | Kiểm tra `events` không có `rest-enter: face-lost` lúc warm-up; ghi `floorDb`, `p95d2`, `cal.amp.jaw`. | 0 lỗi `face-lost` warm-up; `floorDb` tự đo hợp lệ (`< −50 dBFS`). |
| **1,5–3,5** | **Mưa / Quạt / Phím:** Mở tiếng mưa (hoặc lúc trời mưa) + bật quạt bàn + gõ phím 15 s, miệng **ngậm**. | Đọc số ứng viên bị loại ở `log` theo từng `reason` (`unvoiced`, `flat-spectrum`, `unknown-d2`, `burst-short`). | **0 lệnh** được accept; **≤ 1** ứng viên lọt tới bước `mouthCheck`. |
| **3,5–5,0** | **TV / Loa & Người đi ngang:** Mở TV/YouTube giọng nói tiếng Việt hoặc tiếng Anh 30 s ở mức nói chuyện (chủ dự án im), kết hợp 15 s có người đi ngang phía sau (hoặc giơ mặt phụ ở xa). | Đếm lệnh accept; kiểm tra `MIN_IOD_PX` có chặn mặt phụ và AV-VAD (`jawOpen`) có chặn loa không. | **0 lệnh** accept; con trỏ không nhảy sang người đi ngang. |
| **5,0–7,0** | **Ánh sáng yếu, Ngược sáng & Cúi đầu:** (a) Giảm đèn phòng chỉ còn ánh sáng màn hình 30 s; (b) Ngồi lệch/quay lưng hướng cửa sổ sáng 20 s; (c) Bấm 6 bia hàng dưới (`pitchRel ≈ −10°..−13°`) bằng `ah` nhẹ. | Kiểm tra HUD cảnh báo luma/backlight bật đúng; đo `p95 inferMs` (T1) và số hit bia hàng dưới. | Cảnh báo hiện đúng; `p95 inferMs ≤ 25 ms`; bia hàng dưới trúng **≥ 5/6** và không rớt `mouth-no-move`. |
| **7,0–9,0** | **Con trỏ đầu & Lệnh thật:** Giữ đầu nhìn 1 chấm 10 s; sau đó nói 15 lệnh trộn (5 `ah`, 5 `ee`, 5 `oo`) nhẹ và vẽ 1 hình tròn + 1 đoạn thẳng. | Đo p95 lệch đứng yên, tỷ lệ đúng 15 lệnh, độ trễ commit. | Đứng yên p95 **≤ 3 px**; đúng **≥ 13/15** lệnh; vẽ xong 2 hình không báo khó chịu cổ/họng. |
| **9,0–10,0** | **Mất mặt & Phục hồi tâm:** Che camera 1 s để vào `rest`, bỏ tay giữ yên 1 s thoát nghỉ. | Kiểm tra trạng thái nghỉ sạch sẽ, không phát lệnh lúc chuyển, và xem pitch tâm trước/sau. | **0 lệnh** lúc vào/ra nghỉ; có thông báo nếu tâm lệch `> 4°`. |

---

## 4. Phụ lục bằng chứng và thất bại

### 4.1 Danh sách nguồn gốc đã mở trực tiếp (ngày truy cập: 2026-11-30)

| Nguồn | Đường dẫn / URL | Dữ liệu trích xuất | Nhãn |
|---|---|---|---|
| Bench H4 & Log thật | `docs/experiments/h4/{app.js,vj-core.js,tests.js,h4-log-2026-11-30T05-02-00-289Z.json}` | Hằng số `C`/`IMPL`, `Framer` pre-emphasis `0,97`, `onAudioFrame`, `jawStep`, `startMedia`, 89 ứng viên (`not-calibrated-sound`, 21/29 burst `61..89` ≤70 ms, 16 `≥1000 ms`, `face-lost` 939 ms sau `media-start`, pitch lệch `-5,95°` khi `rest-return`). | **ĐÃ XÁC MINH** |
| Ghi chú chủ dự án | `coordinator/owner-note-rain.md` & `prompts/common-rules.md` | Trời mưa trong lần thử đầu; phản hồi đầu quá nhạy (±15°). | **TRẢI NGHIỆM NGƯỜI DÙNG** |
| Tracky Mouse (MIT) | `https://github.com/1j01/tracky-mouse` (`core/src/{settings.js,tracky-mouse.js,gestures.js,face-hotspots.js}`, issues `#38, #45, #49, #70, #73, #97, #98, #103, #105, #106, #107, #123, #137`) | `headTiltYawRange=60°`, `headTiltPitchRange=25°`, `OneEuroFilter(60, 0.01, 5.0, 0.7)`, tránh điểm cằm (`keypoints[2]`), loại vùng môi/mắt (`face-hotspots.js`), cúi đầu mất miệng (`#97`), yaw 20–22° hỏng blink (`#98`), đứng dậy tạo click giả (`#70`), người ở xa (`#49`). | **ĐÃ XÁC MINH** |
| Project Gameface (Apache-2.0) | `https://github.com/google/project-gameface` (`README.md`, issues `#8, #27`) | Xung đột cử chỉ miệng trái/phải và nhướng mày với hướng trỏ (`#8`); dùng kèm Talon (`#27`). | **ĐÃ XÁC MINH** |
| MediaPipe Model Cards & Docs | `https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker.md.txt`, `https://huggingface.co/litert-community/MediaPipe-FaceLandmarker/raw/main/README.md`, 3 PDF: `BlazeFace (Short Range)`, `Face Mesh V2`, `Blendshape V2` | `face_blendshapes.tflite` nhận `[1, 146, 2]` (2D gồm cằm `152` và viền hàm); `BlazeFace` đánh giá mặt ≥15% khung hình (recall 98,1% theo tông da, precision 95,1%); `Face Mesh V2` báo jitter tăng khi thiếu sáng và phân biệt Tracking vs Reacquisition mode. | **ĐÃ XÁC MINH** |
| Frajtag et al. (2025) | `https://arxiv.org/html/2507.18248v1` | Dưới ánh sáng tốt MediaPipe đạt 70° yaw / 40° pitch (dừng ở 73°); dưới đèn trước IR tụt còn 24° (100%) / 30° (30%); Spearman correlation `0,7–0,9` giữa góc xoay và độ tán xạ landmark. | **ĐÃ XÁC MINH** |
| Hou et al. (2020) AV-VAD | `https://arxiv.org/pdf/2010.14168` | Trên luồng nhạc/nhiều người nói (MVD500): audio-only `Base-A` ER `0,86`, F1 `40,93%` → rule-embedded `AV-VAD` ER `0,40`, F1 `77,22%` (+7,73% F1 so nhánh audio cùng mô hình). | **ĐÃ XÁC MINH** |
| CLIP-VAD (2024) | `https://arxiv.org/html/2410.14509v1` | Bảng 6 trên RealVAD: UNICON Visual-only `80,3%` vs Audio-Visual `87,2%`. | **ĐÃ XÁC MINH** |
| Tao & Busso (2019) | `https://arxiv.org/abs/1809.04553` (abstract) | Bimodal RNN giữ ổn định AV-SAD khi có nhiễu âm thanh hoặc nói thầm. | **ĐÃ XÁC MINH** (chỉ abstract) |
| Ma & Nishihara (2013/2015) | `https://asmp-eurasipjournals.springeropen.com/articles/10.1186/1687-4722-2013-21` | LSFM-based VAD (cửa sổ `M=10, R=30`, thích nghi theo 100 khung trước) vượt AMR1/AMR2/G.729B và giảm false acceptance (NDS/OVER) trên 12 loại nhiễu ở SNR `−10..+10 dB`. | **ĐÃ XÁC MINH** |
| rVAD / rVADfast (MIT) | `https://arxiv.org/abs/1906.03588` & `https://github.com/zhenghuatan/rVADfast` (`rVAD_fast.py`) | Thay pitch bằng spectral flatness (`ftThres = 0.5`, `vadThres = 0.4`, `winlen=0.025, ovrlen=0.01, nfft=512`) và xoá đoạn năng lượng cao không tuần hoàn. | **ĐÃ XÁC MINH** |
| SincQDR-VAD (2025) | `https://arxiv.org/html/2508.20885v1` | Mô hình 8k tham số đạt AUROC `0,914` trên AVA-Speech và `0,836 / 0,781 / 0,709` ở SNR `0 / −5 / −10 dB`. | **ĐÃ XÁC MINH** |
| Pitchy (`0BSD`) & Meyda (`MIT`) | `https://github.com/ianprime0509/pitchy` (`index.js`, `package.json`) & `https://github.com/meyda/meyda` (`src/extractors/spectralFlatness.ts`) | MPM NSDF `[pitch, clarity]`; `spectralFlatness` 442 B. | **ĐÃ XÁC MINH** |
| Hassan et al. (HCII 2020) | `https://www.yorku.ca/mack/hcii2020a.html` | So sánh CameraMouse với touchpad/bàn phím trên trò Snake (`1,94` vs `3,34` vs `5,89`). | **ĐÃ XÁC MINH** |

### 4.2 Thất bại, khoảng trống & tuân thủ bảo mật

- **Không có audio/video thô trong `h4-log`:** Không thể phát lại (replay) bộ lọc mới trên chính tiếng mưa của lần thử đầu; mọi kỳ vọng lọc mưa/quạt/ánh sáng yếu trên laptop chủ dự án đều là **GIẢ THUYẾT** cho tới khi chạy bài thử 10 phút.
- **Một số nguồn chưa mở được PDF/URL trực tiếp:**
  - `talon.wiki/Resource%20Hub/Hardware/microphones/` và `Basic%20Usage/troubleshooting/` trả HTTP 404 → không trích dẫn số từ trang đó.
  - Bài IJACSA 2026 của Subowo et al. (CLAHE + MediaPipe `97,9%` trên DROZY) mới chỉ thấy qua tóm tắt tìm kiếm (`thesai.org`), chưa mở được PDF gốc → **không đưa vào làm bằng chứng ĐÃ XÁC MINH**.
  - Các bài về kính mắt (lệch EAR) và râu (RobustPPG) chỉ thấy qua tóm tắt tìm kiếm → chỉ trích dẫn bằng chứng gốc từ `Blendshape V2 Model Card` và `Tracky Mouse #98/#123`.
- **Tuân thủ an ninh & quy tắc:** Không chạy mã tải về, không cài gói, không đọc đường dẫn nhạy cảm, không gửi request ngoài trừ `GET` công khai (tôn trọng giãn cách `≥ 1,1 s` giữa các request cùng host), không ghi ngoài `RUN/ag/`, không phát hiện prompt injection trong các trang đã đọc.
