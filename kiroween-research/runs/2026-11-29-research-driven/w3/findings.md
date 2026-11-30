# Báo cáo Nghiên cứu — w3 (Lane L3: Văn liệu về Khoảng trống Nghiên cứu – Thực hành)

Ngày thực hiện: 2026-11-29 (11:17–11:35+07:00).  
Phạm vi: Khai thác meta-research (systematic reviews, khảo sát thực hành "barriers to adoption", implementation science, chuẩn W3C/IETF ít triển khai, post-mortem chuyển giao công nghệ) để tìm các khoảng trống mà (a) lợi ích nghiên cứu đã có cơ sở (ưu tiên M2+), (b) rào cản áp dụng được ghi nhận rõ, và (c) rào cản đó là vấn đề **tooling/packaging/UX** mà một nhóm 1–3 người có thể hạ thấp trong PoC 4 ngày cho Kiroween Resurrection.

---

## 1. Bức tranh nghiên cứu (Domain Sweep — 7 lĩnh vực)

### Bảng quét 7 lĩnh vực (Breadth-first sweep)

| # | Lĩnh vực | Nghiên cứu / Chuẩn tiêu biểu | Maturity (NC → Thực hành) | Rào cản áp dụng được ghi nhận | Có thể hạ bằng tooling/UX 4 ngày? | Hướng xử lý |
|---|---|---|---|---|---|---|
| 1 | **Bảo tồn số & Web học thuật** | Reference rot (Klein et al. 2014 PLOS ONE; Jones et al. 2016 PLOS ONE; Pew 2024) & chuẩn Robust Links + Memento (RFC 7089, 2013) | M2 → M3 (`iipc/robustlinks` 64★) | Đòi hỏi tác giả tự lưu trữ & gắn thuộc tính HTML thủ công; thiếu phát hiện content drift tự động | **CÓ** (CLI/editor/reader tự robustify + phát hiện drift qua Memento) | **Đi sâu → W3-O1** |
| 2 | **Trợ năng nhận thức (W3C Accessibility)** | W3C WAI-Adapt: Symbols Module (CR 2022/2023) + W3C AAC Symbols Registry (>5.000 Blissymbolics 1949) | M1–M2 (tranh cãi) → M3 (0 bản hoàn chỉnh trên Wiki W3C) | Tác giả không gán tay mã số BCI-AV vào HTML; trình duyệt không render native; demo cũ dùng `rawgit.com` (đã chết 2019) | **CÓ** (`karlnorling/bci-av` MIT 6.551 SVG + LLM disambiguation + `<ruby>`) | **Đi sâu → W3-O2** |
| 3 | **Kỹ thuật phần mềm (SE)** | Design by Contract (Eiffel 1986; Estler et al. FM 2014; Gleirscher 2020 N=216); Property-Based Testing (Goldstein ICSE 2024; Vikram 2023); Mutation Testing (Petrović TSE 2022) | M2 → M3–M4 (DbC/PBT còn thấp; Mutation diff đã lên M4) | DbC/PBT: tốn công viết & bảo trì contract/generator thủ công, đường cong học tập; Mutation diff: **đã được lấp** (Stryker/cargo-mutants) | **CÓ (DbC + PBT)**; **KHÔNG (Mutation)** | **Đi sâu → W3-O3**; **Loại Mutation** |
| 4 | **Giáo dục / Sư phạm Tin học** | Parsons Problems (2006; Weinman CHI 2021; Ericson ITiCSE 2022 SLR & 2023 MIMN) | M2 → M3–M4 (`js-parsons` chết từ 2020; Runestone 71★) | Giáo viên tốn công soạn distractor khớp giáo trình; thư viện độc lập ngừng bảo trì | **CÓ** về tooling, nhưng **Resurrection fit yếu** | **Đi sâu → W3-O4** |
| 5 | **Tự quản lý sức khỏe (Implementation Science)** | N-of-1 trials (Guyatt 1986; Kravitz 2008/2013; Karkar CHI 2017 TummyTrials) | M2 → M3–M4 (`studyu-health/studyu` 32★) | Gánh nặng thiết kế thử nghiệm/washout/thống kê + **rào cản IRB/y tế** | **HẠN CHẾ** (rào cản lâm sàng/IRB; khó demo trong 4 ngày) | **Đi sâu → W3-O5** |
| 6 | **Tái lập khoa học (Science Reproducibility)** | Tái lập Jupyter Notebook (Pimentel et al. MSR 2019: 863.878 notebook, chỉ 24,11% chạy không lỗi & 4,03% ra đúng kết quả); RO-Crate; Executable Papers | M2 → M4 (Jupyter M5, Marimo/uv/Nix M4) | Động cơ học thuật (không được thưởng công tái lập) + quản trị môi trường/dependency | **KHÔNG** (rào cản động cơ + hệ sinh thái đã có Marimo/uv/Container) | **Loại** |
| 7 | **Civic Tech & Chuẩn Web mở** | Rules as Code (OECD 2020); W3C Web Annotation (2017); Semantic Web (RDF/OWL) | M1–M2 → M3–M5 (Hypothesis M4–M5; RaC kẹt PoC) | Rào cản thể chế/pháp lý (RaC), kiểm soát xuất bản & tập trung server (Web Annotation), chi phí mô hình hóa ontology (Semantic Web) | **KHÔNG** (vấn đề chính sách/phối hợp đa bên, không phải UX nhóm nhỏ) | **Loại** |

### Nhận xét tổng quan về lane L3
Đọc trực tiếp văn liệu "barriers to adoption" cho thấy **phần lớn khoảng trống nghiên cứu – thực hành KHÔNG phải là cơ hội tốt cho hackathon 4 ngày**: rất nhiều khoảng trống tồn tại vì rào cản thể chế/chính sách (Rules as Code, IRB của N-of-1, lịch học kỳ của Keller PSI), động cơ học thuật (tái lập khoa học), hoặc vấn đề con gà–quả trứng ở tầng mạng lưới (W3C Web Annotation phi tập trung, XMPP). Một số khoảng trống kỹ thuật từng rất nổi tiếng (diff-based mutation testing, static analysis) thực tế **đã được công cụ hiện đại lấp đầy** (Stryker `--incremental`, `cargo-mutants --in-diff`, Semgrep).

Chỉ có một nhóm rất hẹp các khoảng trống hội đủ cả ba điều kiện: (1) rào cản chủ yếu là **ma sát gán nhãn/soạn thảo thủ công** mà LLM + chuẩn mở + Web API hiện đại hạ xuống gần 0, (2) chuẩn/kỹ thuật gốc thực sự bị bỏ dở hoặc già cỗi (Resurrection trung thực), và (3) PoC 4 ngày có thể đo được hiệu quả một cách phản chứng được. Hai ứng viên nổi bật nhất của lane L3 là **W3-O1 (Robust Links + Memento Content-Drift Healer)** và **W3-O2 (W3C WAI-Adapt: Symbols Module + Blissymbolics 1949)**.

---

## 2. Candidate Cards (xếp hạng từ mạnh nhất đến yếu nhất)

### W3-O1 · Robust Links + Memento Content-Drift Healer (Hồi sinh chuẩn RFC 7089 & Robust Links)
- **Research:**
  - Klein, Van de Sompel, Sanderson, Shankar, Balakireva, Zhou, Tobin (2014), *"Scholarly Context Not Found: One in Five Articles Suffers from Reference Rot"*, PLOS ONE 9(12): e115253 (`https://doi.org/10.1371/journal.pone.0115253`, mở toàn văn ngày 2026-11-29 — **ĐÃ XÁC MINH**). Quy mô: >3,5 triệu bài báo STM (1997–2012, 3 kho arXiv/Elsevier/PMC), >1 triệu tham chiếu web URI → **1/5 bài STM** bị reference rot; nếu chỉ tính các bài có chứa web URI thì **7/10 bài** bị ảnh hưởng.
  - Jones, Van de Sompel, Shankar, Klein, Tobin, Grover (2016), *"Scholarly Context Adrift: Three out of Four URI References Lead to Changed Content"*, PLOS ONE 11(12): e0167475 (`https://doi.org/10.1371/journal.pone.0167475`, mở toàn văn ngày 2026-11-29 — **ĐÃ XÁC MINH**). Kiểm tra trên 19 kho lưu trữ web: chỉ ~30% URI có snapshot đại diện, và **>75% tham chiếu web có nội dung đã trôi dạt (content drift)** so với thời điểm trích dẫn.
  - Pew Research Center (Chapekis et al., 2024-05-17), *"When Online Content Disappears"* (`https://www.pewresearch.org/data-labs/2024/05/17/when-online-content-disappears/`, mở toàn văn ngày 2026-11-29 — **ĐÃ XÁC MINH**): **38%** trang web tồn tại năm 2013 không còn truy cập được sau 10 năm; **54%** trang Wikipedia có ít nhất 1 liên kết chết ở mục References (và báo cáo này còn chưa tính content drift).
  - Chuẩn kỹ thuật: **Memento Protocol (RFC 7089, 2013)** & **Robust Links Specification (2015, LANL / IIPC)**.
  - Maturity nghiên cứu: **M2** (được xác nhận lặp lại qua nhiều kho dữ liệu độc lập suốt 10 năm 2014–2024).
- **Problem it solves & who benefits:**
  - Người viết tài liệu kỹ thuật, blog nghiên cứu, biên tập viên Wikipedia, tác giả bài báo/preprint (arXiv/Markdown/static site), và độc giả bấm vào trích dẫn web chỉ thấy 404 hoặc trang đã bị đổi nội dung/domain bị mua lại (content drift). Quy mô người hưởng lợi rất rộng (mọi tác giả & độc giả web tri thức; riêng Wikipedia có 54% trang bị ít nhất 1 link chết theo Pew 2024).
- **Practice status:** **M3** (ở tầng người viết/trình duyệt).
  - Kho lưu trữ lớn (Internet Archive, Arquivo.pt, Perma.cc) đã hỗ trợ Memento RFC 7089 ở phía server (M4–M5).
  - Nhưng ở phía **tác giả & trình duyệt**, chuẩn Robust Links (`data-versionurl`, `data-versiondate`, `data-originalurl`) gần như không được áp dụng rộng rãi: repo chính thức `iipc/robustlinks` chỉ có **64 stars** (push gần nhất `2026-03-05`, **ĐÃ XÁC MINH** qua GitHub API). Tiện ích Zotero Robust Links chỉ phục vụ nhóm nhỏ dùng Zotero.
- **Why the gap exists:**
  - **ĐÃ XÁC MINH** trực tiếp trong mục *Discussion* của Klein et al. (2014): tác giả giải thích dịch vụ tiên phong **WebCitation (WebCite)** thất bại (và thực tế đã ngừng nhận lưu trữ mới từ 2019) vì *"requires an explicit action by authors"* — yêu cầu tác giả tự đi archive từng link rồi chèn tay thuộc tính HTML `data-versionurl`/`data-versiondate` + nhúng `robustlinks.js`.
  - Thứ hai, các công cụ phổ thông (như Wayback Machine extension) chỉ phản ứng khi gặp lỗi **404**, hoàn toàn **mù trước content drift** (75% trường hợp theo Jones 2016: trang vẫn trả HTTP 200 nhưng nội dung không còn nói điều tác giả từng trích dẫn).
- **What changed so it is doable now:**
  - Memento TimeMap API (Wayback CDX / MemGator) công khai + trình phân tích Markdown/HTML chạy ngay trên trình duyệt/CLI + **LLM / embedding semantic drift comparison** (tự động so sánh ngữ nghĩa câu trích dẫn với trang live hiện tại và bản Memento tại ngày trích dẫn để phát hiện content drift — tự động hóa đúng quy trình của Jones et al. 2016).
- **Resurrection fit:** **Trung thực và rõ ràng (4/5).**
  - Hồi sinh trực tiếp **các liên kết web đã chết/trôi dạt** (theo đúng nghĩa đen lẫn nghĩa kỹ thuật), đồng thời đưa chuẩn **Memento (RFC 7089, 2013)** và **Robust Links (2015)** + tinh thần của **WebCite (đã chết 2019)** trở lại đời sống thực tế bằng lớp UX tự động + phát hiện drift bằng AI. Không trùng ý tưởng đã bị loại C15 (C15 là tự ghi/phát lại web cá nhân như ArchiveWeb.page; W3-O1 tập trung vào **chữa reference rot & phát hiện content drift trên tài liệu trích dẫn** theo chuẩn Robust Links/Memento).
- **4-day PoC:**
  - **Sản phẩm:** Web app + CLI/GitHub-Action demo ("LinkLazarus / RobustHeal"): người dùng dán URL một bài viết Markdown/HTML/Wikipedia/arXiv (hoặc chọn bộ mẫu 50 trích dẫn thật từ 2014–2020). Hệ thống: (1) quét toàn bộ outbound links, (2) truy vấn Memento/Wayback API tìm bản chụp gần ngày xuất bản nhất, (3) chạy **Semantic Drift Detector** so sánh đoạn trích dẫn + bản Memento vs trang live hiện tại để gắn nhãn `OK` / `DEAD (404/DNS)` / `DRIFTED (200 nhưng sai ngữ nghĩa)` kèm **time-travel diff** song song, và (4) xuất ra file HTML/Markdown đã gắn chuẩn **Robust Links** (`data-versionurl`, `data-versiondate`, `data-originalurl`) kèm viewer tương tác.
  - **Tiêu chí thành công có thể phản chứng:** Chạy benchmark công khai trên 50 trích dẫn web thực từ các bài 2014–2020 (có nhãn thật thủ công): đo (a) tỉ lệ khôi phục được Memento hợp lệ trên các link chết, (b) Precision/Recall của bộ phát hiện `DRIFTED` so với baseline chỉ kiểm tra HTTP status code (baseline HTTP status có Recall = 0% với content drift!).
- **Strongest existing alternative / competitor:**
  - **Perma.cc** (Harvard Law School, trả phí $10/tháng hoặc qua thư viện đối tác; chỉ mạnh cho giới luật/học thuật, không tự phát hiện content drift cho tài liệu sẵn có).
  - **Wayback Machine Chrome Extension** (chỉ bắt 404 thụ động cho người đọc, không robustify tài liệu theo chuẩn HTML, không phát hiện content drift khi HTTP 200).
  - **ArchiveWeb.page / Webrecorder** (M4, ghi WARC/WACZ thủ công — đã loại C15, không phải công cụ kiểm toán & chữa drift cho trích dẫn).
- **Evidence against (bắt buộc):**
  - Kho lưu trữ web (Internet Archive) thường xuyên bị rate-limit hoặc chặn crawl tự động (`web.archive.org/save/` có giới hạn chặt), và theo chính Jones et al. (2016) chỉ ~30% URI cũ từng có snapshot đại diện trong kho lưu trữ — nghĩa là nhiều link cũ không có Memento để cứu nếu tác giả không lưu từ trước.
  - Nhiều trang live hiện nay chặn bot/CORS/Cloudflare, khiến việc fetch nội dung live để so sánh content drift dễ thất bại nếu chạy thuần browser (cần backend proxy nhẹ).
  - Trong bài báo học thuật, rào cản một phần là do nhà xuất bản (PDF tĩnh, quy trình xuất bản bảo thủ), không chỉ do tác giả.
- **Unverified assumptions:**
  - Tỉ lệ false positive của bộ phát hiện semantic drift trên các trang có nhiều boilerplate/quảng cáo/cookie banner chưa được kiểm thử thực tế.
  - Mức độ sẵn lòng của blogger/kỹ sư tài liệu trong việc nhúng thuộc tính `data-versionurl` vào Markdown/HTML (giả thuyết; chưa khảo sát người dùng trực tiếp).
- **Preliminary scores (1–5):**
  - Value: **4** · Gap: **4** · Feasibility: **5** · Kiroween fit: **4** · Research credibility: **5** · Reproducibility: **5** · Differentiation: **4** · Beneficiary evidence: **4** (Tổng: **35/40**).

---

### W3-O2 · BlissAdapt: Tự động gán nhãn & hiển thị W3C WAI-Adapt: Symbols Module (Hồi sinh Blissymbolics 1949)
- **Research:**
  - **W3C WAI-Adapt: Symbols Module** (`https://www.w3.org/TR/adapt-symbols/`, Candidate Recommendation Snapshot, dự kiến lên Proposed Recommendation sớm nhất 15/06/2023 nhưng đến 11/2026 vẫn kẹt ở CR — mở trực tiếp ngày 2026-11-29, **ĐÃ XÁC MINH**).
  - **W3C AAC Symbols Registry** (`https://www.w3.org/TR/aac-registry/`, đồng xuất bản với Blissymbolics Communication International — chứa >5.000 ký hiệu Blissymbolics làm trục ngữ nghĩa trung gian ánh xạ sang các bộ AAC khác như ARASAAC/Mulberry; mở trực tiếp ngày 2026-11-29, **ĐÃ XÁC MINH**).
  - **W3C COGA Roadmap and Gap Analysis** (`https://www.w3.org/TR/coga-gap-analysis/`): tài liệu hóa khoảng trống trợ năng nhận thức mà WCAG 2.x bỏ sót.
  - Nghiên cứu thực nghiệm về ký hiệu/Easy Read: Fuller (1997) về translucency vs complexity của Blissymbolics (**SUY LUẬN** từ tóm tắt tìm kiếm); **Chinn & Homeyard (2016)**, *"Easy read and accessible information for people with intellectual disabilities: Is it worth it? A meta-narrative literature review"*, *Health Expectations* (`https://doi.org/10.1111/hex.12520`, 195 trích dẫn, tổng hợp 42 bài báo — đọc abstract qua OpenAlex ngày 2026-11-29, **ĐÃ XÁC MINH**).
  - Maturity nghiên cứu: **M1–M2 (TRANH CÃI)** — nhu cầu trợ năng nhận thức là thật, chuẩn W3C rất rõ, nhưng hiệu quả tăng hiểu bài của việc gắn ký hiệu thuần túy còn bằng chứng hạn chế/phụ thuộc ngữ cảnh (xem Evidence against).
- **Problem it solves & who benefits:**
  - Người dùng AAC, người khuyết tật nhận thức/học tập, người đột quỵ/mất ngôn ngữ (aphasia), hoặc người đọc gặp khó khăn với văn bản dày đặc cần hỗ trợ ký hiệu trực quan khi duyệt web. Quy mô: W3C COGA chỉ ra nhóm khuyết tật nhận thức rất đa dạng nhưng ít được WCAG phục vụ; tuy nhiên số lượng người thực sự dùng **Blissymbolics** hiện nay là một nhóm ngách chuyên biệt (**CHƯA RÕ** con số chính xác toàn cầu).
- **Practice status:** **M3 (gần như trống rỗng).**
  - **ĐÃ XÁC MINH** trực tiếp ngày 2026-11-29: Trang **WAI-Adapt: Symbols Module Implementation Report** (`https://w3c.github.io/adapt/symbols/reports/index.html`) chỉ dài đúng 2 câu rỗng; Wiki chính thức `https://github.com/w3c/adapt/wiki/Implementations-of-Semantics` có mục **"Working Implementation" trống hoàn toàn**; các demo cũ dẫn link `rawgit.com` (đã ngừng hoạt động từ 2019). Repo `w3c/adapt` có **53 stars** (push 2026-11-20).
  - Không có trình duyệt phổ thông nào hỗ trợ native `adapt-symbol`.
- **Why the gap exists:**
  - **ĐÃ XÁC MINH** từ W3C WAI-Adapt TR & COGA: (1) Chuẩn yêu cầu tác giả web gán tay thuộc tính `adapt-symbol="12345"` bằng mã số BCI-AV (trên >5.000 khái niệm) — không tác giả web nào làm nổi thủ công; (2) Giải nghĩa từ đa nghĩa (word-sense disambiguation: ví dụ "bank" = bờ sông hay ngân hàng) trước thời LLM quá yếu để tự động hóa; (3) Không có trình duyệt nào render native nên tác giả không có động lực gắn nhãn (vòng lặp chết).
- **What changed so it is doable now:**
  - **Phát hiện cực mới (ĐÃ XÁC MINH ngày 2026-11-29 qua GitHub API):** Gói mã nguồn mở **`karlnorling/bci-av`** (MIT License, 1 star, push `2026-11-23`) đã đóng gói sẵn **6.551 ký hiệu Blissymbolics SVG** kèm bảng từ vựng 19 ngôn ngữ, đầy đủ TypeScript/Web Components!
  - Kết hợp với **LLM word-sense disambiguation** (chọn đúng mã BCI-AV theo ngữ cảnh câu) + chuẩn HTML `<ruby>` có sẵn trên mọi trình duyệt, một nhóm nhỏ có thể tự động biến **bất kỳ trang web/đoạn văn nào** thành HTML chuẩn W3C `adapt-symbol` và render Blissymbolics (hoặc cho phép chuyển bộ ký hiệu sang ARASAAC nhờ đúng trục ngữ nghĩa BCI-AV của W3C!).
- **Resurrection fit:** **Xuất sắc và cực kỳ trung thực (5/5).**
  - Hồi sinh trực tiếp **Blissymbolics (Charles K. Bliss, 1949)** — hệ ngôn ngữ tượng hình 77 năm tuổi — đồng thời "cứu sống" một chuẩn **W3C Candidate Recommendation bị đóng băng** suốt 3–4 năm vì thiếu bản triển khai thực tế.
- **4-day PoC:**
  - **Sản phẩm:** Web app + bookmarklet/extension ("BlissAdapt"): dán URL hoặc văn bản bất kỳ → (1) phân tách khái niệm & dùng LLM disambiguate sang mã BCI-AV chuẩn của W3C AAC Registry, (2) sinh HTML có thuộc tính chuẩn `adapt-symbol="<BCI-ID>"` + render ký hiệu Blissymbolics SVG phía trên từ bằng HTML `<ruby>` (dùng `karlnorling/bci-av`, kèm tùy chọn bật/tắt đơn giản hóa câu theo COGA và xuất file HTML chuẩn W3C để kiểm tra conformance).
  - **Tiêu chí thành công có thể phản chứng:** (a) 100% mã `adapt-symbol` sinh ra hợp lệ theo W3C AAC Registry trên bộ test 10 trang web thật; (b) Độ chính xác chọn đúng nghĩa (disambiguation accuracy) trên bộ 50 câu chứa từ đa nghĩa (polysemous words) cao hơn có ý nghĩa thống kê so với baseline tra từ điển ngây thơ (first-match lookup); (c) Không làm vỡ layout đọc (đo qua kiểm tra reflow/readability).
- **Strongest existing alternative / competitor:**
  - **Global Symbols** (`globalsymbols.com`) — kho ký hiệu & API cho chuyên gia AAC tạo bảng giao tiếp, không phải trình duyệt/auto-annotator W3C `adapt-symbol` cho web mở.
  - **Adaptable Content Authoring Tool** (PoC cá nhân của thành viên W3C `matatk`) — công cụ minh họa thủ công, không tự động disambiguate văn bản web.
- **Evidence against (bắt buộc):**
  - **Chinn & Homeyard (2016)** (meta-narrative review 42 nghiên cứu, `10.1111/hex.12520`) cho thấy **bằng chứng về hiệu quả của tài liệu Easy Read / gắn ký hiệu lên mức độ hiểu bài của người khuyết tật trí tuệ còn hạn chế**; việc gắn ký hiệu máy móc không có đồng thiết kế với người dùng thực có thể gây nhiễu thị giác (visual clutter) thay vì giúp dễ hiểu.
  - **Blissymbolics** có độ phức tạp hình học cao đối với người mới chưa từng học hệ ký hiệu này (Fuller 1997); phần lớn người dùng AAC hiện đại quen ARASAAC/PCS hơn Bliss thuần túy (nên PoC nên tận dụng Bliss BCI-AV làm trục chuẩn W3C và hỗ trợ hiển thị Bliss + chú giải rõ, tránh tuyên bố quá đà về lợi ích lâm sàng).
  - Chưa có người dùng AAC thật để kiểm chứng UX trong 4 ngày hackathon.
- **Unverified assumptions:**
  - Tốc độ & chi phí LLM disambiguation cho cả một bài báo dài (có thể giảm bằng hybrid: tra từ điển cho từ đơn nghĩa + chỉ gọi LLM cho từ đa nghĩa).
  - Mức độ khớp giữa 6.551 ký hiệu trong `karlnorling/bci-av` với W3C AAC Symbols Registry (cần kiểm tra mapping ID trực tiếp nếu bước vào build).
- **Preliminary scores (1–5):**
  - Value: **3.5** · Gap: **5** · Feasibility: **4.5** · Kiroween fit: **5** · Research credibility: **3.5** · Reproducibility: **4.5** · Differentiation: **5** · Beneficiary evidence: **3** (Tổng: **34/40**).

---

### W3-O3 · Contract-Revive: Hồi sinh Design by Contract (Eiffel 1986) kết hợp LLM Property-Based Testing
- **Research:**
  - **Design by Contract (DbC):** Bertrand Meyer (Eiffel, 1986); Estler, Furia, Nordio, Piccioni, Meyer (FM 2014, `arXiv:1211.4775`, mở abstract arXiv ngày 2026-11-29 — **ĐÃ XÁC MINH**): phân tích 21 dự án Eiffel/C#/Java (>260M LOC, 7.700 revisions) → >33% phần tử chương trình có contract và contract rất ổn định theo thời gian.
  - **Khảo sát rào cản Formal Methods:** Gleirscher & Marmsoler (2020), *Empirical Software Engineering* 25(6): 4473–4546 (`https://doi.org/10.1007/s10664-020-09836-5`, 80 trích dẫn, mở Springer HTML ngày 2026-11-29 — **ĐÃ XÁC MINH**): khảo sát **N = 216** kỹ sư công nghiệp ở châu Âu & Bắc Mỹ → ý định dùng FM tăng, nhưng rào cản chính là **ease of use, scalability, skills, education** và thiếu bằng chứng so sánh thực nghiệm.
  - **Property-Based Testing (PBT):** Goldstein et al. (ICSE 2024, `10.1145/3597503.3639581`, 94 trích dẫn, **n = 30** phỏng vấn tại Jane Street — **SUY LUẬN** từ OpenAlex/tìm kiếm vì PDF đóng) chỉ ra "gulf of evaluation" và độ khó khi viết property + generator; Vikram et al. (`arXiv:2307.04346`, 101 trích dẫn, mở arXiv ngày 2026-11-29 — **ĐÃ XÁC MINH**): trên 40 API Python, LLM (GPT-4/Gemini-1.5-Pro/Claude-3-Opus) sinh được PBT hợp lệ & đúng từ docstring trong **trung bình 2,4 lần thử** (precision 100%, recall 97% so với đánh giá người).
  - Maturity nghiên cứu: **M2** (về rào cản & hiệu quả thực nghiệm của DbC/PBT).
- **Problem it solves & who benefits:**
  - Lập trình viên Python/TypeScript muốn phát hiện lỗi biên (edge-case bugs, vi phạm invariant ngầm) trong logic nghiệp vụ mà unit test ví dụ (example-based test) bỏ sót, nhưng không đủ thời gian/kỹ năng để viết tay precondition/postcondition hay PBT generator.
- **Practice status:** **M3–M4 (rất hẹp).**
  - Thư viện DbC phổ biến nhất Python `Parquery/icontract` chỉ có **422 stars** (push 2026-01-29, **ĐÃ XÁC MINH** GitHub API).
  - Công cụ trực quan hóa PBT `tyche-pbt/tyche-extension` (UIST 2024) chỉ có **30 stars** (push 2026-03-01, **ĐÃ XÁC MINH** GitHub API; như `w2-C10` ghi nhận, Tyche đã có extension VS Code cho Hypothesis nhưng chưa giải quyết khâu sinh contract/property ban đầu).
- **Why the gap exists:**
  - **ĐÃ XÁC MINH** (Gleirscher 2020; Vikram 2023): chi phí nhận thức và công sức viết/bảo trì đặc tả (preconditions, postconditions, invariants) + generator thủ công quá lớn so với cảm nhận ROI ngắn hạn, trong khi ngôn ngữ phổ biến (TS/Python) không tích hợp DbC native như Eiffel 1986.
- **What changed so it is doable now:**
  - LLM có thể đọc hàm + docstring + diff PR để tự đề xuất **executable Eiffel-style contracts** (`@require`, `@ensure`, `@invariant`), đồng thời tự sinh **Hypothesis / fast-check property tests** và chỉ giữ lại các contract không bị vi phạm trên test suite hiện có (counterexample-guided refinement).
- **Resurrection fit:** **Khá tốt (3.5/5).**
  - Hồi sinh tư tưởng **Design by Contract của Eiffel (1986)** trong kỷ nguyên TypeScript/Python + AI coding (nơi code do AI sinh ra rất cần hợp đồng thực thi để chặn lỗi ngầm). Tuy nhiên DbC không "chết hẳn" về mặt học thuật và hơi trừu tượng với ban giám khảo không chuyên SE.
- **4-day PoC:**
  - **Sản phẩm:** Web playground + CLI/VS Code panel: dán một module Python/TS (hoặc repo mẫu có bug ẩn) → AI đề xuất contract `@require/@ensure/@invariant` kiểu Eiffel → tự động chạy fuzzer PBT (Hypothesis/fast-check) kiểm chứng contract & hiển thị phân phối input + counterexample tối giản tìm ra bug thật mà unit test có sẵn bỏ lọt.
  - **Tiêu chí thành công có thể phản chứng:** Chạy trên benchmark 20 hàm Python/TS có bug đã biết (ví dụ từ BugsInPy hoặc bộ mutant cố ý): đo số bug tìm được bởi contract+PBT tự sinh so với unit test gốc, và tỉ lệ false-positive contract bị loại sau vòng kiểm chứng.
- **Strongest existing alternative / competitor:**
  - **Zod / Pydantic** (validation runtime ở biên API, không kiểm tra postcondition/invariant giữa input và output).
  - **Hypothesis / fast-check + Tyche** (M4/M3 — dev vẫn phải tự viết property và generator).
  - **Kiro Specs / AI test generators** (sinh unit test ví dụ, hiếm khi sinh executable DbC + PBT falsification).
- **Evidence against (bắt buộc):**
  - **Gleirscher & Marmsoler (2020)** chính trong phần mở đầu cũng thừa nhận *"Strong evidence for the ease of use of FMs and their efficacy and usefulness is scarce and largely anecdotal"*.
  - LLM rất dễ sinh **contract tầm thường (tautology)** hoặc **contract sai (over-constrained)** làm hỏng code đúng; người dùng mất lòng tin rất nhanh (y hệt bài học Johnson et al. ICSE 2013 về false positives trong static analysis).
  - Khác biệt với "AI viết unit test" có nguy cơ bị giám khảo nhìn nhận là không đủ lớn nếu UI không làm nổi bật sự khác biệt của Eiffel contract + shrinking counterexample.
- **Unverified assumptions:**
  - Tỉ lệ contract thực sự hữu ích (không tầm thường, không sai) mà LLM sinh ra trên code thực tế không có docstring đầy đủ (Vikram 2023 đánh giá trên 40 thư viện có API docstring tốt).
- **Preliminary scores (1–5):**
  - Value: **4** · Gap: **3.5** · Feasibility: **4.5** · Kiroween fit: **3.5** · Research credibility: **4** · Reproducibility: **4.5** · Differentiation: **3** · Beneficiary evidence: **3.5** (Tổng: **30/40**).

---

### W3-O4 · Parsons Studio: Công cụ soạn Adaptive/Faded Parsons Problems hỗ trợ AI cho giáo viên
- **Research:**
  - Parsons & Haden (2006); Weinman, Fox, Hearst (CHI 2021), *"Improving Instruction of Programming Patterns with Faded Parsons Problems"* (`10.1145/3411764.3445228`, 84 trích dẫn); Ericson et al. (ITiCSE 2022 SLR & ITiCSE 2023 MIMN `10.1145/3623762.3633498`, 16 trích dẫn). Lưu ý (đã tiếp thu phản biện `w4 → W3-C5/C6`): Ericson 2022 là **SLR định tính + tổng hợp thiết kế**, không phải meta-analysis có pooled Hedges' g; các chỉ số Cohen's d nằm ở từng RCT riêng lẻ (học tương đương viết code trong thời gian ngắn hơn).
  - Maturity nghiên cứu: **M2**.
- **Problem it solves & who benefits:**
  - Giáo viên dạy lập trình nhập môn (THPT/CS1) muốn dùng bài tập kéo-thả sắp xếp mã (Parsons / Faded Parsons) để giảm tải nhận thức cho sinh viên mới, nhưng không có thời gian tự viết distractor sư phạm tốt.
- **Practice status:** **M3–M4 (phân mảnh).**
  - Thư viện độc lập nổi tiếng nhất `js-parsons/js-parsons` (**99 stars**) đã **ngừng cập nhật từ 2020-12-15** (**ĐÃ XÁC MINH** GitHub API).
  - `RunestoneInteractive/rs` (**71 stars**, push 2026-11-25) vẫn hoạt động nhưng gắn chặt hệ sinh thái sách giáo khoa Runestone, khó nhúng nhẹ vào bài giảng riêng.
- **Why the gap exists:**
  - Tốn công soạn bài (đặc biệt là distractor phản ánh lỗi sai phổ biến của sinh viên), khó xử lý nhiều lời giải đúng tương đương, và thiếu công cụ authoring độc lập thân thiện cho giáo viên ngoài hệ sinh thái nghiên cứu.
- **What changed so it is doable now:**
  - LLM tự sinh khối mã + distractor theo lỗi sai phổ biến (off-by-one, sai thụt lề, sai điều kiện biên) từ bất kỳ lời giải mẫu nào của giáo viên + chạy kiểm thử thực thi (execution-based grading trong Pyodide/WASM) ngay trên trình duyệt để chấp nhận mọi lời giải đúng thay vì chỉ khớp chuỗi cứng.
- **Resurrection fit:** **Yếu (2/5).**
  - Parsons Problems (2006) không phải công nghệ đã chết (Runestone vẫn dùng rộng rãi ở CS1 Mỹ); dù `js-parsons` chết từ 2020, việc gọi đây là "Resurrection" sẽ hơi khiên cưỡng so với W3-O1 và W3-O2.
- **4-day PoC:**
  - Web app cho giáo viên dán 1 bài code Python/JS → sinh Faded Parsons problem có distractor giải thích lỗi sai + chạy thử & chấm bằng Pyodide WASM trên trình duyệt + xuất file HTML đơn nhúng vào LMS/Canvas/Moodle. Đo bằng: tỉ lệ bài sinh ra chạy chấm đúng trên 20 bài CS1 + kiểm tra chấp nhận đa lời giải.
- **Strongest existing alternative / competitor:**
  - **Runestone Academy** (miễn phí, M4, đã có adaptive Parsons tích hợp sẵn).
  - **PrairieLearn** (có Parsons element cho đại học).
- **Evidence against (bắt buộc):**
  - Như `w4` đã chỉ ra, thiếu một meta-analysis tổng hợp pooled effect size cho Parsons vs viết code.
  - Nếu lời giải Parsons không khớp phong cách code giáo viên dạy trên lớp, sinh viên dễ bối rối hơn là hưởng lợi (Ericson 2022).
  - Rất yếu về yếu tố Resurrection cho Kiroween.
- **Unverified assumptions:**
  - Chất lượng sư phạm của distractor do LLM tự sinh so với distractor từ dữ liệu lỗi thật của sinh viên.
- **Preliminary scores (1–5):**
  - Value: **3.5** · Gap: **3** · Feasibility: **5** · Kiroween fit: **2** · Research credibility: **3.5** · Reproducibility: **4.5** · Differentiation: **3** · Beneficiary evidence: **3.5** (Tổng: **28/40**).

---

### W3-O5 · Personal N-of-1 Self-Experimentation Workbench (Không khuyến nghị xây cho Kiroween)
- **Research:**
  - Guyatt et al. (1986); Kravitz et al. (2008), *"What Ever Happened to N-of-1 Trials?"*, *Milbank Quarterly* (`10.1111/j.1468-0009.2008.00533.x`, 105 trích dẫn); Kravitz et al. (2013/2014), *J Clin Epidemiol* (`10.1016/j.jclinepi.2013.04.006`, 266 trích dẫn); Karkar et al. (CHI 2017), *TummyTrials* (`10.1145/3025453.3025480`, 169 trích dẫn).
  - Maturity nghiên cứu: **M2**.
- **Problem it solves & who benefits:**
  - Người mắc triệu chứng mạn tính (IBS, đau nửa đầu, rối loạn giấc ngủ) muốn kiểm chứng khoa học xem một yếu tố (cà phê, sữa, giờ ngủ) có thực sự gây triệu chứng cho riêng mình không thay vì đoán mò.
- **Practice status:** **M3–M4.** `studyu-health/studyu` có **32 stars** (push `2026-11-25`, **ĐÃ XÁC MINH** GitHub API).
- **Why the gap exists:**
  - Rào cản kép: (1) công sức thiết kế phác đồ ngẫu nhiên/washout/phân tích thống kê cá nhân, và (2) **rào cản thể chế/y tế** (bất định ranh giới giữa chăm sóc lâm sàng và nghiên cứu cần IRB, bác sĩ không có thời gian theo dõi).
- **What changed so it is doable now:**
  - LLM hướng dẫn thiết kế thử nghiệm an toàn (phi y khoa/lối sống) + thống kê Bayesian trực quan ngay trên web app/PWA.
- **Resurrection fit:** **Yếu (2/5).** N-of-1 (1986) là phương pháp lâm sàng ít dùng, không phải công nghệ lỗi thời/đã chết.
- **4-day PoC:**
  - Trình thiết kế phác đồ N-of-1 (chọn can thiệp lối sống, lịch ngẫu nhiên ABAB + washout, mô phỏng dữ liệu & phân tích Bayesian). **Vấn đề lớn:** Không thể chứng minh kết quả thật trong 4 ngày vì thử nghiệm N-of-1 cần 2–6 tuần tuân thủ!
- **Strongest existing alternative / competitor:**
  - **StudyU** (`studyu-health/studyu`, mã nguồn mở, đang bảo trì tích cực đến 11/2026) và các app theo dõi triệu chứng (Bearable).
- **Evidence against (bắt buộc):**
  - Rủi ro an toàn sức khỏe nếu người dùng tự thử nghiệm liên quan thuốc/bệnh lý.
  - Rào cản lớn nhất trong lâm sàng là IRB/quy trình bệnh viện, không chỉ UX.
  - Không thể demo kết quả thực tế trong khung 4 ngày; `StudyU` đã có nền tảng đầy đủ.
- **Unverified assumptions:**
  - Tỉ lệ tuân thủ ghi chép hàng ngày (adherence) của người tự thử nghiệm không có bác sĩ đồng hành.
- **Preliminary scores (1–5):**
  - Value: **3.5** · Gap: **3** · Feasibility: **3.5** · Kiroween fit: **2** · Research credibility: **4.5** · Reproducibility: **2.5** · Differentiation: **2.5** · Beneficiary evidence: **3.5** (Tổng: **24.5/40**).

---

## 3. Rejected Leads (Mỗi mục một dòng kèm lý do loại)

- **Diff-based Mutation Testing (DeMillo 1978 → Petrović et al. TSE 2022)** — **Loại (tiếp thu phản biện `w2` & `w4` + tự xác minh):** `stryker-mutator/stryker-js` (3.440★, push 2026-11-28) đã có `--incremental`, Stryker.NET có `--since`, `cargo-mutants` có `--in-diff`, Mull có incremental, và Meta ACH (2025) đã triển khai LLM mutation-guided testing ở quy mô lớn; khoảng trống PR-diff không còn rộng.
- **Static Analysis Adoption (Johnson et al. ICSE 2013)** — **Loại:** Rào cản tích hợp CI/IDE & lọc false positive từ 2013 đã được công nghiệp hóa mạnh mẽ ở mức M5 (Semgrep, GitHub CodeQL, SonarQube, linter/AI review).
- **W3C Web Annotation Data Model (2017) phi tập trung** — **Loại:** Hypothesis đã triển khai chuẩn ở mức M4–M5; rào cản khiến web annotation không phi tập trung được là căng thẳng quyền kiểm soát publisher vs reader và bài toán federation mạng lưới, không phải UX nhóm nhỏ giải được trong 4 ngày.
- **Jupyter Notebook Reproducibility (Pimentel et al. MSR 2019: 24,11% chạy được, 4,03% tái lập) / Literate Programming (Knuth 1984)** — **Loại:** Rào cản cốt lõi là động cơ học thuật và quản trị môi trường; về mặt công cụ, Marimo (reactive notebooks), Nix, uv, Docker đã trực tiếp giải bài toán thực thi định thứ tự/môi trường ở mức M4.
- **Rules as Code (OECD 2020) / Civic Tech** — **Loại:** Rào cản chính là thể chế chính phủ, diễn giải pháp lý và mua sắm công (vượt ngoài phạm vi tooling/UX 4 ngày); không phù hợp Resurrection.
- **Semantic Web (RDF/OWL/SPARQL)** — **Loại:** Thất bại adoption là do chi phí mô hình hóa ontology vượt lợi ích thực tế so với JSON/GraphQL/LLM extraction, không phải chỉ thiếu giao diện đẹp.

---

## 4. Debate Log (Tranh luận liên researcher)

- **Tiếp nhận & thay đổi quan điểm:**
  - **Chấp nhận phản biện `w2 → W3-C3` và `w4 → W3-C3`:** Ban đầu tôi đánh giá diff-based mutation testing (theo bài Google Petrović et al. TSE 2022) vẫn là khoảng trống cho open-source/SME. Phản biện có bằng chứng của `w2` (Stryker.NET `--since`, StrykerJS `--incremental`) và `w4` (`cargo-mutants --in-diff`, Mull, Meta ACH) cùng kiểm tra GitHub API (`stryker-js` 3.440★, push 2026-11-28) đã bác bỏ giả thuyết này → **đã loại hoàn toàn W3-C3**.
  - **Chấp nhận phản biện `w4 → W3-C5/C6` (Parsons Problems):** Hạ khẳng định từ "meta-analysis" xuống "SLR + chuỗi RCT lặp lại (M2)" sau khi xác nhận Ericson et al. (2022) không có pooled Hedges' g; giữ W3-O4 ở hạng 4 với cảnh báo Resurrection fit yếu.
  - **Tiếp thu tín hiệu `w2-C10` (Tyche):** Ghi nhận `tyche-pbt/tyche-extension` (30★) đã có viewer cho Hypothesis nên thu hẹp W3-O3 vào khoảng trống **sinh Eiffel Design by Contract + property ban đầu** thay vì chỉ làm dashboard PBT.
- **Challenges đã gửi đi (xem chi tiết tại `RUN/w3/challenges.md`):**
  - `→ k1-C7`: Phản bác kết luận "0 repo" về spatial canvas cho VS Code bằng bằng chứng `lout33/infinite_canvas_vscode` (56★, push 2025-08-12) và hai extension Marketplace (`Code Canvas`, `Charkoal Canvas`); đề nghị thu hẹp gap về live-debugger call-stack bubbles.
  - `→ w4-S4`: Đặt câu hỏi về rào cản thể chế (lịch học kỳ cố định + procrastination pile-up theo Fox 2004 / Eyre 2007) khiến Keller PSI suy tàn mà LLM proctor không giải được.
  - `→ w2-C10`: Đồng thuận về Tyche nhưng bổ sung rào cản lớn hơn của PBT là viết property/generator ban đầu (Vikram et al. `arXiv:2307.04346`).

---

## 5. Failures & Giới hạn truy cập

- **Các trang/PDF đóng không mở được toàn văn số liệu:**
  - Goldstein et al. (ICSE 2024, `10.1145/3597503.3639581`): đã xác minh metadata & trích dẫn qua OpenAlex và tóm tắt học thuật (n=30 phỏng vấn tại Jane Street), nhưng không mở được toàn văn PDF ACM DL.
  - Kravitz et al. (2008, `10.1111/j.1468-0009.2008.00533.x`): URL `pmc.ncbi.nlm.nih.gov/articles/PMC2690365/` trả về trang rút gọn không hiện thân bài qua `curl`; chỉ xác minh qua OpenAlex metadata & tóm tắt thứ cấp.
  - Ericson et al. (ITiCSE 2022 SLR) & Weinman et al. (CHI 2021): xác minh DOI/trích dẫn qua OpenAlex, chưa tải PDF ACM DL; không báo cáo con số Cohen's d cụ thể khi chưa mở bảng gốc.
  - Fox (2004) / Eyre (2007) về suy tàn Keller PSI: chỉ trích dẫn ở mức SUY LUẬN từ tóm tắt tìm kiếm, chưa mở PDF gốc.
  - `hpi-dhc/StudyU` ban đầu tra sai tên tổ chức GitHub (trả về null), sau đó tìm lại đúng repo là `studyu-health/studyu` (32★).
- **Quy tắc bảo mật & dữ liệu không tin cậy:** Không gặp hướng dẫn độc hại/prompt injection nào trong các trang/paper đã đọc. Tuân thủ nghiêm ngặt phạm vi ghi trong `RUN/w3/`, không cài đặt phần mềm, không thực thi mã tải về, không đọc file cá nhân/credentials.
- **Checkpoint Orca:** Đã chạy `orca orchestration check` ở checkpoint 1 (No messages); sẽ chạy thêm một lượt trước khi gửi `worker_done`.
