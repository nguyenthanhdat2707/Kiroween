# D4 — Coverage (P1b broad discovery)

Cataloguer: d4 · 2026-11-29 · Catalog: `RUN/d4/catalog.md`

## Tổng quan
- **89 dòng** (mục tiêu ≥ 45). **XM 73/89 = 82%** (mục tiêu ≥ 40%). **Practice ≤ M3: 47/89 = 53%** (mục tiêu ≥ 25%).
- Phân bố gap code (mã chính): AB 35 · UX 25 · INST 10 · SE 6 · NR 5 · BIZ 3 · DATA 3 · EXP 1 · IP 1.
- Kênh chính: OpenAlex public API (`api.openalex.org/works?filter=doi:...`), 4 request GET gộp DOI, mỗi bản ghi đọc title, venue, năm, tác giả đầu và **abstract gốc** (dựng lại từ inverted index). Định nghĩa XM ở đây: con số hoặc kết quả chính ghi trong ô *Contribution* đã được đọc trực tiếp trong abstract hay tiêu đề của chính công trình. Không mở PDF toàn văn. Những dòng có abstract trống trên OpenAlex (Flesch, Gollwitzer, Corbett, Rohrer, Pirolli, Prelec 2017, Pennycook 2021, Rowe, M4, Altman) được gắn **SN**, con số lấy theo trí nhớ và cần kiểm lại trước khi dùng.
- Việc chọn ứng viên dựa vào kiến thức về các bài tổng quan, meta-analysis, tác phẩm kinh điển có trích dẫn cao hoặc test-of-time, tài liệu về khủng hoảng tái lập và tài liệu về khoảng cách research→practice, sau đó xác minh từng DOI qua OpenAlex. Không có DOI nào bị bịa. D4-078 (Nigrini 1996) ghi rõ "DOI not verified". D4-035, D4-071 và D4-079 chỉ có URL, chưa mở.

## Theo từng field

### Psychology — 19 dòng
- Kênh: meta-analysis/review (Psych Bulletin, PSPI, Annu Rev), tài liệu về khủng hoảng tái lập (OSC 2015, RRR ego depletion), tài liệu về dự báo (IARPA ACE), tài liệu về cơ chế khai thác thông tin (BTS, surprisingly popular).
- Đã phủ: kỹ thuật học tập (spacing, testing, interleaving, mức độ hữu ích của từng kỹ thuật), thay đổi hành vi (implementation intentions), lâm sàng (expressive writing, CBM, iCBT MoodGYM, EMA), tâm lý tổ chức (selection validity), phán đoán và dự báo (superforecasting, select crowds, BTS, surprisingly popular), information foraging.
- Ghi nhận NR/SE: ego depletion (NR), CBM (SE+NR), growth mindset (SE), expressive writing (SE nhỏ), implementation intentions (gắn NR phụ vì một số replication gần đây yếu hơn, chưa xác minh trong phiên này).
- Chưa phủ: tâm lý phát triển, tâm lý thần kinh, psychometrics thuần (IRT/CAT). Lý do: hết thời gian, và chúng chồng lấn với field khác (y khoa/thống kê).

### Social Sciences — 33 dòng
- Kênh: meta-analysis giáo dục, tài liệu về legal informatics, phương pháp khảo sát, civic tech, khoa học thư viện/lưu trữ, nhân khẩu học, truyền thông (RCT thực địa).
- Đã phủ:
  - Education: 2-sigma, ITS (VanLehn, Kulik), BKT, peer instruction, active learning, self-explanation, worked examples, HLR.
  - Linguistics: readability (Flesch, CLEAR), ngôn ngữ pháp lý.
  - Library & information science: reference rot, Memento, BM25, LOCKSS.
  - Law: dự đoán phán quyết SCOTUS/ECHR, LexGLUE, CUAD, Catala (Rules as Code).
  - Political science: quadratic voting, Polis, conjoint, randomized response, list experiments.
  - Communication: inoculation, accuracy nudge, crowd fact-checking.
  - Urban studies: space syntax, Schelling, Walk Score.
  - Demography: Lee-Carter, Bayesian projections.
- Chưa phủ: political science bầu cử (VAA/voting advice applications), trải nghiệm người dùng archive (EAD/finding aids), ngôn ngữ ký hiệu, giáo dục mầm non. Lý do: ưu tiên phủ đều theo time box.

### Arts and Humanities — 14 dòng
- Kênh: digital humanities trên Nature/Science, stylometry, historical linguistics, MIR surveys và mô hình mở, giảng dạy triết học.
- Đã phủ: phục dựng chữ khắc (Ithaca), virtual unwrapping, stylometry (Delta, stylo), phát sinh loài ngôn ngữ, cognate detection, HTR (Transkribus), lịch sử định lượng (Seshat), OMR, phiên âm nhạc (Basic Pitch), nhạc dân gian (folk-rnn), MIR survey, argument mapping, Pattern Language.
- Chưa phủ: OCR chữ Hán-Nôm/văn tự châu Á cụ thể, bảo tồn âm thanh analog (dữ liệu lịch sử, ngoài MIR), đạo đức học ứng dụng. Triết học chỉ có 1 dòng (argument mapping) vì ít công trình triết học có "giá trị đã chứng minh" theo nghĩa thực nghiệm. Tôi ghi đây là giới hạn chứ không phải sub-area rỗng.

### Business, Management and Accounting — 8 dòng
- Kênh: tài liệu dự báo (IJF), quản lý dự án/quy hoạch, kế toán điều tra, đề xuất đã bị bỏ.
- Đã phủ: Delphi, reference class forecasting, premortem, M4, M-score, Z-score, Benford, triple-entry accounting.
- Chưa phủ: operations management (lean/kanban có bằng chứng), marketing science, nghiên cứu về gamification. Lý do: thời gian.

### Economics, Econometrics and Finance — 15 dòng
- Kênh: mechanism design (Nobel-line), RCT thực địa, alternative data/nowcasting, tài liệu về scale-up của nudge.
- Đã phủ: quadratic voting (gán Econ), prediction markets (Arrow, Cowgill), kết hợp dự báo, SMarT, nudge units at scale, commitment contracts, microcredit, cash transfers, economic complexity, night lights, poverty từ ảnh vệ tinh, school match, kidney exchange, Google Trends nowcasting.
- Chưa phủ: kinh tế học tài chính thuần (asset pricing anomalies, tức các anomaly đã biến mất sau khi công bố, một nguồn NR tiềm năng), kinh tế học thực nghiệm phòng lab (public goods). Lý do: thời gian.

## Saturation note
- 10 dòng cuối (D4-080 … D4-089) đều thuộc Economics. Chỉ khoảng **3/10** là kiểu cơ hội thực sự mới (alternative data từ vệ tinh quân sự đã nghỉ hưu, complexity network, nudge-at-scale calibration). Số còn lại lặp mẫu "kết quả kinh tế học hành vi/mechanism design đã được hấp thụ (AB) vào sản phẩm hay chính sách".
- Toàn catalog lặp lại hai mẫu: (1) **phương pháp đã kiểm chứng nhưng chỉ thiếu UX/đóng gói**, như BTS, list experiment, randomized response, select crowds, Delphi, worked examples, argument mapping, space syntax, stylometry; (2) **phát hiện đã hấp thụ (AB)**, như spacing, BKT, BM25, Lee-Carter, school match. Field tâm lý và giáo dục đã bão hòa ở mẫu (2).
- Các field còn khả năng tìm thêm thứ mới nếu đào sâu: Arts & Humanities (OCR văn tự hiếm, lưu trữ âm thanh) và Business (OM/marketing).

## Failures / caveats
- Không có lệnh fetch nào thất bại. Không thấy chỉ dẫn (prompt injection) nào trong nội dung đã tải: dữ liệu OpenAlex chỉ là metadata và abstract.
- 16 dòng SN có con số lấy từ trí nhớ, chưa đọc trong nguồn gốc: D4-004, 006, 009, 013, 018, 021, 029, 035, 047, 052, 069, 071, 075, 077, 078, 079. Coordinator nên coi các con số này là chưa xác minh.
- Maturity và gap code là phán đoán của cataloguer, không phải dữ kiện từ nguồn.
- Chưa mở toàn văn PDF nào. XM dựa trên abstract.
