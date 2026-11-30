# Spike VJ — Vocal Joystick trong trình duyệt (+ biến thể EdgeWrite)

Worker `vj` · 2026-11-29 · thư mục `RUN/spikes/vj/`

**Kết luận một dòng:** Q1 đạt **PASS (có điều kiện)** trên dữ liệu ghi âm thật công khai (Hillenbrand 1995, 93 người nói) và trên Chromium headless. Độ chính xác khung 4 lớp sau hiệu chỉnh ≥ 85%, độ trễ xử lý cỡ ms. Có 3 điều kiện: (a) dữ liệu là token /hVd/ đọc ngắn của người Mỹ, không phải giọng của user trên micro laptop; (b) tập nguyên âm tốt nhất {i, ɑ, u, ɝ} được chọn *sau khi* thấy kết quả (tập khai báo trước {i, æ, ɑ, u} cũng PASS, nhưng mong manh hơn); (c) ở tiếng ồn babble 0 dB, kết quả rơi vào vùng INCONCLUSIVE. Bài test thật 5 phút bằng giọng user (`live-test.html`) là bài quyết định. Q2: EdgeWrite điều khiển bằng nguyên âm *khả thi về kỹ thuật*, nhưng 4 hướng không vẽ được đường chéo nên 4/26 chữ (s, v, x, z) không nhập được. Tốc độ ước tính 5–11 WPM (chỉ là ước tính, không phải đo). Nó **thêm phạm vi nhiều hơn thêm giá trị** cho bản demo hackathon.

---

## 1. Câu hỏi và ngưỡng (chép từ `prompts/spike-vj.md`)

- **Q1.** Một pipeline chạy hoàn toàn trong trình duyệt có phân loại được **4 lớp nguyên âm** (4 hướng) từ các khung âm thanh ngắn, sau **≤ 30 s hiệu chỉnh mỗi người**, đủ chính xác và đủ nhanh không?
  - **PASS** nếu độ chính xác khung 4 lớp **≥ 85%** trên audio giữ lại (held-out) sau hiệu chỉnh theo người nói, **và** độ trễ pipeline (khung âm vào → lớp ra, trong trình duyệt) **≤ 100 ms**. **KILL** nếu độ chính xác **< 70%**. 70–85% = **INCONCLUSIVE**.
- **Q2 (biến thể).** Vocal Joystick + EdgeWrite (hướng nguyên âm điều khiển chuỗi góc EdgeWrite → nhập chữ rảnh tay) trông có khả thi và mới không? Báo cáo độ chính xác ký tự mô phỏng và giây/ký tự suy từ ma trận nhầm lẫn và tốc độ khung đo được ở Q1; tìm prior art; nói rõ việc nhập chữ thêm giá trị thật hay chỉ thêm phạm vi.

## 2. Thiết lập

### Dữ liệu
- **Thật:** Hillenbrand, Getty, Clark & Wheeler (1995), *Acoustic characteristics of American English vowels*, JASA 97(5). Lấy file WAV của **men + women** (16 kHz, PCM 16-bit, 1 token /hVd/ cho mỗi nguyên âm của mỗi người). Dùng `timedata.dat` để lấy biên của nhân nguyên âm (vowel nucleus).
  - Nguồn: host gốc `homepages.wmich.edu` **không phân giải DNS**. Tôi tải qua Wayback Machine: `https://web.archive.org/web/2022id_/https://homepages.wmich.edu/~hillenbr/voweldata/{men,women}.zip` (bản chụp ngày 2022-10-24).
  - Giấy phép: trang không ghi giấy phép (**CHƯA RÕ**). Bộ dữ liệu được phát hành công khai cho nghiên cứu từ năm 1995. Chỉ dùng làm dữ liệu đánh giá, không phân phối lại; `data/` không nên commit.
  - Có 93 người nói có đủ 4 nguyên âm (45 nam, 48 nữ). Bộ `kids` không tải vì thời gian có hạn.
- **Không dùng dữ liệu tổng hợp.** Đã có dữ liệu thật nên bỏ qua espeak-ng.
- **Bảng chữ EdgeWrite:** `Charset.xml` trong gói `dll.zip` của EdgeWrite v4.0.1 (UW, `https://depts.washington.edu/ewrite/dev.html`). Tôi chỉ đọc file XML, không chạy mã nào trong gói. Mode `Alphanumeric` có **115 biến thể nét cho a–z**. Quy ước góc: 1 = trên-trái, 2 = trên-phải, 4 = dưới-phải, 8 = dưới-trái (suy ra từ các nét điều khiển `left=212`, `up=424`, `Home=4848`). Trích dẫn: Wobbrock, Myers & Kembel, UIST'03; Wobbrock, Myers & Aung, GI'04.

### Chọn nguyên âm
- **Khai báo trước (tập A):** {iy /i/, ae /æ/, ah /ɑ/, uw /u/}, tức các góc của tứ giác nguyên âm.
- **Thăm dò sau (tập B, C):** B = {iy, ah, uw, **er /ɝ/**}, C = {iy, ae, uw, oa /o/}.
  - Tập A mất điểm chủ yếu vì /æ/ ↔ /ɑ/ (F1 cao, F2 gần nhau ở giọng Mỹ vùng Trung Tây).
  - /ɝ/ có F3 rất thấp và nằm giữa không gian F1/F2, nên tách biệt với cả 3 góc còn lại.
  - **Cảnh báo:** B được chọn sau khi nhìn kết quả trên cùng dữ liệu (so 3 tập), nên có một chút thiên lệch chọn sau. Vì vậy tôi báo cáo cả A.
- Ánh xạ trong demo: ee ↑ · ah ↓ · oo ← · er →. Ánh xạ này là tuỳ chọn thiết kế. Tôi **không** khẳng định đây là ánh xạ của VJ gốc; theo Scientific American, VJ gốc dùng 8 hướng.

### Đặc trưng và mô hình (giống hệt nhau giữa Python và JS)
- Khung 25 ms Hamming (400 mẫu), bước 10 ms (160 mẫu), pre-emphasis 0.97, FFT 512, 26 bộ lọc mel, MFCC c0..c12. **Bỏ c0** để kết quả không phụ thuộc độ to; độ to dùng riêng cho tốc độ con trỏ và cổng im lặng.
- Bộ phân loại: Gaussian chéo với phương sai gộp (khoảng cách Mahalanobis-chéo tới tâm lớp). Đối chứng: kNN (k=5) và đặc trưng MFCC + formant LPC (bậc 14).
- **Kiểm tra tương đương JS ↔ Python** (`parity.cjs`): 181/181 khung, sai số tuyệt đối lớn nhất của MFCC là **4.2e-6** (do đầu vào float32).

### Các giao thức đánh giá
Hillenbrand chỉ có **1 token mỗi nguyên âm mỗi người**, nên không có "token giữ lại" của cùng một người. Tôi đánh giá theo 4 giao thức, ghi rõ hướng thiên lệch của từng cái:

| Giao thức | Hiệu chỉnh | Test | Thiên lệch |
|---|---|---|---|
| **P1** theo người | nửa đầu nhân nguyên âm (≈ 0.56 s cho cả 4 nguyên âm) | nửa sau của cùng token | lạc quan về người nói (cùng token), nhưng nửa sau bị đồng cấu âm với /d/ nên khó hơn |
| **P2** độc lập người nói (LOSO) | không | nửa sau của người bị loại ra | bi quan (không hiệu chỉnh) |
| **P3** LOSO + chuẩn hoá theo người | mean/std MFCC của nửa đầu | nửa sau | không rò rỉ token giữa train và test |
| **P4** gộp | người khác + nửa đầu (trọng số ×20) | nửa sau | ở giữa |

Ngưỡng ≤ 30 s hiệu chỉnh được thoả rất dư: hiệu chỉnh offline chỉ ≈ **0.56 s** audio. Hiệu chỉnh trực tiếp trong `vj.html` / `live-test.html` là 2 s im lặng + 4 × 5 s ≈ **22–24 s**.

### Nhiễu
- Trắng và babble ở **+10 dB SNR**, babble ở **0 dB**. Babble là tổng 6 giọng ngẫu nhiên lấy từ chính bộ dữ liệu.
- SNR tính trên nhân nguyên âm. Nhiễu được cộng vào cả audio hiệu chỉnh lẫn audio test (tức là hiệu chỉnh trong cùng môi trường).

### Trình duyệt
- `vj-core.js` là lõi dùng chung, gồm:
  - AudioWorklet (inline Blob) đẩy các khối 128 mẫu;
  - framer streaming;
  - MFCC và bộ phân loại Gaussian.
- `getUserMedia` đặt `echoCancellation/noiseSuppression/autoGainControl: false`. Chromium đã xác nhận 3 cờ này đều `false` trong `getSettings()`.
- `AudioContext({sampleRate: 16000})` để trình duyệt tự resample (thiết bị giả là 44.1 kHz stereo).
- `vj.html`: hiệu chỉnh, con trỏ (hướng theo lớp, tốc độ theo dB trên cổng) và chế độ test headless `?test=<spk>`.
- `headless.cjs`: chạy Playwright-core với chromium hệ thống, `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture=testkit/<spk>_mic.wav`.
  - Trang hiệu chỉnh từ `testkit/<spk>_cal.wav` (nửa đầu các nhân), giải mã bằng chính code JS.
  - Sau đó phân loại micro giả (nửa sau các nhân, có khoảng lặng, lặp theo chu kỳ).
  - Chấm điểm: căn chu kỳ **chỉ dựa trên đường bao năng lượng** (không dùng nhãn), bỏ 400 ms đầu, rồi so với nhãn.

### Các file
| File | Vai trò |
|---|---|
| `offline.py` | Pipeline offline: đặc trưng, P1–P4, nhiễu |
| `make_testkit.py` | Tạo WAV hiệu chỉnh và WAV micro giả cho trình duyệt |
| `vj-core.js` | Lõi dùng chung: AudioWorklet, MFCC, Gaussian |
| `vj.html` | Demo con trỏ + chế độ test headless |
| `live-test.html` | Bài test 5 phút cho user |
| `parity.cjs` | Kiểm tra tương đương JS ↔ Python |
| `headless.cjs` | Chạy Chromium headless với micro giả và chấm điểm |
| `smoke-live.cjs` | Smoke test `live-test.html`: chạy 40 s, 0 lỗi JS, đi qua hiệu chỉnh tới lượt 3/24 |
| `edgewrite_sim.py` | Mô phỏng Q2 |

Kết quả nằm trong `results/*.json`. `data/`, `.venv/`, `node_modules/` (≈ 220 MB) **không nên commit**.

### Lệnh tái lập
```sh
cd RUN/spikes/vj
uv venv .venv && uv pip install --python .venv/bin/python numpy scipy
npm install --prefix . playwright-core
# dữ liệu: data/{men,women}/*.wav + data/timedata.dat (Wayback, xem trên); data/ewdll/Charset.xml (UW dll.zip)
.venv/bin/python offline.py --vowels iy,ah,uw,er [--noise white|babble --snr 10] [--clf knn] [--feat both] --out results/x.json
.venv/bin/python make_testkit.py m01 w16 m24 w30 m10 w10 m40 w40
node parity.cjs m01
python3 -m http.server 8765 --bind 127.0.0.1 &      # trong thư mục spike
node headless.cjs m01 15                             # -> results/browser_m01.json
.venv/bin/python edgewrite_sim.py                    # -> results/edgewrite_sim.json
```
Môi trường: CachyOS Linux, 12 luồng CPU, Chromium 158 headless, Node 26.13, Python 3.12 (uv venv), numpy 2.5.5, scipy 1.18.1.

## 3. Kết quả đo

### 3.1 Offline, Hillenbrand thật, n = 93 người nói, ≈ 5 400 khung test (đo được)
Độ chính xác khung, trung bình theo người nói. "≥85%" là tỉ lệ người nói đạt ≥ 85%.

| Tập nguyên âm | Điều kiện | P1 (hiệu chỉnh theo người) | P3 (LOSO + chuẩn hoá) | P2 (không hiệu chỉnh) |
|---|---|---|---|---|
| **B {i, ɑ, u, ɝ}** | sạch | **98.6%** (trung vị 100%, kém nhất 90.6%, ≥85%: 100%) | 98.4% (kém nhất 88.0%) | 97.4% (kém nhất 64.5%) |
| B | trắng +10 dB | **89.6%** (kém nhất 67.6%, ≥85%: 77%) | 91.7% | 87.4% |
| B | babble +10 dB | **93.2%** (kém nhất 58.8%, ≥85%: 87%) | 92.6% | 91.9% |
| B | babble 0 dB | **83.6%** (kém nhất 41.2%, ≥85%: 54%) | 69.1% | 69.1% |
| **A {i, æ, ɑ, u}** (khai báo trước) | sạch | **93.0%** (kém nhất 75.4%, ≥85%: 91%) | 91.5% | 90.7% |
| A | trắng +10 dB | 87.7% (kém nhất 61.2%) | 86.8% | 83.2% |
| A | babble +10 dB | 90.5% (kém nhất 67.2%) | 88.4% | 88.1% |
| A | babble 0 dB | 78.8% | 70.2% | 71.3% |
| C {i, æ, u, o} | sạch | 91.8% | 91.2% | 90.0% |
| A, kNN k=5 | sạch | 91.3% | 89.9% | 90.3% |
| A, MFCC + formant | sạch | 92.6% | 91.5% | 91.0% |

Ma trận nhầm lẫn P1 (hàng = đúng, cột = đoán; thứ tự iy, ah, uw, er), gộp mọi khung:
- Tập B, sạch: `[[1307,0,0,0],[1,1343,4,38],[10,4,1270,4],[2,1,10,1372]]`. Lỗi chính là ah → er (2.7%).
- Tập B, babble +10 dB: `[[1264,0,42,1],[6,1227,26,127],[52,2,1209,25],[7,4,77,1297]]`. Lỗi chính: ah → er (9.2%), er → uw (5.6%), uw ↔ iy.
- Tập A, sạch (iy, ae, ah, uw): `[[1307,0,0,0],[0,1295,136,3],[0,240,1146,0],[9,6,3,1270]]`. Gần như toàn bộ lỗi là æ ↔ ɑ.

Nhận xét:
- MFCC + Gaussian là đủ. kNN và formant LPC không cải thiện.
- Hiệu chỉnh 0.56 s đã cho P1 ≈ P3 > P2: chuẩn hoá theo người giúp nhiều nhất cho người nói "lệch" (kém nhất 64.5% → 88.0% ở tập B sạch).

### 3.2 Trình duyệt, Chromium headless, WAV làm micro giả (đo được)
Có 8 người nói (4 nam, 4 nữ, gồm cả người kém nhất offline là m01, và w30, m24 là các người nói khó ở P2/P3). Mỗi người chạy 15 s, khung được chấm = khung nằm trong nhân nguyên âm sau khi căn chu kỳ. Hiệu chỉnh từ ≈ 0.6 s audio (nửa đầu các nhân), dùng chính code JS.

| Người nói | n khung | Đúng (khung có tiếng) | Làm mượt 3 khung | Tính cả khung bị cổng | Xử lý p95 (ms) | Hàng đợi worklet → main p50/p95 (ms) | Khung/s |
|---|---|---|---|---|---|---|---|
| m01 | 275 | 87.3% | 90.9% | 87.3% | 1.9 | 8 / 16 | 100 |
| w16 | 239 | 95.8% | 98.3% | 95.8% | 2.3 | 8 / 16 | 99.9 |
| m24 | 210 | 91.4% | 97.1% | 91.4% | 1.6 | 8 / 16 | 99.8 |
| w30 | 253 | 96.8% | 100% | 96.8% | 1.3 | 8 / 16 | 100 |
| m10 | 200 | 93.5% | 96.4% | 78.5% | 2.4 | 8 / 16 | 96.9 |
| w10 | 296 | 95.3% | 98.0% | 95.3% | 2.7 | 8 / 16 | 99.3 |
| m40 | 199 | 95.5% | 100% | 95.5% | 1.8 | 8 / 16 | 100 |
| w40 | 241 | 93.4% | 95.6% | 88.0% | 2.5 | 8 / 16 | 99.0 |
| **Trung bình (8 người)** | **1 913** | **93.6%** (kém nhất 87.3%) | **97.0%** | 91.1% | gộp: p50 < 0.1, p95 2.0, p99 4.3, max 48.8 | 8 / 16 (p99 16) | ≈ 100 |

- Ma trận gộp (iy, ah, uw, er): `[[450,11,4,0],[10,462,2,10],[21,19,380,16],[0,20,7,455]]`, tức gộp mọi khung đạt 93.6%. Kết quả trình duyệt thấp hơn P1 offline của cùng tập (98.6%) vì: (a) có resample 16k → 44.1k (thiết bị giả) → 16k; (b) các khung ở biên đoạn bị đếm sau khi căn.
- Lần chạy đầu của w10 (song song với một smoke test khác, CPU bị tranh chấp) cho **70.4%**: chỉ 93.8 khung/s, 57 lần main thread khựng > 25 ms, 144 khung "bị cổng". Hai lần chạy lại riêng cho **95.3% và 93.9%**, 0 khung bị cổng. Nguyên nhân là mất audio phá giả định đồng hồ cố định của bộ chấm, nên đây là lỗi harness chứ không phải lỗi phân loại. Lưu ở `results/browser_w10_run1_contended.json`. Hệ quả thực tế cũng đáng nhớ: khi CPU bận, pipeline có thể mất khung, nên app thật nên chạy MFCC ngay trong AudioWorklet thay vì trên main thread.
- `getSettings()` trong Chromium xác nhận `autoGainControl/echoCancellation/noiseSuppression = false`, `AudioContext.sampleRate = 16000`, `baseLatency = 10.7 ms`.

### 3.3 Độ trễ
Đo được trong Chromium headless, 11 892 khung:
- **Xử lý mỗi khung** (MFCC + phân loại, main thread): p50 < 0.1 ms (dưới độ phân giải `performance.now()` khi không cross-origin-isolated), **p95 2.0 ms, p99 4.3 ms**, max 48.8 ms (ngoại lệ hiếm do GC/lập lịch). Node: 0.88 ms/khung tính cả JIT.
- **Hàng đợi AudioWorklet → main thread** (render quantum 128 mẫu = 8 ms): p50 8 ms, p95/p99 16 ms.
- **Đóng khung** (hằng số thiết kế, không phải đo): khung 25 ms; một khung mới ra mỗi 10 ms.

Ước lượng tổng, có ghi rõ phần đo và phần không đo:

| Thành phần | ms |
|---|---|
| Đệm khung (thiết kế) | 25 |
| Hàng đợi worklet p95 (đo) | 16 |
| Xử lý p95 (đo) | 2 |
| **Khung vào → lớp ra, p95** | **≈ 43** |
| + làm mượt majority 3 khung (tuỳ chọn) | +10–20 → ≈ 63 |
| + độ trễ đầu vào phần cứng/OS (**không đo**, suy luận 10–40) | ≈ 53–103 |

Phần thuộc định nghĩa ngưỡng ("audio frame in → class out, in the browser") là **≈ 43 ms p95**, dưới 100 ms. Bilmes 2005 (theo W1) đo ~60 ms để đổi hướng, cùng cỡ.

### 3.4 Phán quyết Q1 so với ngưỡng đặt trước
**Q1: PASS** theo đúng ngưỡng đặt trước, áp cho điều kiện phòng yên tĩnh / nhiễu vừa:
- Độ chính xác khung 4 lớp sau hiệu chỉnh theo người, tập B: **98.6%** offline (n = 93, kém nhất 90.6%); **93.6%** trong trình duyệt end-to-end (n = 8 người, 1 913 khung, kém nhất 87.3%). Cả hai ≥ 85%.
- Độ trễ khung vào → lớp ra ≈ **43 ms p95**, ≤ 100 ms.
- Tập khai báo trước A: **93.0%** offline (kém nhất 75.4%; 9% người nói < 85%), cũng PASS theo trung bình.

Những gì **không** PASS, báo cáo đúng theo ngưỡng gốc:
- Babble **0 dB**: tập B P1 = 83.6% → **INCONCLUSIVE**. P2/P3 = 69.1% → **KILL** nếu không hiệu chỉnh.
- Trắng +10 dB tập A: 87.7% (sát ngưỡng). 23% người nói ở tập B và 27% ở tập A < 85% khi có nhiễu trắng +10 dB.

Về ngưỡng: ngưỡng tính theo "trung bình" che khuất người nói kém nhất. Tôi khuyên đọc thêm "% người nói ≥ 85%", nhưng không đổi phán quyết theo tiêu chí này.

**Vì sao vẫn có điều kiện:** mọi bằng chứng là giọng Mỹ thu sạch, token ngắn, và kênh micro giả chỉ là phát lại file. Giọng user trên micro laptop chưa được thử. Đó là mục 4.1.

### 3.5 Q2: EdgeWrite điều khiển bằng nguyên âm (mô phỏng từ ma trận đo được; số tốc độ là **ước tính**)

**Độ phủ bảng chữ.**
- 4 hướng nguyên âm = 4 nét cạnh (1↔2, 8↔4 ngang; 1↔8, 2↔4 dọc). Đường chéo (1↔4, 2↔8) không biểu diễn được.
- 11/26 chữ có dạng chính dùng đường chéo (a h k m n s v w x y z). Nhờ các biến thể trong Charset.xml, 22/26 chữ vẫn có dạng chỉ dùng cạnh.
- **4 chữ không nhập được: s, v, x, z.** Tính theo tần suất chữ tiếng Anh, độ phủ là **92.5%**. Để có đủ bảng chữ cần một lớp thứ 5 (ví dụ /e/ hoặc /o/ cho chéo), hoặc VJ liên tục 8 hướng như bản gốc. Phần này chưa đo.

**Thiết kế mô phỏng.**
- Góc bắt đầu = 2 "burst" từ tâm (dọc rồi ngang). Sau đó mỗi nét cạnh = 1 burst; im lặng kết thúc chữ.
- Giải mã có ràng buộc: tại mỗi góc chỉ có 2 hướng hợp lệ.
- Trung bình có trọng số tần suất: **5.26 burst/ký tự**.
- Các nét liên tiếp luôn đổi hướng, nên có thể lướt nguyên âm (glide) mà không cần im lặng giữa các nét.

**Độ chính xác ký tự mô phỏng** (khung trong một burst được giả định i.i.d. theo hàng ma trận nhầm lẫn — **lạc quan**, vì lỗi thật tương quan theo người và theo burst). 400 lần thử mỗi chữ, trên 22 chữ nhập được:

| Ma trận (tập B) | 5 khung/burst (50 ms) | 15 khung (150 ms) | 30 khung (300 ms) |
|---|---|---|---|
| P1 sạch | 99.96% | 100% | 100% |
| P3 sạch | 99.95% | 100% | 100% |
| P1 babble +10 dB | 99.2% | 100% | 100% |
| P1 trắng +10 dB | 97.4% | 99.9% | 100% |
| P1 babble 0 dB | 95.6% | 99.95% | 100% |

Diễn giải: với majority vote + ràng buộc 2 hướng, độ chính xác cấp ký tự **không phải nút thắt** trong mô hình i.i.d. Nút thắt thật là (i) lỗi tương quan ở người nói khó (kém nhất 41–68% khi có nhiễu); (ii) tốc độ con người phát âm từng burst.

**Thời gian / ký tự** (giới hạn máy: 100 khung/s đo được; còn thời lượng burst của người là **giả định**, chưa đo):

| burst | im lặng kết thúc chữ | giây/ký tự | WPM (5 ký tự/từ) |
|---|---|---|---|
| 0.15 s (giới hạn máy với 15 khung) | 0.3 s | 1.09 | 11.0 |
| 0.30 s (ước tính người đã luyện) | 0.3 s | 1.88 | 6.4 |
| 0.40 s (ước tính người mới) | 0.4 s | 2.50 | 4.8 |

**Prior art.**
- **CHANTI** (Sporka, Poláček et al., CHI 2011, `yorku.ca/mack/chi2011a.pdf`): nhập chữ bằng âm không lời (ngân, huýt sáo) với bàn phím mơ hồ + dự đoán từ, đạt **10–15 ký tự/phút (≈ 2–3 WPM)**.
- **Humsher** (2011): nhập chữ bằng ngân + mô hình ngôn ngữ.
- **Luận án Poláček** (CTU, 2014) về nhập chữ bằng non-verbal vocal input (NVVI).
- **Hummer** (Hedeshy et al., 2021): nhìn + ngân.
- **Vocal Joystick** (Bilmes 2005; Harada CHI'09): điều khiển con trỏ, 8 hướng; nhập chữ chỉ được nêu là "có thể" chứ không thành hệ thống.
- Tìm "EdgeWrite voice", "vocal joystick text entry", "non-verbal voice text entry": **không tìm thấy** hệ thống nào ghép VJ với EdgeWrite. Đây là sự kết hợp có vẻ mới, mức chứng cứ thấp vì chỉ dựa trên 3 lượt web search.
- Lưu ý: bản thân EdgeWrite đã có biến thể cho eye-tracking (EyeWrite, ETRA'08) và 4 phím (CHI'06). "Nét 4 góc từ 4 tín hiệu rời rạc" là ý tưởng của chính Wobbrock; áp lên nguyên âm là bước nhỏ, không phải phát minh lớn.

**Giá trị hay phạm vi?**
- Nếu 6–11 WPM là thật, VJ-EdgeWrite sẽ nhanh hơn CHANTI (2–3 WPM). Nhưng con số này **chưa đo trên người**, còn CHANTI là số đo thật.
- Cùng nhóm người dùng (liệt vận động nặng, không dùng được head tracking) đa phần **vẫn nói được**, và dictation (Talon, Voice Access, Whisper) cho > 30 WPM. Giá trị riêng của nhập chữ bằng nguyên âm chỉ có khi người dùng *không* phát âm được từ rõ ràng, hoặc cần nhập ký tự/mật khẩu/lệnh mà dictation làm kém.
- **Kết luận Q2:** khả thi về kỹ thuật và có vẻ mới về tổ hợp, nhưng **thêm phạm vi nhiều hơn giá trị** cho hackathon 5 ngày. Chỉ nên là "chế độ phụ" nếu lõi VJ đã chắc.

## 4. Điều chưa kiểm được và cách chốt

1. **Giọng thật của user trên micro laptop** (yếu tố quyết định). Dữ liệu ở đây là giọng Mỹ, phòng thu, token ngắn /hVd/ ≈ 300 ms, không phải nguyên âm kéo dài. Nếu user không phải người bản ngữ Mỹ, **/ɝ/ "er" có thể khó phát âm ổn định**. Khi đó cần thử tập thay thế {i, ɑ, u, e} hoặc cho user tự chọn 4 âm (hiệu chỉnh tự do: âm nào cũng được, miễn là tách biệt).
   - **Test 5 phút:** mở `live-test.html` qua `http://127.0.0.1:8765/live-test.html` (cần `python3 -m http.server 8765 --bind 127.0.0.1` trong thư mục spike), bấm Bắt đầu, làm theo 24 lượt, rồi tải JSON.
   - **Kết quả nào sẽ đổi phán quyết:**
     - `accOfVoiced` ≥ 0.85 và `gatedOut/framesScored` ≤ 0.2 → **PASS được xác nhận**.
     - 0.70–0.85 → **INCONCLUSIVE**: thử lại với 4 âm user tự chọn, hoặc kNN/thêm thời gian hiệu chỉnh.
     - < 0.70 ở phòng yên tĩnh, kể cả sau một lần thử lại với âm tự chọn → **KILL**, bất chấp kết quả offline.
     - Nên chạy 2 lần: phòng yên tĩnh và phòng có quạt/nhạc nền (tick ô "ồn").
2. **Độ trễ đầu vào phần cứng/OS** (micro → AudioWorklet) không đo được trong headless. Thường là 10–40 ms (**suy luận**, không đo). Trong live test có thể ước lượng bằng cách vỗ tay cạnh micro trong khi quay màn hình 240 fps (không bắt buộc).
3. **Nguyên âm kéo dài, chuyển hướng liên tục, mỏi giọng** sau 10–15 phút: chưa có dữ liệu.
4. **Throughput Fitts (bits/s)** và tốc độ EdgeWrite trên người thật: chưa đo. Mọi con số WPM ở 3.5 là ước tính.
5. Bộ `kids` của Hillenbrand và espeak-ng: không chạy (không cần cho câu hỏi).

## 5. Đánh giá theo rubric Kiroween (dự đoán *có điều kiện*: nếu live test PASS và sản phẩm là VJ + VoiceDraw-style canvas)

| Tiêu chí | Điểm | Lý do một dòng |
|---|---|---|
| Potential Impact | 5/10 | Có ích thật cho nhóm hẹp (không dùng được tay *và* head tracking). Đa số có lựa chọn tốt hơn; chưa có lời kể ngôi thứ nhất. |
| Technological Implementation | 7/10 | DSP thật chạy trong trình duyệt (AudioWorklet, MFCC, hiệu chỉnh 20 s, < 5 ms/khung), đo được, có parity test. Không cần model nặng. Kiro spec/hook có chỗ để thể hiện. |
| Design | 6/10 | Radar độ tin cậy + vệt màu theo nguyên âm dễ hiểu. Rủi ro: mỏi giọng, phải học ánh xạ âm → hướng. |
| Innovation | 6/10 | Hồi sinh trung thực (VJ 2005–2011, engine không còn). Ý tưởng không mới nhưng chưa có bản web; VJ + EdgeWrite có vẻ mới về tổ hợp. |
| Presentation | 7/10 | Video "vẽ bí ngô bằng ee/ah/oo/er" rất trực quan và hợp Halloween. Rủi ro: trông như trò vui nếu không có người dùng thật. |

## 6. Đề xuất của agent (đề xuất, không phải kết quả đo)

1. **Dùng hiệu chỉnh "4 âm tự chọn" thay vì bộ nguyên âm cố định.**
   - Bằng chứng: tập A → B cho +5.6 điểm (93.0 → 98.6%) chỉ nhờ đổi 1 nguyên âm. Lỗi gần như toàn bộ do 1 cặp âm gần nhau.
   - Cách làm: UI hiển thị khoảng cách Mahalanobis giữa các cặp ngay sau hiệu chỉnh và cảnh báo "ah và er quá giống nhau, hãy chọn âm khác". Việc này giải luôn vấn đề phương ngữ mà W1 nêu (bộ nguyên âm cố định xung đột phương ngữ) và hợp với user không nói giọng Mỹ.
2. **Lớp thứ 5 = đường chéo/click.** Âm /e/ hoặc /o/, hoặc phụ âm "k"/"t" (Parrot.PY làm âm rời rạc tốt). Lớp này mở khoá s/v/x/z cho EdgeWrite và cho phép click.
3. **Giữ phạm vi hackathon:** VJ cursor + VoiceDraw canvas + bài Fitts ngắn. EdgeWrite chỉ làm nếu dư thời gian, vì nó thêm 1 lớp phải học mà không có số đo người thật để bảo vệ.
4. **Chống nhiễu:** ở babble 0 dB, người kém nhất rơi xuống 41%. Cần (a) cổng theo margin/độ tin cậy (đứng yên khi không chắc, thay vì đi sai hướng); (b) hiển thị độ tin cậy. Đi sai hướng còn tệ hơn đứng yên.

## 7. failures

- `homepages.wmich.edu` không phân giải DNS. Phải dùng bản Wayback 2022, nên tính toàn vẹn chỉ được đảm bảo bởi archive.org.
- Lần tải `dll.zip` đầu bị cắt (1.6/4.7 MB); tải lại thành công.
- **Chấm điểm trình duyệt v1 và v2 bị lỗi căn chu kỳ** (ghi lại để minh bạch, kết quả cũ nằm ở `results/v1_fixedgate/`, `results/v2_relgate/`):
  - v1 dùng cổng cố định −45 dBFS, v2 dùng cổng tương đối; cả hai cắt mất các khung nhỏ tiếng.
  - Vì các đoạn dài gần bằng nhau, phép căn chỉ theo năng lượng lệch đúng 1 đoạn với w30. Ma trận nhầm lẫn là một hoán vị vòng hoàn hảo, cho 0–15%.
  - Đây là lỗi bộ chấm, không phải lỗi bộ phân loại. Sửa ở v3: thêm 1 s im lặng đầu chu kỳ để căn duy nhất, và đặt cổng headless −70 dBFS (im lặng là số 0) để tách riêng việc đánh giá phân loại. **Hệ quả:** headless v3 không kiểm tra cổng im lặng; live test kiểm tra phần này.
- Hillenbrand chỉ có 1 token/nguyên âm/người, nên "held-out" theo nghĩa token khác của cùng người là không làm được. Tôi thay bằng các giao thức P1–P4 kèm hướng thiên lệch.
- Không mở toàn văn CHANTI/Humsher/Poláček/IBM-09; số 10–15 ký tự/phút lấy từ đoạn trích kết quả tìm kiếm.
- Không gặp chỉ dẫn hay nội dung injection nào trong dữ liệu đã tải. Không chạy mã nào được tải về ngoài playwright-core (được phép).
