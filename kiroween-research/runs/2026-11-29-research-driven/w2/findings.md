# w2 · Artifact đã phát hành, khoảng trống thực hành

Ngày truy cập toàn bộ nguồn 2026-11-29. Không chạy mã tải về, không cài dependency. Mọi tiêu chí demo dưới đây là đề xuất kiểm thử, chưa phải kết quả thực nghiệm.

## Bức tranh nghiên cứu

**SUY LUẬN** · Trong ba nhánh đã khảo sát, artifact công khai không đồng nghĩa với nghiên cứu bị bỏ quên. InkSight còn được cập nhật, Olli có kiến trúc kế nhiệm, UVDoc đã tích hợp vào PaddleOCR. Chưa tìm thấy ứng viên đủ mạnh đồng thời về khoảng trống thị trường và Resurrection. Thứ hạng dưới đây là thứ tự đáng kiểm tra tiếp, không phải đề nghị xây ngay.

## Kiểm tra sức khỏe repository

**ĐÃ XÁC MINH** · GitHub REST API, truy cập trực tiếp bằng GET. `open_issues_count` gồm cả pull requests, không phải số bug. Ngày push là hoạt động repo, không chứng minh chất lượng hỗ trợ.

| Repo | Stars | Push gần nhất UTC | Open issues + PR | Licence | Research / practice |
|---|---:|---|---:|---|---|
| google-research/inksight | 1024 | 2026-10-24 | 20 | Apache-2.0 | M3 / M3 |
| umwelt-data/olli | 86 | 2026-10-21 | 14 | BSD-3-Clause | M3 / M4 |
| tanguymagne/UVDoc | 272 | 2024-07-28 | 1 | MIT | M3 / M4 qua PaddleOCR |

Nguồn metadata [InkSight API](https://api.github.com/repos/google-research/inksight), [Olli API](https://api.github.com/repos/umwelt-data/olli), [UVDoc API](https://api.github.com/repos/tanguymagne/UVDoc).

### w2-O1 · InkSight, ảnh chữ viết thành nét có thể sửa

- **Research, w2-C5, ĐÃ XÁC MINH** · *InkSight*, TMLR 2025, preprint arXiv 2402.05804, M3. §4.5 đánh giá 200 mẫu HierText bằng 16 raters, mỗi mẫu 3 người. Table 2 cho Small-p recognition accuracy 0.37 so với GVS 0.01 và human traces 0.74. Đây là metric recognizer trên nét sinh ra. Không được chuyển thành “97% OCR” hay gán headline 87% cho Small-p. Chưa xác minh replication độc lập. [Bài đầy đủ](https://arxiv.org/html/2402.05804v3).
- **Người hưởng lợi, GIẢ THUYẾT** · Người giữ sổ ghi chép muốn sửa từng nét, di chuyển chữ hoặc tiếp tục viết trên ảnh đã số hóa. Số người cần editable ink thay cho OCR/PDF là **CHƯA RÕ**.
- **Practice, ĐÃ XÁC MINH** · Có weights, demo và notebook. Đơn vị phát hành nói đây là research prototype. Licence weights Apache-2.0. Model card cảnh báo TensorFlow >2.17, trong khi repo hiện tại mô tả cấu hình 2.20 với utility tương thích. Đây là bất nhất tài liệu phải kiểm thử. [Model card](https://huggingface.co/Derendering/InkSight-Small-p), [repo](https://github.com/google-research/inksight).
- **Gap, SUY LUẬN** · Đóng gói full-page và tích hợp editor khó hơn demo một từ. Chưa có bằng chứng nguyên nhân tổ chức/kinh doanh khiến adoption thấp. Không có cơ sở gọi dự án đã chết.
- **Cơ chế và port, ĐÃ XÁC MINH** · Notebook crop/pad về 224, gọi SavedModel `serving_default`, detokenize thành strokes. Full-page cần word segmentation từ docTR/Tesseract, batch inference và ghép tọa độ. **SUY LUẬN** · Backend Python tái dùng checkpoint khả thi hơn port browser trong bốn ngày, CPU latency chưa đo. [Đường mã đã đọc](https://raw.githubusercontent.com/google-research/inksight/main/colab.ipynb).
- **Thay đổi hiện nay, SUY LUẬN** · Checkpoint công khai giảm nhu cầu huấn luyện. Trở ngại còn lại có thể là runtime, sửa lỗi và định dạng xuất.
- **Resurrection, TRANH CÃI** · “Hồi sinh sổ giấy” yếu vì giấy vẫn phổ biến. Cần đối tượng công nghệ đã lỗi thời cụ thể, hiện chưa có.
- **PoC bốn ngày, GIẢ THUYẾT** · Chọn ảnh, chỉnh crop, sinh strokes, erase/move nét, xuất SVG/InkML. Trên 20 ảnh tự chụp, đạt ít nhất 16 ảnh không thiếu/thừa nét lớn theo rubric định trước, báo latency p50/p95. So skeletonization và bản OCR cộng ảnh nền. Thất bại nếu chỉ chạy được mẫu tác giả.
- **Đối thủ và evidence against** · Demo chính chủ đã giải bài toán trình diễn. OCR giải nhu cầu tìm kiếm phổ biến hơn. Tìm “InkSight replication”, “digital ink app export Goodnotes” ra nhiều app trùng tên, chưa xác minh app nào dùng mô hình này. Chưa mở đủ tài liệu app để kết luận khoảng trống. Chưa đo người dùng, độ chính xác tiếng Việt, memory hay khả năng import vào note app.
- **Điểm sơ bộ** · Value 3 / Gap 2 / Feasibility 3 / Kiroween fit 1 / Research credibility 3 / Reproducibility 3 / Differentiation 2 / Beneficiary evidence 1.

### w2-O2 · Olli, cây điều hướng biểu đồ cho screen reader

- **Research, w2-C6, ĐÃ XÁC MINH** · *Olli: An Extensible Visualization Library for Screen Reader Accessibility*, IEEE VIS Posters 2022, M3. PDF hai trang mô tả adapter → spec → cây ARIA. Không báo controlled user study hay effect size. [PDF](https://vis.mit.edu/pubs/olli.pdf).
- **Bằng chứng tiếp nối** · *Customization is Key*, CHI 2024, DOI 10.1145/3613904.3641970, artifact mở rộng Olli. Abstract báo 13 BLV participants nhưng chưa kiểm tra chi tiết bảng kết quả, vì vậy không dùng số này làm effect size đã xác minh. Có trade-off độ phức tạp khi cho chỉnh verbosity/order. Đây là mở rộng cùng nhánh, chưa đủ gọi replication. [PDF đầy đủ đã mở](https://vis.csail.mit.edu/pubs/customization.pdf).
- **Người hưởng lợi, ĐÃ XÁC MINH về đối tượng, CHƯA RÕ về quy mô** · Người mù/thị lực kém cần đọc cấu trúc và dữ liệu chart bằng screen reader. Chưa khảo sát nhu cầu cá nhân hay tổ chức trả tiền.
- **Practice, w2-C2, ĐÃ XÁC MINH** · Repo cũ chuyển sang umwelt-data. Bản hiện tại có package, docs, adapters và hypergraph cho charts/diagrams. M4, bằng chứng chống kết luận “research chưa usable”. [Repo hiện tại](https://github.com/umwelt-data/olli).
- **Cơ chế, ĐÃ XÁC MINH** · `olliVis` elaborate/lower spec, tạo navigation runtime, đăng ký keybindings, hydrate customization rồi mount renderer. **SUY LUẬN** · Có thể tích hợp một chart được hỗ trợ trong bốn ngày, nhưng ảnh chart lịch sử cần bước dữ liệu hóa riêng. [Core entry point](https://raw.githubusercontent.com/umwelt-data/olli/main/packages/olli/src/olliVis.ts).
- **Gap và nguyên nhân, CHƯA RÕ** · Có thể thiếu adapter cho hệ sinh thái cụ thể. Chưa có bằng chứng đó là blocker đáng giải. Không thể suy từ ít stars thành thiếu adoption.
- **Thay đổi hiện nay, SUY LUẬN** · Kiến trúc sẵn có giảm chi phí app, cũng làm wrapper mới ít khác biệt.
- **Resurrection, TRANH CÃI** · Gắn với biểu đồ báo in cũ đòi OCR/chart extraction và bằng chứng archive thật. Không mở lại C20/C25 card catalog vì chưa có nghiên cứu mới thay đổi lý do loại.
- **PoC bốn ngày, GIẢ THUYẾT** · Viewer cho 10 chart có dataset, keyboard navigation và tùy chỉnh mô tả. Thành công kỹ thuật khi toàn bộ giá trị truy cập được và focus không bị mất. Lợi ích người dùng cần kiểm thử BLV thực, chưa thể suy từ test keyboard.
- **Đối thủ/evidence against** · Olli chính chủ, Highcharts accessibility và Chart Reader. Olli đã hiện thực đúng chức năng lõi đề xuất. Chưa chứng minh distribution gap. Không có cơ sở ưu tiên build.
- **Điểm sơ bộ** · Value 4 / Gap 1 / Feasibility 4 / Kiroween fit 1 / Research credibility 3 / Reproducibility 4 / Differentiation 1 / Beneficiary evidence 3.

### w2-O3 · UVDoc, làm phẳng ảnh trang giấy cong — loại do đã hấp thụ

- **Research, w2-C7** · *UVDoc: Neural Grid-based Document Unwarping*, SIGGRAPH Asia Conference Papers 2023, DOI 10.1145/3610548.3618174, M3. Có model và dataset. PDF quá lớn với trình đọc web, nên chưa xác minh trực tiếp số kết quả paper hoặc n. Không gán nhãn kết quả paper là ĐÃ XÁC MINH. [Repo primary](https://github.com/tanguymagne/UVDoc).
- **Người hưởng lợi, GIẢ THUYẾT** · Người chụp sách, sổ hoặc tài liệu cong để OCR. Số người và mức sẵn sàng sử dụng CHƯA RÕ.
- **Practice, w2-C3, ĐÃ XÁC MINH** · PaddleOCR cung cấp UVDoc trong document preprocessing, API/CLI, checkpoint và hướng dẫn CPU. M4 là mức bảo thủ, chưa chứng minh deployment thương mại quy mô M5. [Docs chính thức](https://www.paddleocr.ai/main/en/version3.x/pipeline_usage/doc_preprocessor.html), [model card](https://huggingface.co/PaddlePaddle/UVDoc).
- **Gap và nguyên nhân** · **SUY LUẬN** · Giả định “research chưa thành usable tool” bị bằng chứng trên bác bỏ. Có thể vẫn thiếu UX riêng cho archive nhưng chưa có beneficiary evidence.
- **Cơ chế, ĐÃ XÁC MINH** · Demo chọn CUDA nếu có, fallback CPU, load checkpoint và bilinear unwarping. Dependencies demo pin numpy 1.23.4, OpenCV 4.7.0.68, torch 1.13.0. **SUY LUẬN** · Backend một ảnh dễ đóng gói, môi trường cũ có integration cost. Không chạy kiểm chứng. [demo.py](https://raw.githubusercontent.com/tanguymagne/UVDoc/main/demo.py), [requirements](https://raw.githubusercontent.com/tanguymagne/UVDoc/main/requirements_demo.txt).
- **Thay đổi hiện nay** · **ĐÃ XÁC MINH** · PaddleOCR đã thực hiện phần tích hợp cần thiết.
- **Resurrection, TRANH CÃI** · Sách giấy vẫn hoạt động, scanner wrapper khó chứng minh hồi sinh công nghệ chết.
- **PoC bốn ngày, GIẢ THUYẾT** · Chụp 20 trang cong có transcription, so CER cùng OCR engine trước/sau. Tiêu chí giảm median CER 20% tương đối, không tăng lỗi trên hơn 4/20 ảnh. Đây là ngưỡng đề xuất, không phải số paper.
- **Đối thủ/evidence against** · PaddleOCR chính là đối thủ trực tiếp đã đủ chức năng. Không xác minh replication độc lập và không có nghiên cứu nhu cầu archive. Loại khỏi shortlist.
- **Điểm sơ bộ** · Value 3 / Gap 1 / Feasibility 4 / Kiroween fit 1 / Research credibility 2 / Reproducibility 3 / Differentiation 1 / Beneficiary evidence 2.

## Rejected leads

- Bringing Old Photos Back to Life, CVPR 2020, M3 research, practice ít nhất M3 · wrapper/demo đã tồn tại. Chưa tìm được khoảng trống cụ thể, không lập thêm card.
- Time-Travel Rephotography, SIGGRAPH Asia 2021, M3 research qua released code, practice CHƯA RÕ · thay đổi diện mạo khuôn mặt không chứng minh phục hồi sự thật lịch sử. Chưa kiểm tra licence/core code nên bỏ sớm. [Project tác giả](https://time-travel-rephotography.github.io/).
- UVDoc · research đã được hấp thụ vào maintained tool, loại theo chính tiêu chí lane.
- Olli wrapper chung · maintained upstream làm giảm gap và Resurrection fit.

## Debate log

- Đọc được w4/signals.md ở lượt đầu. Chưa có challenges của nhóm khác tại lượt kiểm tra đó.
- Gửi challenge w4 về tính hợp lệ demo Cognitive Interview, ghi trong challenges.md. Không kết luận paper của w4 sai khi chưa đọc nó.
- Thay đổi quan điểm w2-C2 sau khi theo redirect repo, thừa nhận Olli đang phát triển.
- Thay đổi w2-C3 sau khi mở PaddleOCR docs, từ “có thể packaging gap” sang loại vì adoption hiện hữu.
- Lượt cuối đọc thêm k1/w3/w4 signals, gửi counterexample Stryker cho W3-C3 và câu hỏi provenance số liệu k1-C1. Chưa nhận phản hồi.

## failures và giới hạn

- Lệnh tìm file `rg --files` thất bại vì môi trường ánh xạ rg sang grep. Đã dùng pathlib chỉ liệt kê/đọc đúng signals.md và challenges.md của các worker.
- Web reader không mở được UVDoc PDF 236 MB, bản compressed 40 MB và arXiv PDF 50 MB. arXiv HTML v3 trả 404. Không lấy số nghiên cứu từ snippet làm verified.
- GitHub API không truy cập được qua web reader, đã đọc thành công bằng GET urllib, có pacing >1 giây giữa request.
- Không gọi Semantic Scholar citation graph thành công trong đợt này. Không dùng citation count. Tìm replication bằng truy vấn web chỉ là tìm kiếm hẹp, kết luận chưa tìm thấy không chứng minh không tồn tại.
- Không kiểm thử runtime, không có user interview, không chứng minh commercial adoption của InkSight/Olli. Chưa kiểm tra đầy đủ issue bodies và App Store listing.
- README chứa lệnh cài đặt và publish, notebook có lệnh tải file. Xem đó là dữ liệu mô tả, không thi hành. Không thấy prompt injection rõ ràng.
- Đã đọc common-rules trước w2. Không tải skill từ vùng ~/.codex vì common-rules cấm đọc vùng đó. Phát biểu ban đầu về dùng skill Orca chưa được thực hiện, CLI handoff theo lệnh dispatch trực tiếp.
- Đóng nghiên cứu sớm trong time box sau ba leads không đạt shortlist. Chưa thực hiện checkpoint phút 35 và 50, không đợi phản hồi đồng nghiệp. Đây là giới hạn quy trình, không được coi là đã hoàn thành đủ ba vòng debate.

## Pass 2

COORD-W2-1, truy cập 2026-11-29. Giữ nguyên pass 1 để lưu dấu giới hạn khảo sát. Sàng lọc mới phủ software engineering, defensive security, accessibility, NLP/IR và digital preservation. **SUY LUẬN** · Pass 1 không đủ để kết luận toàn bộ L2 không có ứng viên mạnh. Pass 2 tìm được một lead đáng validation về Classic Mac, mức độ chắc chắn vẫn thấp hơn quyết định xây.

### Screening

Các nguồn primary đã mở trực tiếp trừ dòng nêu CHƯA RÕ. Quyết định keep/reject là SUY LUẬN của w2. Maturity ghi research / practice, không suy số người dùng từ stars. Không xác nhận artifact badge nếu chỉ thấy repo.

| ID / lĩnh vực | Paper · venue/year | Artifact và nguồn paper | Practice status | Keep/reject và lý do |
|---|---|---|---|---|
| w2-S01 · SE | Tyche: Making Sense of Property-Based Testing Effectiveness · UIST 2024 | [repo](https://github.com/tyche-pbt/tyche-extension), DOI 10.1145/3654777.3676407 | M3/M4, extension và browser viewer, support Hypothesis | Keep để kiểm tra sâu, thiếu UX chung đã được giải, có thể còn gap adapter |
| w2-S02 · SE | Pynguin: Automated Unit Test Generation for Python · ICSE Companion 2022 | [repo](https://github.com/se2p/pynguin), [venue](https://conf.researchr.org/details/icse-2022/icse-2022-demo---demonstrations/4/Pynguin-Automated-Unit-Test-Generation-for-Python), DOI 10.1145/3510454.3516829 | M3/M4, tool có docs/package | Reject wrapper test generation chung, tool hướng practitioners đã tồn tại, Resurrection yếu |
| w2-S03 · systems/SE | Triangulating Python Performance Issues with Scalene · OSDI 2023 | [repo](https://github.com/plasma-umass/scalene), [venue](https://www.usenix.org/conference/osdi23/presentation/berger) | M3/M4, profiler/package/UI hiện hữu | Reject vì thực hành đã hiện thực, chưa cần niche mới |
| w2-S04 · security | SugarCoat · CCS 2021 | [artifact](https://github.com/brave/sugarcoat), [paper](https://www.peteresnyder.com/static/papers/sugarcoat-ccs-2021.pdf) | M3/M5 lịch sử, repo archived nhưng [Shields](https://brave.com/shields/) còn resource replacement | Reject giả định chưa adoption, archive không chứng minh chức năng đã chết |
| w2-S05 · security | Accountable JavaScript Code Delivery · NDSS 2023 | [repo](https://github.com/iesiyok/accountable-js), [paper](https://www.ndss-symposium.org/wp-content/uploads/2023/02/ndss2023_f96_paper.pdf), DOI 10.14722/ndss.2023.24096 | M3/M3, prototype extension/server/model Tamarin | Keep để xem blocker, chưa thấy UX giải được coordination/browser integration |
| w2-S06 · accessibility | VoxLens · CHI 2022 | [repo](https://github.com/athersharif/voxlens), [paper](https://faculty.washington.edu/wobbrock/pubs/chi-22.04.pdf) | M3/ít nhất M3, JS library có integration | Reject wrapper chart chung đã có, vẫn cần dữ liệu/chart author support |
| w2-S07 · NLP/reading | ScholarPhi: Augmenting Scientific Papers with Just-in-Time, Position-Sensitive Definitions of Terms and Symbols · CHI 2021 | [repo](https://github.com/allenai/scholarphi), [paper](https://scholarphi.org/assets/pdf/scholarphi-chi-2021.pdf) | M3/M4, repo còn push 2026 và reader/API/pipeline | Reject gọi nghiên cứu abandoned, extraction pipeline/integration là phần khó, chưa chứng minh gap mới |
| w2-S08 · IR/discovery | CiteSee · CHI 2023 | [public demo artifact/project](https://openreader.semanticscholar.org/CiteSee), DOI 10.1145/3544548.3580847 | M3/M3, demo subset, code riêng chưa xác minh | Reject scope bốn ngày vì cần reading history và corpus integration, Resurrection yếu |
| w2-S09 · NLP/access | Paper Plain · TOCHI, project ghi 2022 và presentation CHI 2024, năm journal chưa đối chiếu | [repo](https://github.com/allenai/paper-plain), [project](https://openreader.semanticscholar.org/PaperPlain) | M3/M3, backend scripts và demos, README ghi UI TBD | Reject generic simplifier, medical comprehension cần đánh giá riêng, Resurrection yếu |
| w2-S10 · NLP | Context-Aware Document Simplification · Findings ACL 2023 | [repo](https://github.com/liamcripwell/plan_simp), [paper](https://aclanthology.org/2023.findings-acl.834/), DOI 10.18653/v1/2023.findings-acl.834 | M3/M3, research pipeline | Reject vì beneficiary/workflow và lợi thế trước LLM hiện tại chưa xác minh, không có dead technology cụ thể |
| w2-S11 · preservation | Macintosh Type/Creator Codes: Improving Identification of Files from MacOS Classic · iPRES 2024 | [artifact directory](https://github.com/thorsted/Born-Digital-Scripts/tree/main/TC%20Identification), [paper](https://ipres2024.pubpub.org/pub/frnya0ft/release/1), DOI 10.21428/5676bf2d.76aad2e6 | M3/M3, draft scripts + CSV + disk image | Keep, legacy metadata thật, gap extraction/lookup tích hợp có bằng chứng |
| w2-S12 · preservation | Preserving Users’ Knowledge of Contemporary and Legacy Computer Systems · iPRES 2024 | [paper](https://ipres2024.pubpub.org/pub/tc52q3z1/release/1), DOI 10.21428/5676bf2d.ff6a2943, artifact CHƯA RÕ | M1 theo prototype mô tả, practice CHƯA RÕ | Reject khỏi L2 tới khi tìm được released code/data, giữ làm hướng nghiên cứu ngoài shortlist |

11 leads có artifact/demo link xác định và một lead bị loại do thiếu artifact, tổng 12 leads mới. Một số paper mới được mở metadata/project ở screening, không gán số kết quả là đã xác minh. Ba card sau dựa trên full text và source code đã đọc.

### w2-O4 · Classic Mac identification có provenance — ưu tiên validation

- **Research, w2-C9, ĐÃ XÁC MINH** · Thorsted, *Macintosh Type/Creator Codes*, iPRES 2024, DOI 10.21428/5676bf2d.76aad2e6. Công bố 29/08, presentation 17/09/2024. Research M3, bằng chứng efficacy chỉ small-n. Mục Identification Tests dùng 11 files, DROID 6.7.0/PRONOM v116 nhận diện 7, gồm một bằng extension. Hai tệp data fork rỗng còn resource fork. Type/Creator cung cấp thêm identity ứng dụng. Không phải randomized benchmark. Chưa có replication độc lập được xác minh. [Full text](https://ipres2024.pubpub.org/pub/frnya0ft/release/1).
- **Problem/beneficiary, TRẢI NGHIỆM NGƯỜI DÙNG** · PACKED xử lý disk images của ba tổ chức từ năm 2017–2018. Báo cáo mô tả tra code để nhận dạng tệp cũ sau DROID/Siegfried. Đây là bằng chứng quy trình có thật, không phải khảo sát market size. **CHƯA RÕ** số tổ chức còn cần và tần suất. Ngày xuất bản trang hiện tại không xác minh, không dùng crawl date làm ngày sự kiện. [Báo cáo PACKED/Meemoo](https://kennisbank.meemoo.be/inzichten-en-praktijk/exporting-files-from-disk-images-of-diskettes-from-the-1980s-and-1990s).
- **Practice, ĐÃ XÁC MINH** · M3 cho script cụ thể. Artifact có CSV, draft Python và `iPres-10.img`. Repo tổng 3 stars, push 03/06/2025, 0 issues/PR, CC0-1.0 theo API. Không suy licence dataset gốc từ licence repo. **CHƯA RÕ** điều khoản tái phân phối TCDB gốc. [API repo](https://api.github.com/repos/thorsted/Born-Digital-Scripts), [directory API](https://api.github.com/repos/thorsted/Born-Digital-Scripts/contents/TC%20Identification).
- **Gap/mechanism, ĐÃ XÁC MINH** · Draft đọc `com.apple.FinderInfo`, tách hai mã bốn byte, đọc resource fork size và lookup pandas CSV. Không parse HFS image/AppleDouble trực tiếp. Khi thiếu FinderInfo, code vẫn dùng biến `type_code` chưa được gán, suy ra một failure path qua static reading, chưa chạy. **SUY LUẬN** · Gap là chuỗi extraction → lookup → evidence report cùng xử lý metadata mất, thay vì chỉ thêm giao diện cho CSV. [Core source](https://raw.githubusercontent.com/thorsted/Born-Digital-Scripts/main/TC%20Identification/TC-lookup-draft-uni.py).
- **Vì sao chưa adoption, SUY LUẬN** · Bằng chứng hỗ trợ integration cost và metadata dễ mất. Chưa có bằng chứng tác giả bỏ dự án hay không ai sử dụng. Tác giả còn mô tả dùng TCDB tool tháng 05/2026 để nhận diện Discus, tức nghiên cứu đã có sử dụng thực tế hẹp. [Primary practitioner post](https://preservation.tylerthorsted.com/2026/05/).
- **Điều gì thay đổi, SUY LUẬN** · Artifact CSV và fixture 2024 giảm công thu thập dữ liệu, thư viện parser hiện hữu giảm chi phí xử lý container. Không có đột phá AI cần thiết. Cần kiểm tra coverage/code collisions.
- **Resurrection, SUY LUẬN** · Khôi phục khả năng nhận diện và chọn đúng ứng dụng cho tài liệu Classic Mac dùng Finder metadata, nền tảng đã lỗi thời. Fit 4/5 nếu demo thực sự làm người dùng truy cập được nội dung. Chỉ báo tên ứng dụng thì tác động yếu hơn. Liên quan chủ đề C09 disk images nhưng bằng chứng mới là phương pháp và benchmark iPRES 2024, không tự mở lại lead cũ nếu lý do bị loại vẫn còn.
- **PoC bốn ngày, GIẢ THUYẾT** · Giới hạn input AppleDouble/MacBinary hoặc listing HFS có Type/Creator, lookup có provenance, báo fork còn/mất và export manifest. Hai ngày đầu phải chứng minh extraction metadata thật, rồi làm review UI. Demo dùng fixture public và một tập độc lập có ground truth. Thành công khi 100% mã của fixture khớp listing reference, xử lý đúng file không có code, tìm thêm ít nhất hai identity đúng mà baseline không xác định. Phải công bố tệp nào là holdout, không gọi dữ liệu tác giả là replication.
- **Alternative/competitor, ĐÃ XÁC MINH** · HFSExplorer/unHFS và script tác giả đã hỗ trợ extraction/lookup. *What the .SIT!?* còn mở archive/disk image trong browser, có preview và sửa Type/Creator khi nhận ra format. Tác giả tool công bố 24/08/2026, người dùng mô tả thành công trong thread. Đây là đối thủ mạnh chống generic converter. **CHƯA RÕ** nó có bảng nhận diện TCDB/provenance và audit batch theo yêu cầu curator không. [Primary developer thread](https://tinkerdifferent.com/threads/what-the-sit.5568/).
- **Evidence against** · Benchmark tác giả rất nhỏ và có thể chọn mẫu thuận lợi. Bản ghi Type/Creator có thể sai hoặc mất, lookup không chứng minh nội dung còn nguyên. Existing browser converter làm khác biệt hẹp đi. Không được gọi nhận diện là phục hồi dữ liệu đã mất.
- **Unverified assumptions** · Quyền dataset, nhu cầu curator cho report, tập holdout, collisions, khả năng giải pháp hiện hữu đáp ứng gần hết. Không có lý do chắc chắn để build trước khi kiểm tra các giả định này.
- **Điểm** · Value 3 / Gap 2 / Feasibility 4 / Kiroween fit 4 / Research credibility 2 / Reproducibility 4 / Differentiation 2 / Beneficiary evidence 3.

### w2-O5 · Tyche adapter cho property testing — loại wrapper chung

- **Research, w2-C10, ĐÃ XÁC MINH** · *Tyche*, UIST 2024, DOI 10.1145/3654777.3676407, M3. §7.1 có 40 phản hồi hợp lệ từ 44 người, 24 là students. So với Hypothesis statistics + examples, median incorrect pairwise rankings là 0 so với 1 ở ba tasks, common-language effect size lần lượt 0.84/0.68/0.77. Task Python Interpreter không significant, p=0.26. Không phải số bug production được sửa. Chưa xác minh independent replication. [Paper §7/Table 1](https://harrisongoldste.in/papers/uist24-tyche.pdf).
- **Problem/beneficiary** · Developer dùng PBT cần xem generator có thật sự tạo edge cases. **CHƯA RÕ** quy mô nhóm cần adapter chưa có, willingness to adopt.
- **Practice, ĐÃ XÁC MINH** · M4. Repo 30 stars, push 01/03/2026, MIT, 9 issues và 1 PR tại lúc đọc. Có native Hypothesis Observability, extension và browser viewer. Hỗ trợ QuickCheck còn experimental theo README. [Repo](https://github.com/tyche-pbt/tyche-extension), [API metadata](https://api.github.com/repos/tyche-pbt/tyche-extension).
- **Gap reason** · **ĐÃ XÁC MINH** · Input cần observability JSON Lines và features/domain instrumentation. **SUY LUẬN** · Chi phí adapter/thiết kế features có thể cản adoption ở framework cụ thể. Không có bằng chứng “chưa có UX”. [Source extension](https://raw.githubusercontent.com/tyche-pbt/tyche-extension/main/src/extension.ts).
- **Cơ chế/port** · **ĐÃ XÁC MINH** · Webview dùng React, `parseLatestDataLines` → `buildReport` → property view. Browser đã có file picker, nên một viewer mới ít thêm giá trị. Không cần GPU. [App.tsx](https://raw.githubusercontent.com/tyche-pbt/tyche-extension/main/webview-ui/src/App.tsx).
- **Điều gì thay đổi** · Nothing thiết yếu cho prototype. Artifact đã cung cấp framework tích hợp.
- **Resurrection** · **TRANH CÃI** · PBT và QuickCheck vẫn hoạt động. Dán nhãn hồi sinh tư tưởng cũ không đủ. Chưa có nền tảng chết cụ thể cần port.
- **PoC bốn ngày, GIẢ THUYẾT** · Adapter cho một framework chưa hỗ trợ, kèm ba generators có quality khác nhau và mutant ground truth. Thành công nếu output hợp lệ, report nhận đủ events và người dùng phân biệt generator lỗi với tốt. Phải kiểm tra support hiện tại trước khi chọn framework. Chưa chọn vì chưa thấy nhu cầu.
- **Alternative/evidence against** · Tyche chính chủ đã đủ lõi. Issues về optional-field parsing, data-over-time và refresh chứng minh maintenance work, không tự chứng minh cơ hội sản phẩm mới. Paper cảnh báo sampling bias và ecological validity. [Issues](https://github.com/tyche-pbt/tyche-extension/issues).
- **Unverified assumptions** · Nhóm thiếu adapter, lợi ích tăng so với contribution upstream, nguồn test workloads.
- **Điểm** · Value 3 / Gap 1 / Feasibility 4 / Kiroween fit 1 / Research credibility 3 / Reproducibility 4 / Differentiation 1 / Beneficiary evidence 3.

### w2-O6 · Accountable JS — gap có thật nhưng blocker sâu

- **Research, w2-C12, ĐÃ XÁC MINH** · *Accountable JavaScript Code Delivery*, NDSS 2023, DOI 10.14722/ndss.2023.24096, M3. §XII/Table II chạy 200 trials mỗi website/config trên laptop i5/16GB. Case Hello World thêm 2 requests, 2.06 kB và 20 ms first-pixel overhead so baseline 196 ms. Đây là case nhỏ, không đại diện toàn web. §XIII thừa nhận race condition do extension không ngắt rendering engine. Chưa xác minh independent replication. [Full PDF](https://www.ndss-symposium.org/wp-content/uploads/2023/02/ndss2023_f96_paper.pdf).
- **Problem/beneficiary, SUY LUẬN** · Đội cung cấp web app nhạy cảm muốn chứng minh client nhận code đã audit. Đối tượng thật được paper khảo sát gồm Nimiq/WhatsApp. Số bên cần giải pháp và chi phí adoption CHƯA RÕ.
- **Practice, ĐÃ XÁC MINH** · M3. Repo 0 stars, push 13/01/2023, 1 issue, AGPL-3.0. Có extension, eval và Tamarin models, không có bằng chứng production protocol riêng. [Repo](https://github.com/iesiyok/accountable-js), [API](https://api.github.com/repos/iesiyok/accountable-js).
- **Gap reason, ĐÃ XÁC MINH về yêu cầu** · Server cần manifest/signing/response header và protocol log. **SUY LUẬN** · Coordination nhiều bên và thiếu browser integration quan trọng hơn UX. Không thể quy thiếu adoption cho “nobody packaged it”.
- **Core path/port, ĐÃ XÁC MINH** · `ActiveContent` serialize scripts/iframes, hash inline code hoặc lấy integrity/hash map cho external resource. Manifest extension dùng MV3 nhưng để host/matches trống, cần cấu hình case. **SUY LUẬN** · Không phải project chỉ cần đổi Manifest V2 sang V3. [active.js](https://raw.githubusercontent.com/iesiyok/accountable-js/main/accjs-extension/content/active.js), [manifest](https://raw.githubusercontent.com/iesiyok/accountable-js/main/accjs-extension/manifest.json).
- **Thay đổi hiện nay** · Nothing được xác minh giải quyết race/browser API hạn chế. LLM không tự cung cấp bảo đảm protocol.
- **Resurrection, TRANH CÃI** · Hồi sinh prototype ít hoạt động chưa chứng minh công nghệ chết có giá trị bị mất. Web signing/auditing vẫn là lĩnh vực hoạt động.
- **PoC bốn ngày, GIẢ THUYẾT** · Local site tự kiểm soát, signed manifest, thay một inline script để extension báo mismatch, ghi latency và số false alerts. Thành công demo khi 20/20 mutations có chủ đích được phát hiện. Không được gọi đó là chặn mọi malicious code vì race condition còn tồn tại.
- **Alternative/evidence against** · Code Verify và CSP/SRI đã giải từng phần. Protocol mới cần trust/log infrastructure để có accountability đầy đủ. Extension demo hoặc “signature badge” che các giả định này sẽ gây hiểu nhầm. Không ưu tiên cho Kiroween.
- **Unverified assumptions** · Browser compatibility hiện nay, log service vận hành, adoption của protocol sau 2023, licence integration cụ thể.
- **Điểm** · Value 4 / Gap 3 / Feasibility 2 / Kiroween fit 1 / Research credibility 4 / Reproducibility 3 / Differentiation 3 / Beneficiary evidence 2.

### Kiểm tra adoption/citations bổ sung

- **w2-C17, ĐÃ XÁC MINH** · Kiro blog 17/11/2025 minh họa sinh property và generators, sau đó sử dụng Tyche quan sát inputs/coverage. Tyche còn có listing Visual Studio Marketplace. Đây là evidence distribution mạnh hơn số stars. Không suy rằng Kiro giải toàn bộ domain-specific PBT. [Kiro primary](https://kiro.dev/blog/property-based-testing/), [Marketplace](https://marketplace.visualstudio.com/items?itemName=HarrisonGoldstein.tyche).
- **ĐÃ XÁC MINH metadata** · Semantic Scholar Graph API trả 7 citations cho DOI Tyche tại ngày truy cập. Titles gồm *PropCov*, *Ephyra*, *An Empirical Evaluation of Property-Based Testing in Python*. Chưa đọc full text các bài này, nên không gọi chúng là replication. Trang talk UMD 08/04/2026 mô tả mở rộng Tyche sang QCheck/Rackcheck, bằng chứng hoạt động tiếp nối, chưa phải controlled replication. [API](https://api.semanticscholar.org/graph/v1/paper/DOI:10.1145/3654777.3676407?fields=title,citationCount,citations.title,citations.year,citations.url), [UMD](https://talks.cs.umd.edu/talks/4558).
- **ĐÃ XÁC MINH metadata** · DOI iPRES Classic Mac trả 0 citations trong Semantic Scholar tại ngày truy cập. Không suy ra không có adoption. Bài practitioner của chính tác giả 2026 và PACKED là loại bằng chứng thực hành khác. Query DOI Accountable JS trả 404, chưa có citation graph của lead đó. [API Classic Mac](https://api.semanticscholar.org/graph/v1/paper/DOI:10.21428/5676bf2d.76aad2e6?fields=title,citationCount,citations.title,citations.year).

### Debate log pass 2

- Nhận correction coordinator về sampling bias, chấp nhận và mở rộng sang năm lĩnh vực.
- Đã đọc signals/challenges của k1/w3/w4, sau đó đọc thêm w1/signals khi xuất hiện và w3/challenges ở lượt cuối. Chỉ đọc hai loại file cho phép.
- Đã gửi hai challenge mới về Tyche adoption tới W3-C4 và Olli diagram support tới W1-C5. Đã trả lời bổ sung w3 gửi w2-C10, đồng ý property-authoring khác observability nhưng đưa Kiro làm counterexample cho gap generic.
- k1 chấp nhận correction nhãn 1400 scripts từ pass 1. w4 chấp nhận ground truth và tách đúng/sai trong CI demo. Không tự gọi đó là xác nhận ứng viên của w2.
- Đã thay đổi nhận định Classic Mac sau khi tìm What the .SIT!? 2026, từ packaging converter có thể còn trống sang gap audit/provenance hẹp và chưa chứng minh nhu cầu. Đây là lý do hạ Gap/Differentiation xuống 2.
- Các lần check mailbox pass 2 đều No messages tại thời điểm kiểm tra. Không nhận phản biện mới với O4–O6 trước đóng báo cáo.

### Rejected leads và quyết định pass 2

- **Ưu tiên validation tiếp theo** · O4 Classic Mac, vì có paper + code + sample + practitioner evidence và fit lịch sử rõ. Cần chứng minh audit report giúp curator làm việc tốt hơn script/HFSExplorer/What the .SIT!?. Chưa đủ để quyết định xây.
- Tyche generic viewer/property generator · upstream tool, Marketplace và Kiro đã đáp ứng nhiều chức năng cơ bản.
- Accountable JS wrapper · browser race và coordination/log infrastructure còn nguyên, bốn ngày chỉ chứng minh controlled demo.
- SugarCoat resurrection · repo archived nhưng method từng deployed và product hiện vẫn nói resource replacement, chưa xác minh lý do archive và không giả định technology bị khai tử.
- ScholarPhi/CiteSee/Paper Plain/plan_simp · reading tools và research pipelines hiện hữu, chưa xác minh niche beneficiary hoặc lịch sử công nghệ chết phù hợp.
- Pynguin/Scalene/VoxLens · tools đã có, khảo sát này chưa tìm thấy phần thiếu có beneficiary evidence đủ mạnh.
- Preserving Users’ Knowledge · nhu cầu phù hợp nhưng released artifact chưa xác minh, loại khỏi L2, có thể chuyển researcher khác nếu họ theo prototype không cần public code.

### failures và giới hạn pass 2

- PubPub legacy-user-knowledge page có lần open thành công nhưng subsequent opens timeout, direct urllib trả HTTP 403. Search index trả phần text dài, không dùng số thực nghiệm chưa mở trực tiếp. Không tạo được file `ipres-source.html` vì lỗi xảy ra trước write.
- GitHub directory URL `TC%20Identification` bị web reader từ chối, đã đọc directory metadata qua GitHub API GET và mở raw scripts. Không tải/chạy disk image hay code.
- Semantic Scholar DOI Accountable JS trả 404. Hai DOI Tyche/Classic Mac trả thành công. Không biến missing index thành kết luận thiếu adoption.
- Một số repo issues page trả lỗi loading. Tyche issue titles được lấy qua GitHub REST API, chưa audit sâu từng issue. Không suy số lỗi nghiêm trọng từ open issue count.
- Các lượt web mở cùng URL có thể có thời điểm timeout khác nhau. Các source numerical dùng cho card O4–O6 đều đã đọc phần full text chứa kết quả, không dựa riêng abstract.
- Không cài dependencies, chạy code nghiên cứu, liên hệ tác giả hoặc tạo tài khoản. README/Marketplace yêu cầu install/contact và W3C yêu cầu gửi issue đều được xem là dữ liệu, không thực hiện. Không thấy prompt injection rõ ràng.
- Chưa có runtime validation, independent replication, holdout Classic Mac hay xác nhận licence dataset gốc. Bốn ngày chỉ là estimate tĩnh sau đọc core path.
- Pass 2 là đợt bổ sung theo dispatch mới. Các lượt debate diễn ra trong lúc sàng lọc và trước handoff, không được gọi hồi tố là đã làm đúng ba mốc thời gian của pass 1.

**Kiểm tra đối thủ cuối** · Đã mở trực tiếp What the .SIT!? và xác minh trang có bảng Name/Type/Creator/Data/Rsrc, mở resource fork, AppleDouble sidecars và xuất emulator image. Không đưa file vào hoặc chạy WASM. Vì vậy ngay cả “browser hiển thị Type/Creator” cũng đã có. O4 chỉ còn giả thuyết về lookup identity ứng dụng + provenance/audit liên kết baseline, phải so trực tiếp với tool này trước khi giữ. Gap 2 là mức trần tạm thời, có thể xuống 1 nếu tính năng đó cũng tồn tại sau khi kiểm thử. [Trang sản phẩm primary](https://bluescsi.com/what-the-sit/).

Một click web đầu dùng URL thay reference ID bị invalid arguments, đã sửa reference và mở thành công. Không có nội dung hay file bên ngoài RUN/w2 bị sửa.
