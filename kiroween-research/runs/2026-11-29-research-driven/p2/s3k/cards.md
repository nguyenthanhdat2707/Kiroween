# s3k · Thẻ ứng viên P2 S3

Ngày truy cập: 2026-11-29. Không chạy mã, không cài đặt. Số liệu chỉ ghi khi mở được trang chứa số đó. Snippet tìm kiếm ghi **SN**. PDF `application/pdf` bị từ chối bởi công cụ đọc, nên không nâng nhãn.

Sáu thẻ, đúng sáu mục assignment. Hàng liên quan được gộp khi cùng một lý do giết hoặc cùng một điều kiện, và nói rõ ở đầu thẻ.

Tìm đối thủ cùng cuộc thi: truy vấn web `Kiroween 2025 2026 Devpost` cộng chủ đề Baybayin, Nom, Bliss, seismic, Many Eyes. Trang đầu trả về cổng [Kiroween 2025](https://kiroween-2025.devpost.com/), [luật 2026](https://kiroween.devpost.com/rules), và các bài không cùng chủ đề (Chronos, Ghost Detector, Avatar Maker, NecroSpec, Runtime Sentinel). **CHƯA RÕ** ngoài trang đầu. Không thấy bài Kiroween 2025/2026 về sáu chủ đề này trong kết quả đã mở.

---

### s3k-O1 · Hán-Nôm OCR — gộp E2-011 và E2-010

Gộp vì E2-010 là hệ thống đang chạy của đúng bài toán E2-011. Không phải hai sản phẩm.

- **Research:**
  - **ĐÃ XÁC MINH** abstract qua Semantic Scholar Graph API, DOI `10.1109/RIVF55975.2022.10013842`, Dang et al., RIVF 2022, *NomNaOCR*. Abstract ghi 2.953 trang viết tay từ Vietnamese Nôm Preservation Foundation, 38.318 patch, detection DBNet **F1 tới 99,65%** trên tập validation, recognition CRNN **29,41% sequence** và **84,73% character**. Abstract không ghi n của tập validation, không ghi baseline ngoài các model đó. API báo **6 citations**. PDF IEEE đóng (`openAccessPdf` rỗng). Chưa đọc replication; một query Semantic Scholar search trả HTTP 429.
  - README repo [ds4v/NomNaOCR](https://github.com/ds4v/NomNaOCR) (raw, cùng ngày) khớp 2.953 trang và 38.318 patch, và trích câu VNPF “less than 100 scholars”. Đó là câu trong README, **không** phải trang VNPF đã mở.
  - **E2-010, ĐÃ XÁC MINH trang trường, không phải paper có n:** [bài HCMUS](https://en.hcmus.edu.vn/ai-unlocks-han-nom-heritage-opening-the-door-to-a-millennium-of-knowledge-for-wider-public-access/) dẫn nhóm Đinh Điền, CLC. Dataset tự báo: 200.000 trang scan, 200.000 ảnh OCR gán nhãn, 750.000 cặp song ngữ, hơn 1 triệu câu đơn ngữ. Phiên âm văn bản lĩnh vực phổ biến **trên 99%**; OCR ảnh scan Khải chất lượng cao **trên 95%**. Bia mòn, chữ viết tay, thư pháp lạ “still require expert review”. Không có bảng test, không có n, không có baseline độc lập trong bài báo chí này. Research của Kim: **M3 tự báo**. NomNaOCR research: **M3** (dataset + pipeline, accuracy recognition còn thấp).
- **Problem & beneficiaries:** Người không đọc được Hán-Nôm muốn đọc sắc phong, hoành phi, gia phả, bản in cổ. Bài HCMUS dẫn Hội bảo tồn di sản Hán Nôm: hơn 90% tài liệu chưa dịch Quốc ngữ. **SUY LUẬN** nhu cầu là thật với thư viện, họ tộc, người thăm di tích. **CHƯA RÕ** số người sẽ dùng một app mới khi Kim đã có. Không mở thread diễn đàn người dùng trong lượt này. App Store không hiện review.
- **Practice status:** **M4 cho Kim, M3 cho NomNaOCR.**
  - GitHub API `ds4v/NomNaOCR`: 151 stars, push `2024-06-11T17:15:32Z`, MIT, không archive, 0 issue mở. Demo Streamlit được README trỏ tới.
  - [App Store Kim Hán Nôm](https://apps.apple.com/us/app/kim-h%C3%A1n-n%C3%B4m/id6738937009), seller Dien Dinh, CLC, free, version 1.0.7 “Oct 20” (năm không in trên đoạn đã đọc). Mô tả gồm phiên âm, dịch nghĩa Hán, OCR ảnh tài liệu, và nhận chữ trên ảnh ngoài trời (đình, chùa). Bài HCMUS nêu web `https://tools.clc.hcmus.edu.vn/` cộng Android/iOS và API. Trang web tool không được đọc thành nội dung trong lượt này.
- **Why the gap exists:** Khoảng trống 2022 (recognition sequence 29%) là khoảng trống model. Khoảng trống sản phẩm cho bản sạch và ảnh Khải **đã bị Kim lấp**. Phần còn lại là bia mòn và chữ xấu: **DATA + chuyên gia**, không phải UX bốn ngày. **SUY LUẬN** từ chính giới hạn mà bài HCMUS viết.
- **What changed:** VLM và dataset mở không đổi kết luận. Công cụ đại học đã ra đời sau NomNaOCR. Không có lý do để clone.
- **Resurrection fit:** Chữ Nôm không còn là chữ viết đời sống. Góc hồi sinh **trung thực**. Sản phẩm thì không: đang có hệ đang chạy làm đúng việc đó.
- **4-day PoC:** Không xây. Một demo bọc NomNaOCR sẽ thua số 29% sequence so với tuyên bố >95% của Kim, và không có holdout có phép để phản bác Kim. Tiêu chí giả định (“CER thấp hơn Kim trên 30 ảnh bia”) **không đo được** trong bốn ngày vì không có nhãn chuyên gia và không có quyền ảnh.
- **Strongest alternative:** Kim Hán Nôm (web theo bài trường + app iOS đã mở). NomNaOCR/NomNaSite là baseline học thuật yếu hơn trên recognition. PaddleOCR fine-tune Sino-Vietnamese (arXiv `2510.04003`, snippet: exact accuracy 37,5% → 50,0%) là nhánh khác, **chưa mở PDF**, không dùng làm số đã xác minh.
- **Same-contest rivals:** Không thấy trên trang kết quả Kiroween/Devpost đã tìm. **CHƯA RÕ** ngoài trang đầu.
- **Licence/legal:** Code NomNaOCR MIT theo API. Ảnh lấy từ VNPF bằng Automa theo README. **CHƯA RÕ** quyền tái phân phối scan và bản dịch. App Kim: “Copyright © Computational Linguistics Center (CLC)”. Không được nhét scan Truyện Kiều/sử ký vào demo nếu chưa có giấy phép nguồn. Không phải claim y tế.
- **Evidence against:** Số >95%/>99% là tự báo, chưa có audit độc lập. NomNaOCR detection 99,65% không kéo theo đọc được câu (29,41% sequence). “Ít hơn 100 học giả” chỉ là trích dẫn trong README.
- **Unverified assumptions:** Kim có thật sự >95% trên ảnh lạ hay không. Phase 3 dịch nghĩa chưa xong có tạo khoảng trống demo hay không. Quyền dataset.
- **Scores 1–5:** Value 4 (di sản thật, nguồn trường mô tả quy mô lớn) · Gap 1 (app đang làm OCR, phiên âm, ảnh ngoài trời) · Feasibility 2 (không đo thắng Kim trong bốn ngày) · Kiroween fit 3 (chữ chết thật, sản phẩm thì không chết) · Research credibility 3 (abstract NomNaOCR rõ, số Kim không có n) · Reproducibility 2 (PDF đóng, ảnh nguồn không rõ quyền) · Differentiation 1 · Beneficiary evidence 3 (bài trường và hội, chưa có lời người dùng) · Demo/presentation strength 2 (giám khảo mở được app có sẵn).
- **Verdict:** **DEAD.** Lý do duy nhất quan trọng: đã có hệ thống công khai, có app, làm cùng việc một demo bốn ngày định làm.

---

### s3k-O2 · OCR chữ chết Đông Nam Á — gộp E2-032 và E2-031

Gộp vì cả hai chết bởi cùng một kiểu bằng chứng: artifact nhận dạng đã public, chữ không “chết trơn”, và demo bốn ngày chỉ là port. Không gộp thành một sản phẩm (Baybayin và Jawi là hai độc giả).

- **Research:**
  - **Baybayin, E2-032.** Trang Philippine Journal of Science trả HTTP 403. **Không xác minh** accuracy của bài block-level 2022. ABS-CBN (snippet) xác nhận nhan đề và tác giả Rodney Pino, Renier Mendoza, không có số. Bài gần: PeerJ character SVM, PubMed snippet liệt kê bốn classifier khoảng 98,5% / 96,51% / 95,8% / 100% accuracy. ResearchGate snippet cho word system **97,9%**. **SN**, chưa mở full text, không rõ n và baseline ngoài “prepared character/word images”. Đây không phải accuracy trên bản in thế kỷ 17 ngoài hiện trường.
  - Repo [rbp0803/An-OCR-System-for-Baybayin-Scripts-using-SVM](https://github.com/rbp0803/An-OCR-System-for-Baybayin-Scripts-using-SVM): API ngày 2026-11-29, GPL-3.0, **3 stars**, push **2021-02-26**, MATLAB. **MaBaybay-OCR / SoftwareX 2025: không tìm thấy trang primary trong lượt này. CHƯA RÕ.**
  - **Jawi, E2-031.** PDF `https://jawi.budaya.sg/dh2025.pdf` và bản redirect từ `culturalheritagenus.github.io` đều là `application/pdf`, công cụ không đọc. Snippet trang đó nói CER **8,66%** và word-sense **99,2%**. Baseline catalog “Arabic OCR 70,89% CER” **không được mở ở mục chứa số**. Nhãn **SN**.
  - **ĐÃ XÁC MINH model card khác, cùng nhóm:** [culturalheritagenus/Jawi-OCR-Kraken-v1](https://huggingface.co/culturalheritagenus/Jawi-OCR-Kraken-v1). CER validation **2,7%**, hold-out **3,7%**, so với Kraken Arabic in sẵn khoảng **20% CER** trên cùng chất liệu. Khoảng **1.800 dòng** (1.600 dòng vàng từ *Utusan Melayu* và *Warta Malaya*, hai người chép, cộng 200 dòng synthetic). Train ~10 giờ trên một H100. Model **chỉ nhận dạng dòng đã crop**, không segment trang. Không phải số Qwen2-VL trong assignment. Research maturity: **M3** (model public). Chưa thấy replication độc lập.
- **Problem & beneficiaries:** Người đọc báo Jawi Singapore/Malaya thập niên 1930–1960 (thư viện, sử gia) và người muốn đọc ảnh chữ Baybayin. **CHƯA RÕ** số người. Baybayin đang được dạy lại và có app chuyển chữ Latin ↔ Baybayin. Jawi vẫn là chữ Ả Rập-Malay trong đời sống Hồi giáo Mã Lai, Brunei, miền nam Thái, không chỉ là “báo chết”. Không mở diễn đàn người dùng.
- **Practice status:** **M3 và không trống.**
  - Baybayin: repo MATLAB 2021 gần như dừng. GitHub topics cùng ngày còn YOLOv8 Flask, Chrome transliterator, Kuya Bai, bàn phím Unicode. **SUY LUẬN** lớp học chữ đã có công cụ. Chưa đếm star từng repo.
  - Jawi: model Kraken public trên Hugging Face, card ghi giới hạn chữ in báo, không chữ tay. Practice **M3**, sát M4 nếu card còn được host. Không thấy app tiếng Anh đóng gói cho độc giả.
- **Why the gap exists:** MATLAB không phải rào cản chính nữa. Rào cản còn lại là **segmentation trang báo thật**, **bản quyền scan National Library of Singapore**, và chất lượng chữ mòn. Với Baybayin, rào cản là chữ viết tay đời thật khác dataset ký tự đã cắt. Không phải “chỉ thiếu web port”.
- **What changed:** Kraken/VLM làm fine-tune rẻ hơn, và nhóm NUS **đã làm**. Một nhóm hackathon không có 1.600 dòng vàng và GPU sẽ không vượt 3,7% CER.
- **Resurrection fit:** **Kéo căng.** Hồi sinh “báo Jawi thuộc địa” chỉ đúng một kho tài liệu. Hồi sinh Baybayin tiền thuộc địa bỏ qua việc chữ này đang được dùng lại công khai. Video dễ thành bản demo OCR nữa.
- **4-day PoC:** Có thể bọc model Kraken cho vài dòng đã crop và in CER trên hold-out công bố sẵn. Việc đó **không chứng minh** hơn card Hugging Face. Port SVM MATLAB sang trình duyệt chứng minh được kỹ thuật, không chứng minh đọc văn bản lịch sử. Thành công giả định bị coi là thất bại nếu chỉ khớp README/model card.
- **Strongest alternative:** Model Kraken của chính nhóm di sản (Jawi). App và demo YOLO/web Baybayin đã có trên GitHub, cộng bộ gõ Unicode. Tesseract/Arabic OCR là baseline mà chính model card nói thua trên Jawi mở rộng (chữ ڬ چ ڠ ڽ ݢ không có trong Arabic chuẩn).
- **Same-contest rivals:** Không thấy trên trang Kiroween/Devpost đã tìm.
- **Licence/legal:** Repo SVM GPL-3.0. Model card Kraken không ghi SPDX trong phần đã đọc. Ảnh báo National Library of Singapore: **không rõ quyền demo**. Không claim y tế. Không nhét full newspaper vào video nếu chưa có licence.
- **Evidence against:** Accuracy Baybayin cao nằm trên ảnh ký tự/từ đã chuẩn bị (**SN**). Model Jawi tốt nhất đã public và chỉ là line OCR. Chữ không chết theo nghĩa người dùng 2026 không còn gặp chúng.
- **Unverified assumptions:** Tồn tại và số liệu MaBaybay-OCR 2025. Số CER 8,66% của bài Qwen. Quyền ảnh NLB. Nhu cầu độc giả báo cũ ngoài nhóm tác giả.
- **Scores 1–5:** Value 3 · Gap 2 · Feasibility 3 (port được, không vượt artifact) · Kiroween fit 2 · Research credibility 3 (Kraken card rõ, bài journal thì chưa mở) · Reproducibility 3 (nếu chỉ chạy model có sẵn trên dòng crop) · Differentiation 1 · Beneficiary evidence 1 · Demo/presentation strength 3 (chữ lạ nhìn lạ, nhưng dễ bị hỏi “khác Hugging Face chỗ nào”).
- **Verdict:** **WEAK.** Lý do duy nhất quan trọng: phần nhận dạng đã có artifact public, bốn ngày không tạo khoảng trống mới.

---

### s3k-O3 · W3C WAI-Adapt Symbols + Blissymbolics — từ P1 W3-O2

- **Research:**
  - **ĐÃ XÁC MINH** [WAI-Adapt Symbols Module](https://www.w3.org/TR/adapt-symbols/) vẫn là Candidate Recommendation Snapshot. Khối status nói không kỳ vọng lên Proposed Recommendation sớm hơn **15 June 2023**. Hôm nay 2026-11-29 trang vẫn ở CR. Spec yêu cầu tác giả gán khái niệm để helper app đổi sang bộ ký hiệu AAC người dùng chọn. Registry AAC là nguồn ánh xạ.
  - **ĐÃ XÁC MINH** [implementation report](https://w3c.github.io/adapt/symbols/reports/index.html) gần như trống: một câu giới thiệu “early implementations”, không có bảng triển khai trong nội dung đã đọc.
  - Hiệu quả hiểu bài: w3 đã trích Chinn & Homeyard 2016, DOI `10.1111/hex.12520`, như meta-narrative 42 bài, bằng chứng Easy Read/ký hiệu còn hạn chế. Lượt này DOI redirect sang Wiley và **chưa mở**. Giữ kết luận đó là nguồn w3, không nâng thành tự xác minh.
  - Research maturity: chuẩn **M3** (spec), hiệu quả lâm sàng **M1–M2, TRANH CÃI**.
- **Problem & beneficiaries:** Người dùng AAC, người khuyết tật nhận thức, một số người mất ngôn ngữ, cần biểu tượng quen hơn chữ dày. W3C mô tả nhu cầu. **CHƯA RÕ** bao nhiêu người dùng Bliss chứ không phải PCS/ARASAAC. Không mở Reddit, forum AAC, hay issue tracker người dùng trong lượt này. **none found** trong các trang đã mở.
- **Practice status:** Spec **chưa có implementation report**. Kho ký hiệu thì **vừa được đóng gói**.
  - GitHub API [karlnorling/bci-av](https://github.com/karlnorling/bci-av): tạo `2026-11-16`, push `2026-11-23`, **1 star**, 0 fork, ngôn ngữ TypeScript, license API ghi **MIT**. Mô tả: 6.551 ký hiệu, gloss 19 ngôn ngữ, React/Vue/Web Component. Homepage `https://karlnorling.github.io/bci-av/`.
  - **SUY LUẬN:** khoảng trống “không có SVG để render” mà card P1 dựa vào **đã khép sáu ngày trước hôm nay**. Khoảng trống còn lại là gán `adapt-symbol` tự động và bằng chứng người dùng hiểu hơn.
- **Why the gap exists:** **ĐÃ XÁC MINH từ spec:** tác giả phải gán tay mã khái niệm, trình duyệt không render native, nên không ai gán. Vòng này còn đúng với attribute W3C. Nó **không còn đúng** với việc thiếu file ký hiệu.
- **What changed:** LLM có thể đoán nghĩa từ đa nghĩa. `bci-av` cho SVG. HTML `<ruby>` có sẵn. Việc này làm demo dễ, và cũng làm demo dễ trùng repo tháng 11/2026.
- **Resurrection fit:** Bliss (Charles K. Bliss, 1949) là chữ tượng hình cũ. **TRANH CÃI** mức “chết”: Blissymbolics Communication International vẫn cấp vocabulary và licence năm 2026. Cái bị bỏ là **bản triển khai spec W3C**, không phải tổ chức Bliss. Fit hồi sinh spec thì thật. Fit “hồi sinh ngôn ngữ chết” thì phóng đại.
- **4-day PoC:** Chỉ đáng làm nếu điều kiện dưới đây qua. Dựng bookmarklet: đoạn văn → mã khái niệm → HTML có attribute spec + SVG Bliss, có attribution. Tiêu chí phản chứng: trên 50 câu đa nghĩa tự gán nhãn trước, độ khớp gloss/ID cao hơn tra từ điển first-match, và 10 trang mẫu không vỡ layout. **Không** đo hiểu bài người dùng AAC trong bốn ngày. Video 3 phút chỉ được show conformance và lỗi disambiguation, không được nói “đã chứng minh dễ hiểu hơn”.
- **Strongest alternative:** `karlnorling/bci-av` chính là thư viện render. Global Symbols và công cụ AAC chuyên gia làm bảng giao tiếp, không làm auto-annotator web. Card P1 nêu Adaptable Content của thành viên W3C là PoC tay. Chưa mở lại các URL đó trong lượt này.
- **Same-contest rivals:** Không thấy trên trang Kiroween/Devpost đã tìm.
- **Licence/legal:** **ĐÃ XÁC MINH** [trang licence BCI](https://www.blissymbolics.org/index.php/licensing): BCI-AV và sản phẩm Bliss của BCI dùng **Creative Commons BY 4.0**, được dùng thương mại nếu ghi công BCI. Trang này **không** nói BY-SA. Snippet tìm kiếm nói BY-SA 4.0 là **sai so với trang đã mở**. Code `bci-av` MIT **không** đổi bản quyền file ký hiệu. Demo phải attribution đúng câu BCI. **Không** được claim lợi ích trị liệu, giáo dục đặc biệt, hay “đã giúp người khuyết tật hiểu”. W3C Patent Policy áp cho spec. Không thấy bằng sáng chế cụ thể trong phần đã đọc.
- **Evidence against:** Report triển khai trống không chứng minh người dùng cần Bliss trên web. Gắn ký hiệu có thể gây rối mắt. Người dùng AAC hiện đại thường quen bộ khác Bliss. Repo ký hiệu mới làm khác biệt UI gần như bằng không nếu không thắng baseline từ điển.
- **Unverified assumptions:** ID trong `bci-av` khớp registry W3C. LLM chọn đúng sense trên câu ngắn. Người dùng thật muốn overlay trên trang web chứ không phải bảng AAC.
- **Scores 1–5:** Value 3 · Gap 3 (spec trống, kho SVG thì không trống) · Feasibility 4 · Kiroween fit 4 (spec bỏ dở là thật) · Research credibility 3 (nhu cầu chuẩn rõ, hiệu quả hiểu bài yếu) · Reproducibility 4 (render được ngay, đo hiểu bài thì không) · Differentiation 3 (auto-gán attribute là phần chưa thấy sản phẩm) · Beneficiary evidence 2 · Demo/presentation strength 4 (nhìn lạ, dễ quay, dễ overclaim).
- **Verdict:** **CONDITIONAL.** Điều kiện: một buổi tối, 50 câu đa nghĩa gán nhãn tay, LLM khớp ID/gloss hơn first-match một khoảng nhìn thấy được (đặt ngưỡng trước, ví dụ +15 điểm phần trăm tuyệt đối) **và** video không claim lâm sàng. Test rẻ nhất là notebook tra ID, chưa làm UI. Trượt test thì không xây. Nếu `bci-av` đã có demo gán từ sang ký hiệu đủ dùng, hạ xuống WEAK mà không cần code.

---

### s3k-O4 · Classic Mac Type/Creator — từ P1 W2-O4

- **Research:** Card w2 (cùng run, w2 nói đã mở full text iPRES 2024) ghi Thorsted, DOI `10.21428/5676bf2d.76aad2e6`: test **11 file**, DROID 6.7.0/PRONOM v116 nhận 7, Type/Creator thêm danh tính ứng dụng, không phải benchmark ngẫu nhiên, Semantic Scholar **0 citation** tại ngày w2 đọc. **Lượt s3k không nhận lại được nội dung PubPub** (fetch không trả bài). Giữ số này là nguồn w2 đã mở, không coi là tự xác minh lần hai. Research **M3**, efficacy **small-n**.
- **Problem & beneficiaries:** Người lưu trữ disk image Classic Mac cần biết file thuộc ứng dụng nào khi extension và DROID không đủ. w2 dẫn báo cáo PACKED/Meemoo và bài practitioner của chính tác giả. **CHƯA RÕ** số tổ chức và tần suất. Lượt này không mở lại hai URL đó.
- **Practice status:** **M3.** GitHub API [thorsted/Born-Digital-Scripts](https://github.com/thorsted/Born-Digital-Scripts): **3 stars**, push **2025-06-03**, 0 issue mở, licence **CC0-1.0**, không archive. w2 đọc draft Python: lookup FinderInfo bốn byte trên CSV, không tự parse HFS. **Không chạy code.**
- **Why the gap exists:** **SUY LUẬN** từ mô tả w2: metadata Finder dễ mất, script là draft, tích hợp vào pipeline lưu trữ tốn công. Không có bằng chứng tác giả bỏ cuộc. w2 còn dẫn bài tháng 05/2026 của tác giả vẫn dùng TCDB. Gap là báo cáo provenance theo lô, không phải “không ai nhận ra file Mac cũ”.
- **What changed:** Không có đột phá mới từ 2024. Parser và CSV đã public. Trình duyệt 2026 đã có công cụ mở archive Mac.
- **Resurrection fit:** **Trung thực** nếu demo trả lại khả năng đọc metadata Finder của Classic Mac, nền tảng đã chết. Yếu nếu chỉ in tên ứng dụng mà không mở được nội dung và không hơn công cụ 2026.
- **4-day PoC:** w2 đã viết: AppleDouble/MacBinary hoặc listing HFS, lookup có nguồn, báo fork còn/mất, export manifest. Thành công khi fixture public khớp 100% mã và chỉ ra ít nhất hai identity mà DROID bỏ. **Điều kiện tiên quyết:** công cụ bên dưới chưa làm việc đó.
- **Strongest alternative:** **SN**, chưa mở thân thread: [What the .SIT!?](https://tinkerdifferent.com/threads/what-the-sit.5568/) được snippet mô tả là mở, xem và chuyển archive/disk image Classic Mac trong trình duyệt. w2 kết luận đây là đối thủ mạnh cho converter tổng quát, và **CHƯA RÕ** nó có TCDB kèm provenance theo lô hay không. HFSExplorer/unHFS là lớp extraction cũ hơn. Siegfried/DROID là baseline nhận dạng mà bài báo nói chưa đủ.
- **Same-contest rivals:** Không thấy bài Kiroween về Type/Creator hay disk image Mac trên trang đã tìm.
- **Licence/legal:** Repo CC0-1.0 theo API. **CHƯA RÕ** quyền bản ghi TCDB gốc và quyền redistrib image `iPres-10.img` nếu không chỉ là fixture tác giả. Không đụng dữ liệu cá nhân trong disk image lạ. Không claim phục hồi bit đã mất.
- **Evidence against:** n=11, có thể chọn mẫu thuận. Type/Creator sai hoặc mất thì lookup sai mà vẫn ra tên đẹp. Công cụ trình duyệt 2026 làm phần “mở được file” mà giám khảo sẽ tưởng là toàn bộ sản phẩm. Demo forensic khô trong video 3 phút.
- **Unverified assumptions:** What the .SIT!? không có bảng Type/Creator. Curator cần report hơn là mở file. Có holdout không trùng fixture tác giả.
- **Scores 1–5:** Value 3 · Gap 2 · Feasibility 4 (script và CSV có sẵn) · Kiroween fit 4 · Research credibility 2 (n=11, lượt này không mở lại bài) · Reproducibility 4 (trên fixture public) · Differentiation 2 · Beneficiary evidence 3 (quy trình lưu trữ có thật theo w2, chưa khảo sát rộng) · Demo/presentation strength 2 (khó kể trong 3 phút nếu không có màn hình “trước/sau” thật).
- **Verdict:** **CONDITIONAL.** Điều kiện: mở What the .SIT!? (hoặc docs của nó) với đúng fixture iPRES và ghi lại nó có hay không có Type/Creator + tên ứng dụng + nguồn dòng CSV. Nếu có, **dừng, không xây**. Nếu không, PoC chỉ được là báo cáo provenance theo lô trên fixture public, không phải “app phục hồi Macintosh”. Test rẻ nhất là một giờ dùng thử, trước khi viết UI.

---

### s3k-O5 · Mạng cảm biến tình nguyện — gộp D3-020 và D3-006

Gộp vì cả hai là citizen sensing 2009. Cùng chết: việc đã có người kế nhiệm, và bốn ngày không đo được đại lượng vật lý cho trung thực.

- **Research:**
  - **QCN, D3-020.** Semantic Scholar DOI `10.1785/gssrl.80.1.26`: Cochran, Lawrence, Christensen, Jakka, **2009**, *The Quake-Catcher Network*, **236 citations**. Abstract bị nhà xuất bản giấu. **Không xác minh** dải 0,1–20 Hz hay số trạm. Catalog ghi 248 citations. Lấy **236** từ API đã mở. Research **M2/M3** theo lịch sử dự án, không theo một effect size đã mở.
  - **NoiseTube, D3-006.** Không mở được Springer chapter. Không lặp số 488 citations. Không có effect size trong lượt này.
- **Problem & beneficiaries:** Người sống gần đứt gãy muốn cảnh báo sớm hơn mạng địa chấn thưa. Người thành phố muốn bản đồ ồn. Nhu cầu vẫn thật. Người hưởng lợi của **đúng mạng 2009** thì không còn, vì mạng đó tắt và việc đã chuyển chỗ khác.
- **Practice status:**
  - **QCN đã tắt. ĐÃ XÁC MINH** qua [Wikipedia](https://en.wikipedia.org/wiki/Quake-Catcher_Network), dẫn archive `quakecatcher.net`: ngừng **1 June 2023**. Trang BOINC `forum_thread.php?id=14995` khi mở chỉ còn form login, không thấy thân bài. Snippet tìm kiếm của cùng URL nói chương trình kết thúc 1 June 2023 và server sẽ bị gỡ. Snippet đó là **SN**, khớp ngày Wikipedia.
  - **Kế nhiệm địa chấn đang sống. ĐÃ XÁC MINH** [MyShake](https://myshake.berkeley.edu/): Earthquake Early Warning công khai ở California, Oregon, Washington, cộng báo cáo thiệt hại của citizen scientist, mục tiêu mạng địa chấn toàn cầu. Raspberry Shake là phần cứng dày đặc trả phí. **CHƯA RÕ** chi tiết so sánh kỹ thuật vì chưa mở trang Raspberry Shake.
  - **NoiseCapture đang sống. ĐÃ XÁC MINH** GitHub API [Universite-Gustave-Eiffel/NoiseCapture](https://github.com/Universite-Gustave-Eiffel/NoiseCapture): Android, đo ồn môi trường và bản đồ cộng tác, **141 stars**, **55 forks**, push **2026-11-05**, GPL-3.0, 74 issue mở, homepage noise-planet.org. Practice **M4**. Không mở được trang tắt chính thức của NoiseTube. Các mirror APK bên thứ ba không chứng minh dự án gốc còn bảo trì.
- **Why the gap exists:** QCN tắt vì hết chương trình (BIZ/INF), không phải vì thiếu một màn hình web. NoiseTube nếu chết thì ý tưởng đã được NoiseCapture, cơ quan môi trường, và app sức khỏe điện thoại hấp thụ. Rào cản khoa học còn lại là **hiệu chuẩn**: MEMS điện thoại không phải địa chấn kế, micro điện thoại không phải sound level meter. Hackathon không gỡ được rào này.
- **What changed:** Điện thoại và WebSocket rẻ hơn USB + BOINC. Điều đó **không** tạo mạng địa chấn hợp lệ. MyShake đã dùng điện thoại cho cảnh báo sớm ở quy mô bang.
- **Resurrection fit:** QCN chết thật ngày 1/6/2023. NoiseTube là dự án bỏ, **mức chắc chắn thấp hơn** vì chưa thấy thông báo tắt. Hồi sinh chúng thành PWA là **không trung thực** khi MyShake và NoiseCapture đang làm việc đó với tổ chức thật.
- **4-day PoC:** Một bản đồ chấm đỏ từ điện thoại **sẽ chạy**. Nó không phân biệt được động đất với cửa đóng, không báo dB đã hiệu chuẩn, và không được gọi là phát hiện sóng địa chấn. Tiêu chí phản chứng trung thực (so với máy chuẩn trên một sự kiện thật) **không nằm trong bốn ngày**. Coi demo “có chấm trên bản đồ” là thất bại khoa học.
- **Strongest alternative:** MyShake (đã mở trang). NoiseCapture (repo push tháng 11/2026). USGS ShakeAlert phía sau EEW miền Tây Mỹ, chưa mở trang riêng trong lượt này.
- **Same-contest rivals:** Không thấy bài Kiroween về địa chấn hay bản đồ ồn trên trang đã tìm.
- **Licence/legal:** Code QCN trên GitHub mirror không được kiểm licence trong lượt này. NoiseCapture GPL-3.0. **Không** được phát cảnh báo động đất giả, không được thu âm nền người khác mà gọi là đo ồn cộng đồng, không được claim y tế (“ồn này gây bệnh”). Dữ liệu vị trí là dữ liệu cá nhân.
- **Evidence against:** Abstract QCN không đọc được nên không có số hiệu quả để mang ra demo. 236 citations là ảnh hưởng học thuật, không phải mạng còn chạy. NoiseCapture 141 stars và push 2026-11-05 bác bỏ “không ai làm bản đồ ồn điện thoại”.
- **Unverified assumptions:** NoiseTube có thông báo tắt chính thức hay chỉ mất maintainer. Raspberry Shake có API cộng đồng đủ để một lớp bản đồ mới còn ích hay không. Pháp lý cảnh báo động đất tại Việt Nam nếu demo có chữ “cảnh báo”.
- **Scores 1–5:** Value 4 (địa chấn và ồn là việc thật) · Gap 1 · Feasibility 2 (UI thì dễ, đo lường hợp lệ thì không) · Kiroween fit 2 (cái chết thì thật, việc thì đã có người kế) · Research credibility 3 (paper có thật, số vận hành chưa mở) · Reproducibility 1 (không tái hiện mạng BOINC, không hiệu chuẩn) · Differentiation 1 · Beneficiary evidence 2 (nhu cầu xã hội rõ, không có người đang đòi hồi sinh đúng QCN) · Demo/presentation strength 2 (bản đồ đẹp, claim dễ sai).
- **Verdict:** **DEAD.** Lý do duy nhất quan trọng: QCN đã có ngày tắt và có MyShake. Bản đồ ồn đã có NoiseCapture còn push. Demo bốn ngày không đo được đại lượng mà bài báo đo.

---

### s3k-O6 · Không gian đa tỷ lệ và biểu đồ xã hội — gộp D2-017 và K3-022

Gộp vì cả hai là giao diện nghiên cứu thập niên 1990–2000 mà sản phẩm 2026 đã nuốt việc người dùng thấy được. Không gộp thành một app.

- **Research:**
  - **Pad++.** Assignment trỏ PDF Hollan/Bederson trên worrydream.com. Công cụ đọc từ chối PDF. **Không xác minh** câu chữ hay một effect size. Catalog nói prototype, không có ước lượng hiệu ứng có kiểm soát. Giữ nguyên: research **M3 lịch sử**, không có số để tin. Không tìm replication vì không có claim số.
  - **Many Eyes.** **ĐÃ XÁC MINH** [trang tác giả](https://www.bewitched.com/manyeyes.html): site miễn phí upload, visualize, discuss. IBM Visual Communication Lab, **2007–2015**. Bài InfoVis 2007. Trang nói bài nhận **Test of Time Award tại InfoVis 2017**. Câu chốt: dù IBM gỡ năm 2015, ý tưởng sống trong nhiều sản phẩm visualization khác.
  - **ĐÃ XÁC MINH** [Computerworld](https://www.computerworld.com/article/1620659/ibm-to-shutter-dataviz-pioneer-many-eyes.html): đóng **12 June**. Thân bài không in năm. Trang tác giả chốt năm **2015**. Bài báo dẫn Frank Van Ham: “tens of thousands of people”. Đó là lời nhà báo thuật lại, không phải số liệu bảng. Research bài InfoVis: **M3**. Practice lúc sống: **M4**, rồi bị gỡ.
- **Problem & beneficiaries:** Người không có phần mềm biểu đồ muốn đưa bảng lên web và bàn luận. Năm 2007 việc này mới. Năm 2026 thì không. Người dùng Pad++ muốn không gian làm việc một mặt phẳng vô hạn, zoom mang nghĩa. Việc đó nay là canvas thiết kế và bản đồ. **CHƯA RÕ** còn nhóm nào mất đúng tính năng Many Eyes mà Flourish/Observable/Tableau Public không có. Không mở diễn đàn tiếc Many Eyes trong lượt này.
- **Practice status:** Many Eyes **đã chết** (tác giả + Computerworld). Hạng mục **không chết**. Pad++ không còn sản phẩm. Hạng mục zoomable workspace **không chết**. Practice của ý tưởng: **M5** ở sản phẩm khác, không phải M0.
- **Why the gap exists:** IBM ngừng tài trợ và gỡ site (**BIZ**), đúng như bài Computerworld suy đoán và như trang tác giả xác nhận việc gỡ. Không phải vì thiếu hosting tĩnh hay thiếu LLM vẽ chart. Pad++ không thành desktop vì hệ điều hành và sau đó là web đã chọn mô hình khác. Semantic zoom còn trong bản đồ và một số tool, không còn là “vật lý giao diện” thay thế toàn bộ desktop.
- **What changed:** Hosting rẻ và LLM phác chart làm một clone Many Eyes **dễ hơn và ít đáng hơn**. Canvas GPU làm một clone Pad++ dễ và cũng ít đáng hơn.
- **Resurrection fit:** **Yếu.** Many Eyes chết thật với tư cách tên miền/dịch vụ. Việc nó làm thì tác giả nói đã sống tiếp. Pad++ là prototype nghiên cứu, không phải sản phẩm từng có người dùng đại chúng rồi tắt. Gắn nhãn Resurrection vào infinite canvas là stretch.
- **4-day PoC:** Upload CSV → vài loại chart → comment, hoặc một canvas zoom nhiều tầng. Cả hai chạy được. Tiêu chí “có người lạ thảo luận trên dữ liệu của họ” **không xảy ra trong bốn ngày**. Tiêu chí kỹ thuật “zoom không rớt frame” không phân biệt với tldraw/Figma. Không có success criterion vừa giả được vừa quan trọng.
- **Strongest alternative:** Observable, Flourish, Datawrapper, RAWGraphs, Tableau Public cho nhánh Many Eyes. Figma, tldraw, Google Maps/Prezi cho nhánh không gian zoom. Chưa mở từng homepage trong lượt này. Kết luận “hạng mục còn sống” dựa trên sự tồn tại phổ biến của các sản phẩm này cộng câu của chính tác giả Many Eyes. **SUY LUẬN** có kiểm soát, không phải benchmark tính năng từng ô.
- **Same-contest rivals:** Không thấy bài Kiroween trùng tên Many Eyes hay Pad++. NecroSpec và Runtime Sentinel trên Devpost là Resurrection kiểu mã nguồn, không phải viz. **CHƯA RÕ** có bài canvas/chart khác ngoài trang đầu.
- **Licence/legal:** Bài InfoVis IEEE, DOI catalog `10.1109/TVCG.2007.70577`, không mở. Không có code Many Eyes để tái sử dụng. Đừng scrape dữ liệu người dùng cũ. Pad++ code lịch sử không được kiểm licence. Không đụng dữ liệu cá nhân trong CSV demo.
- **Evidence against:** Test of Time 2017 chứng minh ảnh hưởng học thuật, **ngược** với “ý tưởng bị bỏ”. Trang tác giả viết ý tưởng còn sống. Không có effect size để nói canvas mới giúp người dùng hơn công cụ đang có. Video sẽ giống whiteboard hoặc chart builder.
- **Unverified assumptions:** Còn một thao tác Many Eyes (thảo luận ngay trên mark của chart) mà không sản phẩm 2026 nào làm đủ tốt. Chưa kiểm Observable comments hay Flourish stories.
- **Scores 1–5:** Value 2 · Gap 1 · Feasibility 4 (làm bản sao thì dễ) · Kiroween fit 2 · Research credibility 3 (cái chết của site đã rõ, không có số hiệu quả) · Reproducibility 2 (không có hệ thống gốc để chạy lại) · Differentiation 1 · Beneficiary evidence 1 · Demo/presentation strength 3 (dễ quay, khó phân biệt).
- **Verdict:** **DEAD.** Lý do duy nhất quan trọng: dịch vụ chết, việc thì không. Tác giả Many Eyes nói ý tưởng đã ở trong sản phẩm khác. Pad++ không có hiệu ứng đo được để cứu một canvas nữa.

---

## failures

- IEEE NomNaOCR HTML: không rút được nội dung. Số lấy từ abstract Semantic Scholar.
- PDF Jawi DH2025 và PDF Pad++: `application/pdf` không đọc được. Số CER 8,66% chỉ là snippet.
- Philippine Journal of Science: HTTP 403. PMC Baybayin: HTTP 403.
- Semantic Scholar search API: HTTP 429. Không có vòng citation cho replication.
- BOINC forum QCN: trang login, không thấy bài thông báo. Ngày tắt dựa vào Wikipedia (đã mở) cộng snippet.
- DOI Chinn 2016: redirect sang Wiley, chưa fetch origin mới.
- PubPub iPRES: không nhận được nội dung bài trong lượt fetch của s3k. Số n=11 giữ theo card w2.
- `tools.clc.hcmus.edu.vn`: không đọc được thân trang.
- MaBaybay-OCR SoftwareX 2025: không thấy URL primary.
- Không mở What the .SIT!? ngoài snippet. Không mở diễn đàn người dùng AAC, Nôm, hay tiếc Many Eyes.
- Không thấy chỉ dẫn lạ trong trang đã đọc. README NomNaOCR có lệnh công cụ thu thập. Coi là mô tả, không chạy.
- Không ghi file ngoài `p2/s3k/` vì luật phase cấm. Không đổi git.
