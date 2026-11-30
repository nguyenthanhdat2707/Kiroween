# CL findings — Bài báo: gain/lọc cho con trỏ đầu và phát hiện khởi âm lệnh giọng (2026-11-30)

## 1. Tóm tắt 5 dòng
1. Đầu nhạy vì gain cao: ±15° trên 760 px ≈ 25 px/°. Nghiên cứu head-tracking (Roig-Maimó) khuyên gain 1.0 thay vì 1.5 và target lớn (≥130–176 px ở 12 px/mm, tức ~11–15 mm). Hạ gain về ±20–22° và giữ magnet cho nút là bước rẻ nhất.
2. 1€ có quy trình tune chính thức (beta=0 → chỉnh fcmin hết rung → tăng beta hết trễ). H4 đang dùng 1 Hz/0.02 chưa tune; phải tune lại **sau** khi đổi gain.
3. Lọc âm: cổng mức tuyệt đối −45 dBFS là sai hướng. Nên dùng sàn nhiễu thích nghi + **cổng voicing** (đỉnh autocorrelation chuẩn hoá trong dải F0, ngưỡng mặc định Praat 0.45) + flatness phổ. Mưa là nhiễu băng rộng, không tuần hoàn → voicing thấp.
4. Voicing một mình **không đủ** (FAR 56.69% @ miss 1% trong Chuangsuwanich & Glass 2011). Phải AND với jawOpen (AV-VAD: thêm hình ảnh giúp bền với nhiễu, Tao & Busso). Thiết kế H4 đã có jawOpen fusion → đúng hướng.
5. Log của chủ dự án: 89 ứng viên, tất cả bị loại vì `not-calibrated-sound`, và log không có mức dB/đặc trưng phổ. Phải thêm các trường này vào log trước khi kết luận về mưa.

## 2. Bảng chính

| Bài / nguồn | Bối cảnh | Con số chính | Quy tắc thiết kế cho H4 | Nhãn |
|---|---|---|---|---|
| Casiez, Roussel, Vogel, CHI 2012, 1€ Filter (trang tác giả) | Lọc tín hiệu tay/đầu tương tác | Bắt đầu beta=0, fcmin≈1 Hz; giảm fcmin để hết rung khi đứng yên (fcmin>0); tăng beta (bắt đầu 0.001/0.0001, ×/÷10) để hết trễ khi di nhanh | Tune theo đúng 2 bước, trên độ (deg). Có bản JS BSD của tác giả | ĐÃ XÁC MINH |
| Roig-Maimó et al. 2015 (trích trong IJHCS 2018) | Head-tracking camera trước, mobile | Gain 1.0 tốt hơn 1.5; target nên >176 px (1 mm ≈ 12 px) | Gain thấp hơn + target to. Nút dock ≥ ~12–15 mm thật | ĐÃ XÁC MINH (trang yorku.ca/mack/ijhcs2018.html) |
| Roig-Maimó, MacKenzie et al., IJHCS 2018 | ISO 9241-411, iPad | Throughput đầu 1.42 bps vs thiết bị 1.20 bps; ~130 px rộng là đủ chính xác | Đầu chỉ ~1/3 chuột → không đặt điểm vẽ chính xác từng px; dùng snap | ĐÃ XÁC MINH |
| Camera Mouse + ISO 9241-9 (trang tóm tắt York) | Desktop | 1.28 bps (dwell), 1.43 bps (ClickerAID), touchpad 2.10 bps | Cùng kết luận: head pointer chậm, cần trợ giúp target | Số lấy từ tóm tắt search, chưa mở bài gốc → CHƯA RÕ |
| Kytö et al., CHI 2018 "Pinpointing" | AR, head/eye pointing | Hai bước: trỏ thô → tinh chỉnh bằng đầu rồi xác nhận | Gợi ý "precision mode" 2 bước cho điểm vẽ (tuỳ chọn, không cần cho MVP) | ĐÃ XÁC MINH tên/luồng (abstract/trích dẫn); không có số |
| Chuangsuwanich & Glass, Interspeech 2011 | VAD lệnh xa, ồn ngoài trời | H = 10log10(r(τ)/(r(0)−r(τ))), autocorr chuẩn hoá theo cửa sổ Hanning, lifter 100–400 Hz. Harmonicity một mình: EER 12.93%, FAR 56.69%; kết hợp MF+Harm: EER 4.01%, FAR 7.65% | Harmonicity là **điều kiện cần**, không phải bộ phân loại duy nhất | ĐÃ XÁC MINH (PDF sls.csail.mit.edu) |
| Praat "Sound: To Pitch (ac)" (Boersma) | Ước lượng F0 bằng autocorr | Pitch floor 75 Hz, ceiling 600 Hz, **silence threshold 0.03, voicing threshold 0.45** | Dùng 0.45 làm mặc định cho đỉnh autocorr chuẩn hoá | ĐÃ XÁC MINH (fon.hum.uva.nl/praat manual) |
| Moattar & Homayounpour, EUSIPCO 2009 | VAD thời gian thực, nhiễu cộng | Khung 10 ms; E, F dominant, SFM dB; `Energy_PrimThresh`=40, `F_PrimThresh`=185 Hz, `SF_PrimThresh`=5; min từ 30 khung đầu, cập nhật min khi im; voting ≥2/3; bỏ silence run <10 khung, speech run <5 khung | Sàn = min đo được lúc im, cập nhật chỉ khi im; flatness là đặc trưng thứ hai | ĐÃ XÁC MINH (PDF eurasip.org) |
| Tao & Busso 2017/2020, AV SAD (BRNN) | 60.8 h, 105 người | AV: F1 92.7% trên tablet + ồn, chỉ thấp hơn sạch 1.0%; cải thiện tuyệt đối tới 1.2% so với DNN audio | Hình ảnh miệng giữ hiệu năng khi ồn → giữ jawOpen bắt buộc | ĐÃ XÁC MINH (arXiv 1809.04553 abstract) |

## 3. Khuyến nghị cụ thể cho bench H4

### 3.1 Con trỏ đầu
| Hằng số | Mặc định | Dải cho phép | Lý do |
|---|---|---|---|
| `YAW_RANGE_DEG` | 21 (≈18 px/°) | 15–30 | Roig-Maimó: gain thấp hơn tốt hơn; kh: Tracky Mouse 60° full-screen |
| `PITCH_UP_DEG` / `PITCH_DOWN_DEG` | 11 / 16 | giữ tỉ lệ ×1.4 với giá trị cũ | cùng gain trục dọc |
| `ONE_EURO_MIN_CUTOFF_HZ` | 1.0 rồi tune | 0.3–2 | Casiez 2012 |
| `ONE_EURO_BETA` | 0.02 rồi tune | 0.001–0.2 (×/÷10) | Casiez 2012 (đơn vị độ/s) |
| `MAGNET_PX` | 24 → 32 | 16–48 | Target trợ giúp; chưa có số bài báo cho head + magnet → SUY LUẬN |
| Snap điểm vẽ (mới, tuỳ chọn) | 12 px tới điểm đã có / lưới | 0–20 | SUY LUẬN, không có bài đo |
| Dead zone | **không thêm** | — | kh: deadzone sau gia tốc gây "jump"; 1€ fcmin thấp đã xử lý rung |

### 3.2 Cổng âm (pseudocode, khung 10 ms @48 kHz mono)
```
const FRAME=480, WIN=1920            // 10 ms hop, 40 ms window (= 3/75 Hz)
FLOOR_FALL=fast, FLOOR_RISE_TAU_MS=1000, OPEN_ABOVE_FLOOR_DB=12, MIN_LEVEL_DB=-60
F0_MIN=75, F0_MAX=400, VOICING_MIN=0.45, SFM_MAX_DB=-5 (tune), VOICED_FRAC_MIN=0.6
floor = null
on frame x (10 ms):
  db = rmsDb(x)
  if floor==null: floor=db                       // warm-up = calibration silence
  if !gateOpen: floor = db<floor ? db : floor + (db-floor)*(10/FLOOR_RISE_TAU_MS)
  w = last WIN samples, hann-windowed
  r = autocorr(w) / autocorr(hann)               // Boersma/Praat window correction
  rmax = max r[k]/r[0] for k in [sr/F0_MAX .. sr/F0_MIN]
  voiced = rmax >= VOICING_MIN && db > floor + 6
  sfm = 10*log10(geoMean(|FFT(w)|^2)/arithMean(|FFT(w)|^2))   // ~0 dB = noise
  open  = db >= max(floor+OPEN_ABOVE_FLOOR_DB, MIN_LEVEL_DB)
  close = db <  floor + OPEN_ABOVE_FLOOR_DB - GATE_HYSTERESIS_DB
  burst bookkeeping as today; per frame store {db, rmax, sfm, voiced}
on burst end:
  if voicedFrac < VOICED_FRAC_MIN -> reject('unvoiced')   // rain, fan, keyboard
  if median(sfm) > SFM_MAX_DB     -> reject('flat-spectrum')
  then existing checks: duration, pre-silence, MFCC posterior, jawOpen fusion
log per candidate: peakDb, floorDb, medRmax, voicedFrac, medSfm
```
Chi phí: autocorr 1920 mẫu × ~620 lag mỗi 10 ms ≈ 1.2 M phép nhân/khung → chấp nhận được trong AudioWorklet; nếu nặng thì decimate ×4 xuống 12 kHz (SUY LUẬN, chưa đo).

| Hằng số | Mặc định | Dải | Nguồn |
|---|---|---|---|
| `VOICING_MIN` | 0.45 | 0.35–0.6 | Praat voicing threshold |
| `F0_MIN/MAX` | 75/400 Hz | 60–500 | Praat floor 75; lifter 100–400 (Chuangsuwanich) |
| `OPEN_ABOVE_FLOOR_DB` | 12 | 8–16 | `IMPL` hiện có; Tokk dùng 16 (ka) |
| `FLOOR_RISE_TAU_MS` | 1000 | 500–3000 | Tokk (ka) |
| `VOICED_FRAC_MIN` | 0.6 | 0.4–0.8 | tái dùng `LABEL_MAJORITY` — SUY LUẬN |
| `SFM_MAX_DB` | −5 | −10…−2 | Moattar dùng SFM (ngưỡng 5 dB tương đối với min); giá trị tuyệt đối là GIẢ THUYẾT, phải đo |
| `GATE_DEFAULT_OPEN_DB` | bỏ, bắt buộc đo sàn 1 s đầu | — | Moattar: min từ 30 khung đầu |

Tái dùng: 1€ JS (BSD, Casiez, trang tác giả) — H4 đã có class tương đương. Autocorr/voicing: tự viết ~40 dòng theo công thức Boersma/Praat (Praat là GPL → chỉ đọc ý, không chép mã). Sàn nhiễu: Tokk `core/segment.ts` (MIT, theo ka). Không cần RNNoise/Silero cho MVP.

### 3.3 Kiểm tra ≤10 phút với chủ dự án
1. (2 phút) Bật hiệu chỉnh; im 3 s để đo sàn. Ghi `floorDb`.
2. (2 phút) Mưa/quạt nền, không nói 60 s: đếm ứng viên bị loại vì `unvoiced`/`flat-spectrum`. Mục tiêu: 0 lệnh được chấp nhận.
3. (2 phút) Nói `ah` nhẹ 10 lần, `ee` 5, `oo` 5: tỉ lệ qua cổng voicing ≥ 18/20. Nếu thấp → hạ `VOICING_MIN` 0.05/lần.
4. (3 phút) Con trỏ: đặt `YAW_RANGE_DEG`=21; beta=0, giữ đầu yên, hạ fcmin tới hết rung; xoay nhanh, tăng beta ×10 tới hết trễ. Ghi cặp giá trị. Thử bấm 4 nút dock và 5 điểm vẽ.
5. (1 phút) Lưu log; so `medRmax` của mưa vs `ah`.

## 4. Phụ lục bằng chứng và lỗi
- 1€ tune: https://cristal.univ-lille.fr/~casiez/1euro/ (curl 30/11). Liệt kê bản JS/TypeScript **BSD**.
- Roig-Maimó: https://yorku.ca/mack/ijhcs2018.html (curl 30/11): "gain of the head-tracking interface (1.0, 1.5) … target width should be higher than 176 px and the gain … should be 1.0"; 1.42 vs 1.20 bps. Ghi chú: gain trong bài là tỉ lệ di chuyển mặt-trong-ảnh → màn hình, không phải px/°; quy đổi sang H4 là SUY LUẬN.
- Chuangsuwanich & Glass 2011: https://sls.csail.mit.edu/archives/root/publications/2011/Ekapol_Interspeech11.pdf — Table 1.
- Praat: https://www.fon.hum.uva.nl/praat/manual/Sound__To_Pitch__ac____.html — standard values. Cửa sổ 3 chu kỳ pitch floor (40 ms) là theo hiểu biết của tôi về Praat, chưa đọc dòng đó → CHƯA RÕ.
- Moattar 2009: https://new.eurasip.org/Proceedings/Eusipco/Eusipco2009/contents/papers/1569192958.pdf — thuật toán bước 1–5, Table 1.
- Tao & Busso: https://arxiv.org/abs/1809.04553 abstract.
- Log chủ dự án: script python đếm 89 ứng viên, 54 ≤400 ms, 33 <120 ms, 16 ≥1000 ms; hợp lệ cả độ dài và pre-silence: id 48, 61, 88, 89. Trường log: `id, src, mode, tOnset, decision, reason, tOffset, durMs, preSilenceMs, nFrames, tDecision` — không có dB.
- Lỗi: PDF ComboSAD (Sadjadi & Hansen 2013, utdallas) tải về hỏng xref, không đọc được; PDF Tao 2017 và crss.utdallas không tải được. Chưa mở Casiez & Roussel 2011 (transfer functions), bubble cursor (Grossman 2005), ISO 9241-411 gốc → không trích số. Không gặp prompt injection trong các trang đã mở.
- Không chạy mã tải về, không cài đặt, chỉ ghi trong `RUN/cl/`.
