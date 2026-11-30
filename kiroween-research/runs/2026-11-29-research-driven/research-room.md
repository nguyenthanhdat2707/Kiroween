# Research Room — Research-driven Opportunity Discovery (run 29/11/2026)

Điểm đọc chính duy nhất của run này. Coordinator (Claude Code) cập nhật sau mỗi phase. Bằng chứng chi tiết nằm trong thư mục riêng của từng agent (`w1/` … `k2/`), có liên kết ở từng mục.

**Cách đọc:** "Trạng thái" (30 giây) → "Kết quả" (khi có) → "Nhật ký quyết định" (những lần nhận định thay đổi). Phần "Thiết kế run" chỉ cần đọc một lần.

## Trạng thái

| Phase   | Nội dung                                                                                            | Trạng thái                                                                   |
| ------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| P0      | Thiết kế run, rubric, prompt                                                                        | ✅ xong 29/11                                                                 |
| P1      | Khảo sát song song 5 lane (độc lập, khác họ model)                                                  | ✅ xong 11:40; W2, W4 chạy thêm lượt 2                                        |
| P1b     | **Discovery mở rộng → Research Catalog** (theo yêu cầu người dùng 29/11)                            | ✅ xong ~12:26 — 309 công trình mới + 23 thẻ P1; đạt tiêu chí dừng (xem dưới) |
| P1c     | **Vòng thêm: nguồn ngoài tiếng Anh + bằng sáng chế hết hạn + báo cáo xám** (người dùng chọn ~12:28) | ✅ xong ~12:50 — +161 công trình; catalog tổng 470 + 23 thẻ P1                |
| P2      | Sàng lọc catalog theo phễu (S1→S3, dừng trước S4)                                                   | ✅ xong ~13:10 — 319 → 42 → 18 thẻ → **6 CONDITIONAL, 0 STRONG**              |
| S4 / P3 | Kiểm chứng quyết định (spike rẻ) + phản biện chéo → Top 3                                           | ⏸ chờ người dùng                                                             |
| P3      | Đào sâu Top ~5 + red team; (tùy chọn) thử tái lập kết quả trong sandbox — **cần duyệt riêng**       | chưa                                                                         |
| P4      | Top 3 + khuyến nghị (hoặc kết luận "không đủ bằng chứng")                                           | chưa                                                                         |

**Ràng buộc thời gian (ĐÃ XÁC MINH trong `competition/rules.md`):** hạn nộp 05/12/2026 05:00 giờ VN. Nếu chọn được hướng, còn khoảng 4 ngày build. Vì vậy run này nhắm xong P4 trong khoảng 4–5 giờ, không phải nhiều ngày.

## Kết quả

### P1 — Research Landscape (sơ bộ, chưa phản biện chéo)

Khoảng 60 nghiên cứu/prototype được sàng lọc qua 5 lane; 28 thẻ ứng viên; phần lớn bị loại vì **lý do của khoảng trống là lý do tốt** (đã có công cụ được bảo trì, hiệu ứng không sống ngoài lab, rào cản thể chế). Chi tiết: [w1](w1/findings.md) · [w2](w2/findings.md) · [w3](w3/findings.md) · [w4](w4/findings.md) · [k1](k1/findings.md).

| Lane                               | Phát hiện chính                                                                                                                                                                                                                | Lý do loại phổ biến                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| L1 prototype học thuật cũ (W1)     | Cụm **trợ năng vận động** (Vocal Joystick, EdgeWrite, SUPPLE++) và **debug nhân quả** (Whyline) có kết quả định lượng tốt nhưng bị gác vì hạ tầng 2005–2009 (engine C++, overhead trace) — rào cản mà trình duyệt 2026 hạ được | Đã được thương mại hóa (expressive captions) hoặc thất bại usability (SDAZ)                          |
| L2 paper 2020–2026 có code (W2)    | Artifact công khai thường **đã** được hấp thụ (UVDoc→PaddleOCR, Olli, Scalene, ScholarPhi). Còn lại: nhận diện file Mac Classic (iPRES 2024)                                                                                   | "Chưa dùng" là giả định sai; repo vẫn được bảo trì                                                   |
| L3 tài liệu khoảng trống (W3)      | Đa số khoảng trống do thể chế/động cơ, không phải công cụ. Ngoại lệ: chuẩn **W3C WAI-Adapt Symbols** + Blissymbolics chưa có hiện thực đầy đủ; Robust Links/Memento                                                            | Rules as Code, Semantic Web, tái lập notebook, N-of-1 (IRB)                                          |
| L4 can thiệp bằng chứng mạnh (W4)  | Hiệu ứng mạnh nhất (retrieval/spacing, worked examples) **đã** nằm trong Anki/FSRS, AI tutor. Cognitive Interview có đối thủ từ 2018 và trượt cổng Resurrection                                                                | Nudges/implementation intentions co lại sau hiệu chỉnh bias                                          |
| L5 lab công nghiệp bị khai tử (K1) | CoScripter (IBM), Debugger Canvas (MSR) bị khai tử theo nền tảng, không vì thất bại                                                                                                                                            | Đã có kế nhiệm (Pipes, Fusion Tables, Many Eyes) hoặc đã bị hồi sinh ở Kiroween 2025 (Google Reader) |

**Nhận định xuyên lane (SUY LUẬN của coordinator):** cơ hội research-driven còn sống nằm ở chỗ **rào cản cũ là hạ tầng** (cài driver, engine native, trace nặng, gán nhãn thủ công) mà web/WASM/LLM 2026 xóa được — không nằm ở chỗ "chưa ai đọc paper".

### P1 — Longlist và điểm sơ bộ của coordinator

Điểm 1–5 do coordinator chỉnh từ điểm tự chấm của worker (worker thường tự chấm "bằng chứng người hưởng lợi" quá cao: chưa ứng viên nào có lời kể ngôi thứ nhất). Quy về thang 100. **Chưa qua phản biện chéo — sẽ đổi.**

| #   | Ứng viên                                                                                        | Nguồn | Rubric gốc | Rubric chỉnh | Cổng G1 | Rủi ro lớn nhất                                                                                            |
| --- | ----------------------------------------------------------------------------------------------- | ----- | ---------: | -----------: | ------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | **Vocal Joystick / VoiceDraw trên web** — điều khiển con trỏ, vẽ liên tục bằng nguyên âm/cao độ | W1-O1 |         79 |           74 | đạt     | Chưa có người dùng ngôi thứ nhất; chưa kiểm Parrot.py/Talon noises; mỏi thanh quản                         |
| 2   | **BlissAdapt** — hiện thực W3C WAI-Adapt Symbols + Blissymbolics 1949                           | W3-O2 |         73 |           66 | đạt     | Giấy phép bộ ký hiệu BCI-AV (G3) chưa kiểm; số người dùng Bliss hiện nay                                   |
| 3   | **Web Whyline** — hỏi "vì sao click này không làm gì" trên web                                  | W1-O2 |         69 |           66 | đạt     | Agent + Chrome DevTools MCP có thể đủ; chính Whyline ghi người dùng hầu như không bấm câu hỏi "why didn't" |
| 4   | Robust Links/Memento healer                                                                     | W3-O1 |         65 |           66 | yếu     | **Trùng hướng link chết đã bị loại** ở re-triage 29/11 và có đối thủ cùng cuộc thi (Necrolink…)            |
| 5   | EdgeWrite cho tay cầm/joystick xe lăn                                                           | W1-O4 |         65 |           58 | đạt     | Chưa rõ ai cần                                                                                             |
| 6   | CoScripter — hướng dẫn web chạy được                                                            | K1-O1 |         60 |           56 | đạt     | Power Automate, Automa, workflow-use; đã từng giết A-P2                                                    |
| 7   | SUPPLE++ — tái tổng hợp UI theo năng lực vận động                                               | W1-O3 |         58 |           55 | đạt     | Khó trong 4 ngày; số CHI 2008 chưa mở được                                                                 |
| 8   | Debugger Canvas / Code Bubbles                                                                  | K1-O2 |         59 |           54 | đạt     | Chỉ có "hứng thú" của 23 người, không có số hiệu quả; nên gộp cụm với #3                                   |
| 9   | Contract-Revive (Design by Contract + PBT)                                                      | W3-O3 |         56 |           54 | yếu     |                                                                                                            |
| 10  | Mermaid/SVG sonification cho người mù                                                           | W1-O5 |         56 |           54 | yếu     | PDF gốc chưa mở                                                                                            |
| 11  | Keller PSI + proctor LLM                                                                        | W4-O2 |         56 |           50 | đạt     | Hiệu quả tranh cãi (Slavin 1987); Khanmigo                                                                 |
| 12  | Nhận diện file Mac Classic (Type/Creator)                                                       | W2-O4 |         56 |           50 | đạt     | What the .SIT!? đã có viewer                                                                               |
| 13  | SenseCam viewer                                                                                 | K1-O3 |         51 |           47 | đạt     | Không tái lập được hiệu ứng trí nhớ trong demo                                                             |

Đã loại ở P1 (không vào longlist): CI-guard (trượt G1), InkSight, Olli, UVDoc, Tyche, Accountable JS, Parsons Studio, N-of-1, Aardvark, interleaving.

**Độ nhạy rubric:** Top 3 giống nhau ở cả hai rubric. Rubric chỉnh làm Robust Links tăng nhẹ (nhờ bằng chứng người hưởng lợi từ Pew) và EdgeWrite giảm (không có người dùng rõ).

_Final shortlist: chưa có._

### P1b — Thiết kế Discovery mở rộng

**Vì sao đổi hướng:** người dùng nhận xét P1 đã thu hẹp quá sớm. Đúng vậy: 5 lane P1 chia theo *nguồn gốc* nghiên cứu nhưng thực tế ~80% ứng viên rơi vào khoa học máy tính/HCI (do đề bài lane và do model dễ nhớ các paper CS kinh điển). Y khoa, khoa học sự sống, khoa học vật lý–môi trường, kinh tế, nhân văn gần như chưa được chạm.

**Phương pháp:**
1. **Lưới bao phủ khách quan:** 26 field của [OpenAlex](https://docs.openalex.org/api-entities/topics) (4 domain). Mỗi field phải có ≥5 mục hoặc lý do rõ vì sao không có mục khả thi.
2. **Hai cách tìm độc lập:** 4 agent theo **field** + 1 agent theo **kênh** (giải test-of-time, chương trình nghiên cứu công đã kết thúc: DARPA, NSF, EU CORDIS, NASA). Mức trùng giữa hai cách cho phép ước lượng catalog đã phủ được bao nhiêu (ý tưởng capture–recapture: nếu agent theo kênh phần lớn tìm lại được mục đã có, catalog gần bão hòa; nếu phần lớn là mục mới, còn thiếu nhiều).
3. **Phiên mới, không đọc P1:** tránh neo vào ứng viên cũ. Kết quả P1 vẫn được gộp vào catalog như mọi mục khác.
4. **Dòng catalog ngắn, không phải thẻ dài:** công trình, kết quả có số, mức trưởng thành nghiên cứu/thực tiễn (M0–M5), **mã lý do khoảng trống** (NR không tái lập · SE hiệu ứng mất ngoài lab · AB đã bị sản phẩm hấp thụ · INF rào cản hạ tầng cũ · UX chỉ thiếu đóng gói · DATA · IP · INST thể chế · BIZ bị khai tử vì kinh doanh · EXP cần lab/phần cứng · UNK), góc Resurrection, nhãn bằng chứng (XM đã mở nguồn gốc / SN chỉ snippet). Quy tắc: `prompts/catalog-rules.md`.

| Agent | Phủ | Model |
|---|---|---|
| D1 | Y khoa, điều dưỡng, phục hồi chức năng, nha, thú y, thần kinh học, dược | agy Pro, Gemini Hydrogen high |
| D2 | Khoa học máy tính (rải đều theo các mảng ACM CCS, giới hạn các cụm P1 đã phủ), toán, khoa học quyết định | Codex 6.1-sol medium |
| D3 | 11 field vật lý, kỹ thuật, năng lượng, môi trường, trái đất, vật liệu, hóa, nông–sinh, di truyền, vi sinh | agy API, Gemini Neon medium |
| D4 | Tâm lý, khoa học xã hội (giáo dục, ngôn ngữ, thư viện, luật…), nhân văn, kinh doanh, kinh tế | Claude Sonnet 5.5 medium |
| K3 | Theo kênh: giải test-of-time + chương trình nghiên cứu công đã kết thúc | Kiro, Claude Haiku 5.5 (rẻ, quét) |

**Tiêu chí dừng đề xuất (catalog "đủ" để chuyển sang sàng lọc):**
- C1 Bao phủ: ≥22/26 field có ≥5 mục hoặc lý do "không khả thi" được ghi; tổng ≥200 mục (kể cả ~60 mục P1).
- C2 Chất lượng: ≥40% mục mở nguồn gốc (XM); ≥25% mục có thực tiễn ≤M3.
- C3 Bão hòa: trong 10 mục cuối của mỗi agent, phần lớn lặp lại mẫu đã có (agent tự báo trong `coverage.md`).
- C4 Trùng hai cách tìm: phần mục K3 tìm thấy mà agent theo field cũng có (cùng công trình hoặc cùng mẫu cơ hội). Nếu ≥40%: đủ để chuyển tiếp; nếu <20%: còn vùng trống lớn, chạy thêm một vòng vào đúng vùng trống.
- Giới hạn cứng: tối đa 2 vòng discovery (ràng buộc hạn nộp 05/12).

### P1b — Kết quả: Research Catalog

**Catalog:** [`catalog/research-catalog.md`](catalog/research-catalog.md) (bảng gộp, đã loại trùng) · [`catalog/p1-index.md`](catalog/p1-index.md) (23 thẻ P1) · [`catalog/stats.md`](catalog/stats.md) · dòng đầy đủ trong `d1/`…`d4/`, `k3/catalog.md` · ghi chú phủ trong từng `coverage.md`.

| Chỉ số | Kết quả | Mục tiêu |
|---|---|---|
| Công trình (đã loại trùng) | **309** P1b + 23 thẻ P1 (+ ~35 lead bị loại ở P1) | ≥200 |
| Field OpenAlex có ≥5 công trình | **26/26** | ≥22 |
| Đã mở nguồn gốc (XM) | 72% (223/310 dòng) | ≥40% |
| Thực tiễn ≤ M3 | 65% (200/310) | ≥25% |
| Mã lý do khoảng trống | UX 140 · AB 86 · INST 59 · INF 46 · DATA 36 · BIZ 21 · NR 17 · SE 16 · EXP 13 · UNK 12 · IP 10 | — |

**Coordinator kiểm ngẫu nhiên 7 DOI** (D1 ×3, D3 ×3, D4 ×1) trên OpenAlex: 7/7 khớp tên và năm. D1 và D3 tự phát hiện và loại các DOI sai từ snippet tìm kiếm.

**Theo domain, mẫu cơ hội lặp lại nhiều nhất** (từ ghi chú bão hòa của từng agent):
- *Y sinh (D1, 55):* quy tắc lâm sàng tốt nhưng nằm ngoài EHR; trị liệu số gãy vì mô hình chi trả; nghiên cứu phục hồi chức năng mắc kẹt trên phần cứng đã chết (Kinect, Wii); sàng lọc bằng camera/âm thanh điện thoại; neurofeedback thất bại khi có giả dược.
- *Tự nhiên–kỹ thuật (D3, 66):* solver khoa học Fortran/MATLAB thiếu giao diện (SWAT, MODFLOW, XFOIL, OpenSees, RADIANCE); đo lường bằng cảm biến điện thoại bị bỏ (NoiseTube, Quake-Catcher, iSPEX); định dạng khoa học cũ (FITS, JCAMP-DX); nền tảng bị khai tử (IRAF, Taverna, QIIME 1); phần cứng mở giá rẻ cần phần mềm đi kèm (Foldscope).
- *Máy tính–toán–quyết định (D2, 50):* rải 12 mảng ACM; nhiều thuật toán đã vào thư viện (AB); MCDA/Delphi/DEA có phương pháp nhưng thiếu công cụ dễ dùng.
- *Xã hội–nhân văn (D4, 89):* phương pháp đã kiểm chứng chỉ thiếu đóng gói (Bayesian Truth Serum, list experiment, randomized response, select crowds, Delphi, argument mapping, stylometry, space syntax); nhiều phát hiện tâm lý không tái lập (ego depletion, mindset).
- *Kênh (K3, 50):* giải test-of-time, phần mềm NASA, Cochrane qua Europe PMC, CORDIS.

**Đánh giá tiêu chí dừng:**
- C1 bao phủ ✅ · C2 chất lượng ✅.
- C3 bão hòa: ⚠️ một phần. D1, D3 báo bão hòa rõ (5 mẫu lặp ổn định); D4 bão hòa ở tâm lý/giáo dục, còn khả năng ở Nhân văn và Business; D2 nói rõ **CS và Toán chưa bão hòa toàn ngành** (10 dòng cuối vẫn 8–9 dạng mới).
- C4 trùng hai cách tìm: **tôi đổi cách đo** — ở mức từng công trình trùng 0/50, vì hai lần tìm độc lập trong hàng triệu bài gần như không bao giờ chọn cùng bài, nên tiêu chí ban đầu đặt sai. Ở mức **mẫu cơ hội**: 47/49 dòng của K3 rơi vào mẫu mà các agent theo field đã có (~96%); chỉ 2 mẫu mới (lan tỏa thực hành ít công nghệ ở y tế công cộng và nông nghiệp, ví dụ SODIS, push-pull), vốn không phải sản phẩm phần mềm. Chi tiết: [`catalog/pattern-overlap.md`](catalog/pattern-overlap.md). Đây là nhận định của coordinator (SUY LUẬN).

**Vùng còn bỏ ngỏ (đã biết, có chủ đích hoặc do giới hạn):**
1. **CS, Toán chưa bão hòa** ở mức công trình — nhưng P1 đã đào CS/HCI sâu, nên rủi ro bỏ sót *mẫu* mới thấp hơn rủi ro bỏ sót *bài*.
2. **Phần cứng nặng/phòng lab** (`EXP`): robot công nghiệp, RF/VLSI, cryo-EM, tổng hợp vật liệu, hạt nhân — chỉ ghi nhận, không đào, vì không demo được trong 4 ngày.
3. **Nguồn ngoài tiếng Anh** (tiếng Việt, Trung, Nhật, Nga…), **bằng sáng chế**, **luận văn**, **báo cáo xám** của chính phủ: chưa quét.
4. **Business (vận hành, marketing)** và **Nhân văn** (OCR văn tự hiếm, lưu trữ âm thanh): D4 nói còn khả năng tìm thêm.
5. **Kênh giải thưởng ngoài CS**: phần lớn thất bại (trang 404/403); K3 thay bằng Cochrane/Europe PMC.

**Kết luận của coordinator:** catalog **đủ để chuyển sang sàng lọc**. Lý do: 26/26 field có mặt; ở mức mẫu cơ hội, kênh độc lập gần như không tìm ra mẫu mới; các vùng còn bỏ ngỏ hoặc không build được trong 4 ngày (EXP), hoặc là CS vốn đã được đào sâu ở P1. Vùng đáng cân nhắc bổ sung nếu người dùng muốn thêm một vòng: (3) nguồn ngoài tiếng Anh — đây là lợi thế riêng của một nhóm người Việt, chưa ai trong cuộc thi có khả năng khai thác dễ.

### P1c — Kết quả: nguồn ngoài tiếng Anh, bằng sáng chế, báo cáo xám

| Agent | Phạm vi | Dòng | Ghi chú |
|---|---|---:|---|
| E1 (Gemini Hydrogen) | Nhật (KAKEN, J-STAGE), Hàn (KOASAS, DBpia), Trung (JOS, AAS) | 44 | Nhiều cổng Hàn/Trung chặn bot (WAF, 403, JS) |
| E2 (Claude Sonnet) | Tiếng Việt 27 + Thái/Indonesia/Malaysia/Philippines 13 | 40 | Chưa có giáo dục; chưa truy vấn NAFOSTED, Cục SHTT |
| E3 (Gemini Neon) | Tây Ban Nha/Bồ 11, Pháp 11, Đức 10, Nga 10 | 42 | SciELO, BVS, GEPRIS, CyberLeninka chặn bot; dùng API Crossref/HAL/OpenAIRE thay |
| E4 (Kiro Grok 4.7) | 15 bằng sáng chế hết hạn + 20 báo cáo xám (OSTI, DTIC, NIST, NTRS, JRC) | 35 | 14/15 bằng sáng chế chỉ ở M0 (không ghi chế tạo thử); đa số là phần cứng |

**Kiểm ngẫu nhiên của coordinator:** 9 nguồn P1c (E1 ×2, E2 ×2, E3 ×3, E4 ×3) — 9/9 khớp, trừ 1 trang Fraunhofer chặn bot không kiểm được. E1, E3, E4 tự gắn 100% "đã mở nguồn gốc"; tỷ lệ cao bất thường nhưng mọi mẫu kiểm được đều đúng.

**Catalog tổng:** **470 công trình** (471 dòng, 1 trùng) + 23 thẻ P1 · 26/26 field · 76% đã mở nguồn gốc · 71% thực tiễn ≤ M3. Mã khoảng trống: UX 219 · AB 112 · INST 97 · INF 69 · DATA 56 · EXP 51 · BIZ 33 · SE 28 · NR 23 · IP 13 · UNK 13.

**Vòng này có thêm mẫu cơ hội mới không? (SUY LUẬN của coordinator)**
- Ở mức *ứng dụng cụ thể*: có, nhiều (E1, E3 báo 7–8/10 dòng cuối là ứng dụng mới).
- Ở mức *mẫu cơ hội*: phần lớn rơi vào mẫu P1b đã có (quy tắc/thang điểm lâm sàng thiếu công cụ, mô hình khoa học thiếu giao diện, thay cảm biến đắt bằng xử lý tín hiệu + ML gọn, phần cứng bị khai tử vì kinh doanh). **Ba mẫu con mới:**
  1. **Khoảng trống bản địa hóa:** phương pháp đã kiểm định cho một dân số/ngôn ngữ cụ thể (thang sàng lọc tiền đái tháo đường, PUMA, STAT cho người Việt; sàng lọc tốc độ đọc cho trẻ Brazil) nhưng công cụ chỉ có cho tiếng Anh.
  2. **OCR chữ viết cổ Đông Nam Á** (Nôm, Jawi, Baybayin, Aksara Jawa) — lấp đúng vùng D4 đã báo bỏ ngỏ.
  3. **Tri thức truyền thống** (lịch, thời tiết dân gian) — bằng chứng thường yếu (NR).
- E4 cho thấy bằng sáng chế hết hạn là kênh *hợp pháp để dùng tự do* nhưng gần như toàn phần cứng; ít khả năng thành demo phần mềm 4 ngày.

**Kết luận:** catalog đủ đại diện để chuyển sang sàng lọc. Vùng còn bỏ ngỏ sau hai vòng: giáo dục ở Đông Nam Á, chữ Chăm/Thái cổ, NAFOSTED/sáng chế Việt Nam, các cổng Hàn/Trung chặn bot, CS/Toán ở mức bài. Không vùng nào trong số này có dấu hiệu chứa một *mẫu* cơ hội khác hẳn những gì đã có.

### P2 — Sàng lọc theo phễu (đã duyệt ~12:55, dừng trước S4)

| Bước | Việc | Ai làm | Đầu ra dự kiến |
|---|---|---|---|
| S1 | Lọc tự động theo mã khoảng trống: bỏ dòng **chỉ** có AB, NR, SE, EXP, INST, UNK (không kèm UX/INF/BIZ/DATA/IP) | Script coordinator | 471 → **297** dòng + 23 thẻ P1 ≈ 320 |
| S2 | Ba cổng cho từng dòng: **G1** Resurrection trung thực · **G2** PoC phần mềm 4 ngày có tiêu chí đo được · **G3** giấy phép/pháp lý. **3 model khác họ chấm độc lập** cùng một bộ dòng; giữ dòng đạt ≥2/3 | Codex medium (theo chỉ đạo: Codex dành cho sàng lọc) + Claude Sonnet + Kiro Grok 4.7 | ≈ 30–50 dòng; đo độ đồng thuận giữa 3 model |
| S3 | Viết thẻ ứng viên đầy đủ cho ~15–20 dòng mạnh nhất, chấm **cả hai rubric**, ghi bằng chứng ủng hộ/phản bác và giả định chưa kiểm | Codex + Claude (chia đôi) | Longlist có điểm |
| S4 | Phản biện chéo + Kiro kiểm toán claim then chốt + một Opus red team | P3 | Top 3 (P4) |

Mục tiêu của S2 dùng ba model độc lập: tránh việc một model duy nhất loại nhầm cả một vùng, và cho người dùng thấy dòng nào gây bất đồng.

#### S2 — Kết quả ba cổng ([`p2/survivors.json`](p2/survivors.json), bảng từng rater: [`r1`](p2/r1/gates.md) Codex · [`r2`](p2/r2/gates.md) Claude · [`r3`](p2/r3/gates.md) Kiro Grok)

| Rater | Qua G1 | Qua G1+G2 |
|---|---:|---:|
| r1 Codex medium | 59 | 36 |
| r2 Claude Sonnet | 73 | 44 |
| r3 Kiro Grok 4.7 | 91 | 61 |

- Đồng thuận G1 từng cặp: 87–90% (276–286/319). Grok dễ dãi nhất, Codex chặt nhất.
- **42 dòng qua** (≥2/3 rater cho qua G1 và G2, không ai đánh G3 = F); **23 dòng cả 3 đồng ý**.
- ⚠️ Thẻ P1 chiếm 12/42 dòng qua (29%) trong khi chỉ là 23/319 dòng đầu vào (7%). Có hai cách giải thích chưa tách được: P1 đã đào sâu nên bằng chứng tốt hơn thật, hoặc rater được lợi vì thẻ P1 có nhiều chữ hơn một dòng catalog. S3 kiểm lại cả hai nhóm bằng cùng một chuẩn.

**9 cụm trong 42 dòng qua** (S3 viết 18 thẻ, gộp dòng gần trùng vào một thẻ):

| Cụm | Thẻ S3 | Người viết |
|---|---|---|
| Phương thức nhập liệu trợ năng đã chết | Vocal Joystick · SUPPLE++ · EdgeWrite (+găng tay Bell Labs, bằng sáng chế hết hạn) · PLUMB | s3b Claude |
| Công cụ lập trình đã chết | Whyline · Debugger Canvas (+Pip) · CoScripter | s3a Claude |
| Phần mềm khoa học bị bỏ | Taverna · OpenCFU · IRAF (+QIIME 1, RasMol) | s3a Claude |
| OCR chữ viết đã chết | Nôm (NomNaOCR + Kim Hán Nôm) · Baybayin (+Jawi) | s3k Kiro Grok |
| Phục hồi chức năng trên phần cứng đã chết | Kinect/Wii → webcam | s3b Claude |
| Ký hiệu AAC | Blissymbolics + W3C WAI-Adapt | s3k Kiro Grok |
| Đo lường cộng đồng bằng điện thoại | Quake-Catcher (+NoiseTube) | s3k Kiro Grok |
| Nền tảng/giao diện bị khai tử | Pad++ (+Many Eyes) · Classic Mac Type/Creator | s3k Kiro Grok |
| Hệ chuyên gia / tutor | MYCIN (nhánh giáo dục) + Keller PSI | s3b Claude |

Không viết thẻ (vẫn giữ trong danh sách qua): Dedalus, iRRAM, ASCEND, TokenX, nhận diện cử chỉ (Hàn), Hinoki, prediction markets, actuator giọng nói, nhận diện chỉ huy dàn nhạc, Robust Links (trùng hướng link chết đã bị loại), SenseCam, Jigsaw.

**Đổi người viết:** quota 5 giờ của Codex đã dùng 94% → phần S3 dành cho Codex giao cho một Claude thứ hai (theo quy tắc người dùng đã đặt).

#### S3 — Kết quả 18 thẻ (thẻ đầy đủ: [`s3a`](p2/s3a/cards.md) · [`s3b`](p2/s3b/cards.md) · [`s3k`](p2/s3k/cards.md))

Điểm 1–5 do người viết thẻ chấm; coordinator quy đổi thang 100 theo cả hai rubric. **Không thẻ nào đạt STRONG.**

| # | Ứng viên | Verdict | Rubric gốc | Rubric chỉnh | Điều kiện / phép thử quyết định (rẻ nhất) | Lý do chính |
|---|---|---|---:|---:|---|---|
| 1 | **Vocal Joystick / VoiceDraw trên web** (UW 2005–2011) | CONDITIONAL | 77 | 72 | Spike một buổi: phân loại nguyên âm/formant qua micro laptop đạt ≥85% cho 4 hướng | Không có công cụ điều khiển liên tục bằng giọng nào còn được duy trì (Project Gameface archive 2024; Parrot.PY chỉ lệnh rời rạc). Người hưởng lợi chỉ có bằng chứng gián tiếp |
| 2 | **PLUMB/AudioGraf → khám phá sơ đồ Mermaid bằng âm thanh** cho người mù | CONDITIONAL | 70 | 70 | Demo phải khác rõ so với đọc mã Mermaid thô bằng screen reader | Có bằng chứng nhu cầu (nghiên cứu TADA n=15, issue trên repo Mermaid); khoảng trống hẹp vì olli-diagram đã có nền |
| 3 | **EdgeWrite cho tay cầm/joystick xe lăn** (+ găng tay Bell Labs 1983) | CONDITIONAL (yếu) | 74 | 68 | Tìm ≥3 lời kể ngôi thứ nhất của người dùng joystick xe lăn/tay cầm cần gõ chữ | Dễ làm, đo được WPM; người hưởng lợi yếu, Microsoft đang làm bàn phím gamepad |
| 4 | **Web Whyline** — "vì sao click này không làm gì?" | CONDITIONAL | 69 | 67 | ~1 giờ: 5 bug cài sẵn, Whyline phải thắng coding agent + chrome-devtools-mcp | Hiệu ứng gốc lớn (nhanh hơn 2–7,8×) nhưng agent 2026 đang lấn vùng này |
| 5 | **Blissymbolics + W3C WAI-Adapt Symbols** | CONDITIONAL | 68 | 65 | Một buổi tối: 50 câu đa nghĩa, LLM gán ký hiệu đúng hơn tra từ điển ≥15 điểm %; video không tuyên bố lâm sàng | Spec W3C vẫn kẹt, gần như không có hiện thực; licence BCI là CC BY 4.0 (đã kiểm); kho `bci-av` vừa ra 23/11/2026 |
| 6 | Nhận diện file Mac Classic (Type/Creator) | CONDITIONAL | 60 | 56 | 1 giờ: nếu What the .SIT!? đã hiện Type/Creator → dừng | Chỉ còn khoảng trống báo cáo provenance cho người lưu trữ |
| 7 | Kinect/Wii phục hồi thăng bằng → webcam | WEAK | 58 | 56 | | Hiệu ứng low-certainty (Cochrane 2016), vùng webcam-rehab đông, rủi ro tuyên bố y tế |
| 8 | OpenCFU đếm khuẩn lạc trên trình duyệt | WEAK | 55 | 58 | | WeCFU đã làm trên trình duyệt |
| 9 | SUPPLE++ tái tạo UI theo năng lực vận động | WEAK | 51 | 50 | | Google NAI 2026; cộng đồng a11y phản đối "overlay" |
| 10 | OCR chữ cổ Baybayin/Jawi | WEAK | 49 | 49 | | Model Kraken Jawi đã công khai (CER 3,7%) |
| 11 | CoScripter | WEAK | 49 | 47 | | EasyAgent, Browser Autopilot, Testsigma đã có "câu chữ vừa đọc vừa chạy" |
| 12 | Taverna → CWL | WEAK | 48 | 42 | | Chuyển đổi không cứu được workflow vì web service nó gọi đã chết |
| 13 | MYCIN (nhánh giáo dục) | WEAK | — | — | | Lặp mô thức **ELIZA EXHUMED — đã thắng Kiroween 2025** |
| 14 | **OCR Hán-Nôm** | **DEAD** | 47 | 47 | | **Kim Hán Nôm (HCMUS, 2025) đã có app iOS/Android + web + API** làm OCR, phiên âm, ảnh ngoài trời |
| 15 | Debugger Canvas / Code Bubbles | WEAK | 43 | 43 | | Code Bubbles vẫn có commit 20/11/2026 — không chết |
| 16 | Quake-Catcher / NoiseTube | DEAD | 42 | 43 | | MyShake, NoiseCapture đang làm |
| 17 | Pad++ / Many Eyes | DEAD | 42 | 43 | | Ý tưởng đã nằm trong sản phẩm hiện tại |
| 18 | IRAF (+QIIME 1, RasMol) | DEAD | 36 | 38 | | IRAF v2.18.2 phát hành 09/09/2026 — không chết |
| — | Keller PSI | DEAD | — | — | | Thiếu khoảng trống và người hưởng lợi |

**Đối thủ cùng cuộc thi (đã tìm trên Devpost/dev.to):** không thấy dự án Kiroween nào về điều khiển bằng giọng liên tục, nhập liệu joystick, sơ đồ âm thanh, hay Whyline. Có ELIZA EXHUMED (thắng 2025, làm hồi sinh chatbot cũ) → giết hướng MYCIN; hai debugger AI 2025 không trùng cơ chế Whyline.

**Nhận định của coordinator sau P2 (SUY LUẬN):**
1. **Mở rộng discovery không tìm ra ứng viên tốt hơn — nhưng nó xác nhận một mẫu.** 470 công trình từ 26 field và 6 ngôn ngữ, qua 3 model độc lập, hội tụ về đúng cụm mà P1 đã thấy: **prototype HCI/trợ năng 2003–2011 bị gác vì hạ tầng lúc đó** (engine C++ cài tay, driver, trace nặng), nay trình duyệt + Web Audio + LLM hạ được rào cản. 5/6 thẻ CONDITIONAL thuộc cụm này. Ứng viên mới từ catalog rộng (khoa học tự nhiên, y sinh, nguồn ngoài tiếng Anh) đều chết ở S3 vì "thứ đã chết" hóa ra vẫn sống hoặc đã có người làm (IRAF, Code Bubbles, Kim Hán Nôm, WeCFU, MyShake).
2. **Câu hỏi về thiên lệch P1 đã có câu trả lời một phần:** thẻ P1 sống sót vì bằng chứng thật sự kỹ hơn (P1 đã kiểm đối thủ, S3 kiểm lại và vẫn đứng). Nhưng s3a, s3b **dùng lại số liệu của W1** mà không mở lại PDF — độ độc lập ở phần số liệu nghiên cứu còn yếu.
3. **Điểm yếu chung của mọi ứng viên còn sống:** bằng chứng người hưởng lợi ngoài paper ở mức 2/5. Đây là lỗ hổng mà các run trước cũng chết ở đó.
4. **Không cần thêm nghiên cứu bàn giấy.** Mỗi ứng viên CONDITIONAL có một phép thử rẻ (1 giờ – 1 buổi tối) quyết định nó sống hay chết. Bước tiếp theo hiệu quả nhất là chạy các phép thử đó, không phải viết thêm thẻ.

### S4 — Kết quả spike (ngưỡng đặt trước khi chạy)

| Spike | Đo gì | Kết quả | Verdict |
|---|---|---|---|
| **Vocal Joystick** ([report](spikes/vj/REPORT.md)) | Phân loại 4 nguyên âm sau hiệu chỉnh ≤30 s; độ trễ | Hillenbrand 1995, 93 người thật: 93,0% (bộ khai báo trước), 98,6% (bộ chọn sau khi xem); Chromium thật + micro giả 8 người: **93,6%**, kém nhất 87,3%; độ trễ **~43 ms** p95; nhiễu 0 dB: 83,6% | **PASS có điều kiện** — chưa thử giọng người dùng qua micro laptop |
| ↳ VJ + EdgeWrite | Gõ chữ không tay | 4 hướng không gõ được s, v, x, z; ước tính 5–11 từ/phút | **Thêm phạm vi > thêm giá trị** — không ghép vào MVP |
| **Bliss** ([report](spikes/bliss/REPORT.md), [LLM](spikes/bliss/COORDINATOR-LLM-STEP.md)) | LLM chọn ký hiệu cho từ đa nghĩa, 50 câu | gpt-5.6-luna và Claude Haiku **98%** vs tra từ điển 48%, Lesk 60%; ID `bci-av` = ID registry W3C; `bci-av` không có chức năng văn bản → ký hiệu | **PASS** (bài test gần mức trần; giấy phép BY/BY-SA còn mâu thuẫn) |
| **Whyline** ([report](spikes/whyline/REPORT.md), [baseline](spikes/whyline/baseline/COORDINATOR-BASELINE.md)) | Bộ truy vết vs coding agent | Tracer 5/5, overhead ≤1,56×, nhưng **0/3 bug ngoài mẫu**; Codex gpt-6.2-sol medium **5/5 + 2/2** chỉ từ code, trung vị 38 s | **FAIL Q2** — lợi thế chỉ còn ở giao diện |

### P4 — Rerank cuối ([`final/rerank-codex.md`](final/rerank-codex.md), Codex gpt-6.2-sol high, 5 tiêu chí chính thức, mỗi tiêu chí /10)

| # | Ứng viên | Bằng chứng | Impact | Tech+Kiro | Design | Innovation | Presentation | Tổng | Tin cậy |
|---|---|---|---:|---:|---:|---:|---:|---:|---|
| 1 | **Vocal Joystick / VoiceDraw web** | spike | 5 | 8 | 7 | 7 | 9 | **36** | trung bình |
| 2 | Bliss + WAI-Adapt | spike | 5 | 7 | 6 | 7 | 7 | 32 | trung bình (cổng chủ đề: rủi ro) |
| 3 | PLUMB → Mermaid âm thanh | bàn giấy | 7 | 6 | 6 | 5 | 6 | 30 | thấp |
| 4 | EdgeWrite gamepad | bàn giấy | 4 | 6 | 5 | 5 | 7 | 27 | thấp |
| 5 | Web Whyline | spike (dừng) | 4 | 6 | 6 | 4 | 6 | 26 | trung bình |
| 6 | Classic Mac Type/Creator | bàn giấy | 5 | 5 | 5 | 4 | 5 | 24 | thấp |

**Đề xuất:** Vocal Joystick / VoiceDraw trên web, **sau khi** qua live test giọng thật (≥85% khung có tiếng, ≤20% khung bị loại). **Điều kiện chuyển sang Bliss:** VJ vẫn dưới ngưỡng sau một lần thử lại với 4 âm tự chọn.

## Nhật ký quyết định

| Thời điểm | Quyết định / thay đổi nhận định | Lý do |
|---|---|---|
| 29/11 P0 | Chia 5 lane theo **nguồn gốc nghiên cứu**, không theo lĩnh vực | Brief yêu cầu không giới hạn lĩnh vực; chia theo nguồn gốc giúp các lane ít trùng nhau và mỗi lane có một câu hỏi "vì sao chưa được ứng dụng" khác nhau |
| 29/11 P0 | Đề xuất chỉnh rubric (xem dưới), **chấm song song cả rubric gốc và rubric chỉnh** | Không tự ý thay quyết định của người dùng; để người dùng thấy xếp hạng có nhạy với thay đổi rubric hay không |
| 29/11 ~16:15 | **Rerank cuối: Vocal Joystick / VoiceDraw web #1 (36/50)**, Bliss #2 (32/50); Whyline loại | Spike: VJ 93,6% trong Chromium thật, Bliss 98% nhưng test gần trần + giấy phép mâu thuẫn, Whyline thua Codex 5/5 chỉ từ code. EdgeWrite không ghép (thêm phạm vi > giá trị) |
| 29/11 ~13:25 | **Duyệt spike** cho Vocal Joystick, Whyline, Bliss; không thêm discovery hay rerank nhiều agent | Người dùng: rerank tiếp theo phải dựa trên bằng chứng thực nghiệm và rubric chính thức Kiroween; đánh giá biến thể VJ + EdgeWrite nhưng không mặc định ghép là tốt hơn; agent được đề xuất hướng khác |
| 29/11 ~13:10 | **P2 kết thúc: 0 STRONG, 6 CONDITIONAL**; dừng trước S4 như đã duyệt | Catalog rộng hội tụ về cụm prototype HCI/trợ năng bị gác vì hạ tầng; ứng viên mới từ các field khác chết ở bước kiểm "thứ đã chết có thật chết không" |
| 29/11 ~12:55 | **Duyệt P2 S1→S3**; S1 lọc tự động 471→319 dòng ([`p2/s1-input.md`](p2/s1-input.md)) | Bỏ 174 dòng chỉ có mã AB/NR/SE/EXP/INST/UNK: đã bị hấp thụ, không tái lập, cần phòng lab hoặc vướng thể chế thuần túy |
| 29/11 ~12:28 | **Thêm vòng P1c nguồn ngoài tiếng Anh** trước khi sàng lọc | Người dùng chọn. 4 agent: E1 Trung/Nhật/Hàn (Gemini Hydrogen, Pro), E2 tiếng Việt + Đông Nam Á (Claude Sonnet medium), E3 Tây Ban Nha/Bồ/Pháp/Đức/Nga (Gemini Neon, API), E4 bằng sáng chế hết hạn + báo cáo xám (Kiro Sonnet). Codex nghỉ để giữ quota |
| 29/11 ~12:30 | C4 đổi từ trùng *công trình* sang trùng *mẫu cơ hội* | Trùng công trình = 0/50 là kết quả tất yếu của không gian quá lớn, không đo được bão hòa; ghi rõ là coordinator đã sửa tiêu chí của chính mình |
| 29/11 ~12:20 | K3 vòng 2 đổi model Haiku → Sonnet 5.5 | Vòng 1 thất bại do đoán URL và dừng sớm (20 dòng, 10% XM); credits Kiro dư |
| 29/11 ~12:05 | **Không chạy P2; mở P1b Discovery rộng → Research Catalog** | Người dùng: không gian bị thu hẹp quá sớm. Coordinator xác nhận lệch: ~80% ứng viên P1 thuộc CS/HCI. Longlist P1 giữ làm một phần catalog, không còn là trọng tâm mặc định |
| 29/11 P1 | W2 và W4 được giao thêm lượt 2 | W2 lượt 1 chỉ quét một cụm (ảnh/tài liệu); W4 bỏ sót nhiều can thiệp. Kết quả lượt 2: không thêm ứng viên mạnh, W4-O1 trượt G1 |
| 29/11 P1 | Điểm "bằng chứng người hưởng lợi" bị coordinator hạ cho mọi ứng viên | Không ứng viên nào có lời kể ngôi thứ nhất; paper chứng minh hiệu ứng, không chứng minh nhu cầu |
| 29/11 P0 | Bắt buộc ghi "vì sao khoảng trống tồn tại" có bằng chứng cho mọi ứng viên | Nguyên tắc brief: nghiên cứu chưa ứng dụng ≠ cơ hội tốt. Lý do của khoảng trống quyết định khả năng ta lấp được nó |

## Thiết kế run

### Ý tưởng chính

Các run trước chết chủ yếu ở hai chỗ: thiếu người dùng ngôi thứ nhất (Q2) và đối thủ đã làm phần lõi, kể cả đối thủ cùng cuộc thi (xem [re-triage 29/11](../2026-11-29-rejected-retriage/synthesis/report.md)). Hướng research-driven có một lợi thế tiềm năng: **nghiên cứu đã có dữ liệu chứng minh lợi ích**, nên câu hỏi "có giá trị không" được trả lời một phần bằng paper. Nhưng nó có một rủi ro riêng: khoảng trống nghiên cứu–thực tiễn thường tồn tại vì lý do tốt (không tái lập được, hiệu ứng nhỏ ngoài phòng lab, đã bị sản phẩm lớn hấp thụ). Run này được thiết kế để tìm ra lý do đó sớm.

Góc Resurrection tự nhiên nhất: **nghiên cứu/prototype từng bị bỏ dở được làm sống lại bằng công nghệ 2026** (lane L1, L5). Các lane L2–L4 cho phép tìm cơ hội mạnh về giá trị nhưng phải tự chứng minh độ hợp Resurrection.

### Năm lane P1 (độc lập)

| Lane | Câu hỏi | Agent đề xuất | Lý do chọn model |
|---|---|---|---|
| L1 `w1` | Prototype học thuật 1965–2018 bị gác lại; lý do gác còn đúng năm 2026 không? | agy Pro, Gemini 4 Hydrogen high | Quy ước cũ của người dùng cho route Pro; lane cần phán đoán lịch sử |
| L2 `w2` | Paper 2020–2026 có code/artifact nhưng chưa thành công cụ; đọc repo xem khó cỡ nào | Codex (gpt-6.x-sol) medium | Đọc mã/cơ chế là thế mạnh của Codex; quota hiện 58%/5h, 59%/tuần |
| L3 `w3` | Tài liệu meta về khoảng trống nghiên cứu–thực tiễn (systematic review, barriers, chuẩn chưa được hiện thực) | agy API, Gemini 4 Neon medium | Chủ yếu là quét rộng → model rẻ theo quy tắc tiết chế route API |
| L4 `w4` | Can thiệp có bằng chứng mạnh (meta-analysis) nhưng công cụ đời thường chưa làm đúng | Claude Sonnet 5.5 (claude-pro.sh) | Cần đọc kỹ effect size/replication; không cần Opus |
| L5 `k1` | Nghiên cứu của lab công nghiệp bị khai tử vì lý do kinh doanh; đối thủ cùng cuộc thi | Kiro custom agent, model khác họ (Grok 4.7 như run Kindle) | Thêm một họ model; Kiro là công cụ của cuộc thi, có quyền hạn cưỡng chế bằng config |

P2 dự kiến: mỗi worker phản biện ứng viên top của một lane khác; K2 = Kiro evidence-auditor + 2 verifier khác họ (GPT, Haiku) kiểm các claim quyết định xếp hạng. P3: một Claude Opus high làm red team + tổng hợp.

### Rubric

**Rubric gốc của người dùng** (giữ nguyên, sẽ chấm):

| Tiêu chí | Trọng số |
|---|---:|
| Giá trị ứng dụng thực tế | 20% |
| Khoảng trống nghiên cứu – thực tiễn | 20% |
| Tính khả thi kỹ thuật | 15% |
| Mức độ phù hợp với Kiroween | 15% |
| Độ tin cậy của nghiên cứu | 10% |
| Khả năng tái lập kết quả | 10% |
| Tính khác biệt với giải pháp hiện có | 10% |

**Phản biện và rubric chỉnh đề xuất** (chấm song song, người dùng quyết định dùng cái nào):

1. **Kiroween fit nên là cổng, không phải 15% có thể bù.** Rules §6: vòng 1 xét đạt/không đạt về chủ đề. Một ứng viên 5/5 mọi mặt nhưng không hợp Resurrection sẽ bị loại ở vòng 1; trọng số 15% cho phép nó vẫn xếp hạng cao. → Cổng G1: hợp Resurrection một cách trung thực (không gượng ép).
2. **Thiếu "bằng chứng người hưởng lợi".** Đây là nguyên nhân giết ý tưởng nhiều nhất ở các run trước (Q2). Paper chứng minh *hiệu ứng*, không chứng minh *có người muốn dùng công cụ*. → Thêm tiêu chí 10%.
3. **"Độ tin cậy nghiên cứu" và "khả năng tái lập" chồng nhau một phần.** Giữ cả hai nhưng định nghĩa tách: độ tin cậy = chất lượng bằng chứng gốc (n, replication, venue); tái lập = *chúng ta* có thể tái hiện kết quả trong demo không (code/data có sẵn, chạy được trên máy thường).
4. **Khả thi cần tính theo 4 ngày, không theo nguyên tắc chung.** → Cổng G2: PoC chạy được, có tiêu chí thành công đo được, trong ~4 ngày với 1–3 người.
5. Cổng G3: giấy phép/pháp lý cho phép dùng code/data/paper trong repo công khai OSI.

| Tiêu chí (rubric chỉnh) | Trọng số |
|---|---:|
| Cổng G1 Resurrection · G2 PoC 4 ngày · G3 giấy phép | đạt/không đạt |
| Giá trị ứng dụng thực tế | 20% |
| Khoảng trống nghiên cứu – thực tiễn (có lý do được chứng minh) | 15% |
| Tính khả thi kỹ thuật | 15% |
| Bằng chứng người hưởng lợi (ngoài paper) | 10% |
| Độ tin cậy của nghiên cứu | 10% |
| Khả năng tái lập (bởi chúng ta, trong demo) | 10% |
| Tính khác biệt (gồm đối thủ cùng cuộc thi) | 10% |
| Sức mạnh demo/trình bày theo 5 tiêu chí giám khảo | 10% |

Điểm là **dự đoán có điều kiện** của nhóm nghiên cứu, không phải điểm giám khảo.

### An toàn và chi phí

- Worker chỉ đọc web và ghi trong thư mục riêng; không chạy code tải về, không cài đặt, không liên hệ ai (`prompts/common-rules.md`). Cô lập của worker Orca là **theo prompt**, không cưỡng chế (đã ghi ở các run trước); Kiro chạy không cờ trust nên quyền được cưỡng chế bởi headless.
- Route Gemini API trả theo lượt: chỉ một worker (Neon medium). Kiro credits: run trước dùng 56,22/4000.
- Tái lập kết quả (chạy code của paper) chỉ ở P3, trong sandbox, sau khi người dùng duyệt riêng.

## Hồ sơ

- Prompt: [`prompts/`](prompts/) (common-rules, w1–w4, k1)
- Nhật ký thực thi: [`coordinator/execution-log.md`](coordinator/execution-log.md)
- Output worker: `w1/`…`w4/`, `k1/` (findings, signals, challenges)
