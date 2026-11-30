# CL signals (sớm, ~12 phút) — 2026-11-30

| # | Tín hiệu | Nhãn | Nguồn |
|---|---|---|---|
| 1 | 1€: quy trình chính thức = beta=0, fcmin≈1 Hz; giữ yên/chậm → giảm fcmin tới hết rung; sau đó lắc nhanh → tăng beta (bắt đầu 0.001/0.0001, nhân/chia 10) tới hết trễ. beta phụ thuộc đơn vị dữ liệu. | ĐÃ XÁC MINH | https://cristal.univ-lille.fr/~casiez/1euro/ (mở 30/11) |
| 2 | H4 lọc trên **độ** (beta 0.02). Nếu đổi gain thì beta/fcmin phải tune lại vì đơn vị không đổi nhưng px/độ đổi → rung trên màn thay đổi tỉ lệ. | SUY LUẬN | app.js `OneEuro`, `C.ONE_EURO_*` |
| 3 | Roig-Maimó 2015 (trích trong IJHCS 2018): head-tracking gain 1.0 tốt hơn 1.5; target ≥176 px (~14,7 mm); ~130 px cho độ chính xác tốt. Throughput đầu 1.42 bps. | ĐÃ XÁC MINH (trang tóm tắt bài) | https://yorku.ca/mack/ijhcs2018.html |
| 4 | Hệ quả: ±15° trên 760 px ≈ 25 px/độ là "gain cao"; với đầu, target vài px (điểm vẽ) là khó. Cần snap/lưới hoặc precision mode, không chỉ hạ gain. | SUY LUẬN | — |
| 5 | Harmonicity (autocorr chuẩn hoá, H = 10log10(r(τ)/(r(0)−r(τ))), lifter 100–400 Hz) dùng làm **điều kiện cần** trong VAD; **một mình** thì kém (EER 12.93%, FAR 56.69% @ miss 1%). | ĐÃ XÁC MINH | Chuangsuwanich & Glass, Interspeech 2011, Table 1 |
| 6 | Với mưa (băng rộng, không tuần hoàn): cổng voicing + noise floor thích nghi + jawOpen nên loại gần hết; rủi ro còn lại là tiếng người/TV (có pitch). | SUY LUẬN | owner-note-rain.md |
