# D2 — Phạm vi và chất lượng bằng chứng

Ngày nghiên cứu: 2026-11-29. Phạm vi độc lập: Computer Science, Mathematics, Decision Sciences. Không đọc thư mục của cataloguer khác hoặc kết quả pha trước. Chỉ tạo hai đầu ra trong `RUN/d2/`; không xếp hạng hay chọn ý tưởng thắng.

## Kết quả kiểm đếm

| Chỉ số | Kết quả |
| --- | --- |
| Tổng số công trình | 50, ID d2-001–d2-050 |
| Computer Science | 24 |
| Mathematics | 11 |
| Decision Sciences | 15 |
| XM — đã mở nguồn gốc và đọc phần dùng làm bằng chứng | 48/50, 96% |
| SN — bằng chứng chỉ từ snippet / nguồn phụ | 2/50: d2-037, d2-038 |
| Practice maturity ≤ M3 | 30/50, 60% |
| Cấu trúc | Một bảng catalog, 13 cột, mỗi ô ≤25 từ; hai cột ghi chú ≤12 từ |

Các trường là nhãn field OpenAlex theo phân công, được gán thủ công; không tuyên bố đã tải phân loại từng bài từ OpenAlex. Năm ghi theo bản được dẫn: Sketch dùng năm số tạp chí 2013 dù repository ghi phát hành online 2012; Model Cards 2019 dù arXiv đầu tiên 2018; HomotopyContinuation 2018 dù preprint 2017. Datasheets dùng preprint 2018; Echo State dùng công trình 2001 với bản đính chính 2010. Không coi ngày crawl của công cụ tìm kiếm là năm xuất bản.

## Computer Science — 24 công trình

Đã phủ mỗi nhóm ACM CCS cấp cao được yêu cầu bằng hai công trình:

| Nhóm ACM CCS | ID | Phân vùng đã phủ |
| --- | --- | --- |
| Hardware / architecture | 001, 002 | Capabilities; bộ tăng tốc CNN và dataflow |
| Computer systems organisation | 003, 004 | Exokernel; library OS / unikernel |
| Networks | 005, 006 | DTN; mạng hướng nội dung |
| Software and its engineering | 007, 008 | Synthesis có ràng buộc; kiểu dữ liệu hội tụ cho phần mềm phân tán |
| Theory of computation | 009, 010 | Bằng chứng an toàn mã; interactive proofs cho tính toán thuê ngoài |
| Mathematics of computing | 011, 012 | Exact-real arithmetic; interval arithmetic |
| Information systems | 013, 014 | Temporal Datalog; đại số provenance cho cơ sở dữ liệu |
| Security and privacy | 015, 016 | Quảng cáo riêng tư; truy vấn trên dữ liệu mã hóa |
| Human-centred computing | 017, 018 | Semantic zoom; truy vấn trực tiếp có phản hồi tức thì |
| Computing methodologies | 019, 020 | Tính toán không gian thưa; reservoir computing |
| Applied computing | 021, 022 | Dạy học vật lý; hệ chuyên gia y khoa lịch sử |
| Social and professional topics | 023, 024 | Trách nhiệm tài liệu dữ liệu; minh bạch mô hình |

Phân nhóm mang tính điều hướng: CRDT cũng thuộc systems, INTLAB cũng thuộc Mathematics, Model Cards giao với ML và HCI. Không đếm một dòng vào hai field để đạt chỉ tiêu. HCI classics chỉ có hai dòng; debugger, phục hồi tài liệu/ảnh và accessibility charts đều không có dòng.

Kênh đã dùng:

- Review / tổng hợp: [CRDT comprehensive study](https://asc.di.fct.unl.pt/~nmp/pubs/tr-inria-2011.pdf), [review thiết kế và ứng dụng ESN](https://arxiv.org/abs/2012.02974).
- Giá trị bền vững / giải thưởng: [SIGCOMM Test-of-Time](https://sigcomm.sigcomm.hosting2.acm.org/awards/test-of-time-paper-award) dẫn tới Fall/DTN; [SIGPLAN research highlights](https://sigplan-www.sigplan.hosting.acm.org/Highlights/Papers/) và [ASE influential papers](https://ase-conferences.org/most-influential-papers.html) là các điểm dò, không phải bằng chứng trao giải cho mọi dòng. [Eyeriss retrospective](https://bpb-us-w2.wpmucdn.com/sites.coecis.cornell.edu/dist/7/587/files/2023/06/chen_2016_eyeriss.pdf) là kênh hồi cứu kiến trúc.
- Research→practice gap: [Andes evaluation](https://oli.cmu.edu/wp-content/uploads/2012/05/VanLehn_2005_Andes_Five_Years_of_Evaluations.pdf) nêu việc giảng viên muốn kiểm soát nội dung; [nghiên cứu documentation với 14 practitioners](https://arxiv.org/abs/2206.02923) nêu nhu cầu tích hợp workflow. Không gán nghiên cứu phỏng vấn này là thử nghiệm hiệu quả của Datasheets.
- Open artifacts và chương trình nghiên cứu: MIT DSpace, Berkeley EECS archive, INRIA technical report, arXiv, USENIX; [NASA triển khai ION](https://www.nasa.gov/technology/space-comms/delay-disruption-tolerant-networking-mission-resources/) xác nhận DTN không phải công nghệ chết.
- Lịch sử / phần mềm cũ: trang iRRAM còn liệt kê bản phát hành 2013, sách MYCIN hết in, Pad++ và exokernel. Tuổi của công trình không tự chứng minh dự án bị bỏ rơi.
- GitHub public API: Mirage, Automerge, Taichi; số liệu chi tiết ở phần dưới.

Chưa phủ sâu: kiến trúc lượng tử/analog, lưu trữ và filesystem, giao thức không dây, compilers ngoài synthesis, IR/web search, NLP, vision, CSCW, accessibility, giáo dục ngoài vật lý, luật và nghệ thuật. Lý do: đảm bảo chiều ngang 12 nhóm trong timebox; mỗi nhóm hiện mới hai mẫu, không đại diện toàn bộ nhóm. Không có hạn chế browser-only/hardware-free khi lấy mẫu: CHERI và Eyeriss vẫn giữ, gắn EXP.

Bão hòa cục bộ: 10 dòng CS cuối (015–024) có khoảng **9 dạng cơ hội mới / 1 lặp**; Model Cards lặp mẫu tài liệu có cấu trúc của Datasheets nhưng vẫn cần giữ để hiệu chuẩn AB. CS chưa bão hòa trên toàn ngành.

## Mathematics — 11 công trình

Các ID: 025–034 và 050. Đã phủ optimal transport, randomized numerical linear algebra, sparse-grid approximation, polynomial optimisation / SOS, compressed sensing, operator splitting, Mapper, persistent homology, polynomial homotopy continuation, bifurcation continuation, interval certification.

Kênh đã dùng:

- Field reviews: [Halko–Martinsson–Tropp](https://tropp.caltech.edu/papers/HMT11-Finding-Structure.pdf), [Sparse Grids](https://users.cms.caltech.edu/~hou/papers/Sparse_grids_survey.pdf), [ADMM review với examples](https://web.stanford.edu/~boyd/papers/admm_distr_stats.html), [TDA introduction](https://pmc.ncbi.nlm.nih.gov/articles/PMC8511823/). Có dò thêm Computational Optimal Transport và numerical-algebra software reviews; không dùng đoạn không mở được làm số liệu định lượng.
- Research→practice gaps: phần kết luận TDA review nêu khó quy topological signature về dữ liệu gốc, chi phí và nhu cầu bằng chứng thống kê; đây không phải kết luận TDA vô dụng. Sparse grids cần độ trơn hỗn hợp; SOS không xóa NP-hardness; interval certification có điều kiện nonsingular, square systems.
- Open artifacts: author PDFs, NeurIPS, arXiv, AUTO project history; GitHub API của POT, GUDHI, HomotopyContinuation.jl và AUTO.
- Kiểm tra đã hấp thụ: [SLEPc randomized SVD](https://slepc.upv.es/release/manualpages/SVD/SVDRANDOMIZED.html), [OSQP ADMM](https://osqp.org/docs/solver/index.html), [sản phẩm compressed-sensing MRI](https://www.siemens-healthineers.com/en-uk/magnetic-resonance-imaging/clinical-specialities/compressed-sensing). Trang nhà sản xuất chỉ dùng xác nhận tồn tại sản phẩm, không dùng lời quảng cáo tốc độ làm kết quả của bài Donoho.

Chưa phủ: number theory / cryptographic constructions, combinatorics ngoài các thuật toán liên quan, PDE modeling chuyên ngành, formalised theorem libraries, stochastic calculus, uncertainty quantification rộng hơn sparse grids. Lý do: giữ sự đa dạng ứng dụng mà không kéo dài danh sách các biến thể cùng solver. Chưa khảo sát riêng giải thưởng toán học; kênh review + primary methods + artifacts là nguồn chính.

Bão hòa cục bộ: 10 dòng Math cuối (026–034 và 050) có khoảng **8 dạng mới / 2 lặp**; persistent homology lặp mẫu hình học đa tỉ lệ và certify nối lại interval / polynomial-solving đã có. Mathematics còn xa bão hòa toàn ngành.

## Decision Sciences — 15 công trình

Các ID: 035–049. Đã phủ robust optimisation, multistage stochastic planning, uncertain-preference analysis, outranking, qualitative rule-based decisions, utility elicitation, expert consensus, influence diagrams, efficiency benchmarking, feedback cognitive maps, robust ordinal regression và compromise ranking. Sau khi đạt ít nhất năm mẫu của mỗi field mới đi sâu hơn vào nhánh MCDA; danh mục có thiên lệch MCDA rõ ràng, không coi đó là toàn bộ Decision Sciences.

Kênh đã dùng:

- Review / tổ chức vấn đề: [Marttunen–Lienert–Belton 2017](https://strathprints.strath.ac.uk/61050/) khảo sát tám nhóm problem-structuring và bảy phương pháp MCDA. Có dò taxonomy lựa chọn MCDA nhưng publisher trả 403, không dùng như nguồn đã đọc.
- Gap literature ở nguồn gốc: PROMETHEE thảo luận tham số kỹ thuật khó hiểu của phương pháp outranking; SMAA và UTAGMS xử lý preference information thiếu hoặc không xác định. Dữ liệu đầu vào và cách hỏi người ra quyết định vẫn là giới hạn thực tế, không thể giải bằng UI đơn thuần.
- Open primary artifacts: author PDFs của Bertsimas/Sim, Rockafellar/Wets, Kosko; Numdam số hóa Siskos; LAMSADE manuscript archive; INFORMS primary abstracts; arXiv cho hybrid methods.
- Công trình / nền tảng cũ: [DEX official history](https://kt.ijs.si/MarkoBohanec/dex.html) xác nhận bản MS-DOS cũ được DEXi thay thế, có trên 50 ứng dụng; [RAND ExpertLens](https://www.rand.org/pubs/tools/expertlens.html) là triển khai Delphi còn tồn tại; [Visual PROMETHEE author manual](https://bertrand.mareschal.web.ulb.be/PG2024/assets/vpmanual.pdf) giúp hiệu chuẩn AB. DEX và Delphi vì vậy không được mô tả là phương pháp chưa ai triển khai.
- Giải thưởng: không điều tra riêng award registry của OR/decision analysis; ưu tiên review, archive và bằng chứng triển khai trước khi đào sâu.

Chưa phủ: queueing, scheduling, supply-chain / inventory, auctions / market design, game theory, revenue management, agent-based economics, discrete-event simulation và behavioural decision experiments. Lý do: giới hạn timebox và kênh review đã chọn tập trung mạnh vào MCDA. Đây là các khoảng trống cần tiếp tục tìm ở pha sau, không phải kết quả “không có công trình khả thi”.

Bão hòa cục bộ: 10 dòng Decision cuối (040–049) có khoảng **6 dạng mới / 4 lặp** trong phạm vi field: DEX, UTA, Delphi, influence diagrams, DEA và FCM mở sáu cơ chế; SMAA-2, UTAGMS, VIKOR comparison và SMAA-PROMETHEE chủ yếu mở rộng các họ đã có. Điều này không chứng minh toàn bộ Decision Sciences bão hòa.

## Quy tắc dừng và cách hiểu độ chín

Đã vượt 45 dòng và mọi field vượt năm dòng. Trong **10 dòng cuối của toàn catalog (041–050)**, khoảng **4 dạng mới / 6 mẫu lặp**: UTA elicitation, Delphi, influence-diagram policy evaluation và DEA là bốn nhánh mới; FCM lặp biểu diễn đồ thị, SMAA-2 lặp uncertain ranking, UTAGMS lặp preference fitting, VIKOR comparison lặp compromise ranking, SMAA-PROMETHEE ghép hai họ có sẵn, certify ghép interval methods với polynomial solving. Dừng theo bão hòa cục bộ của đợt tìm hiện tại sau khi đạt targets, trong timebox 60 phút; không tuyên bố bão hòa ba field. Đếm “dạng cơ hội” là nhận định của cataloguer, không phải chỉ số tự động hay số công trình độc lập.

- **Confirmed:** metadata / công thức / số liệu trong nguồn đã mở; các triển khai AB có nguồn cụ thể; repo API tại thời điểm kiểm tra. XM nghĩa là đọc nguồn gốc, không có nghĩa kết quả đã tái lập độc lập. Nguồn abstract không có số đo thì giữ kết quả định tính, không tự thêm n.
- **Inferred:** UX, INF, DATA, INST là giả thuyết về rào cản phù hợp nhất nếu chưa có nghiên cứu adoption trực tiếp. Ghi chú now-feasible và resurrection là hướng liên hệ để nghiên cứu tiếp, không là bằng chứng tính mới hoặc thị trường. `none` không bắt buộc cho mọi công trình đang sống: một lineage cũ vẫn có thể được tái đóng gói, nhưng không được gọi dự án hiện tại là đã chết.
- **Unknown:** thị phần, tất cả sản phẩm thương mại đã hấp thụ từng thuật toán, replication độc lập và licence từng thành phần. Practice thấp là mức bằng chứng đã xác nhận trong lượt tìm, **không** khẳng định trên thế giới chưa có triển khai cao hơn. UNK ở Privad/CryptDB tránh suy đoán công ty đã đóng dự án vì kinh doanh.
- Research maturity dựa vào dạng chứng cứ của công trình và artifact liên quan; M0 được dùng cho theorem / phương pháp thuần toán, không mang nghĩa toán học yếu. M2 không được gán chỉ vì bài cũ hoặc nhiều trích dẫn. M4/M5 ở practice phản ánh phần mềm / dịch vụ / sản phẩm đã hấp thụ, không bảo đảm hiệu quả trong một ngữ cảnh ứng dụng mới. AB thương mại được đặt ít nhất M4 theo yêu cầu mã hóa của catalog; không từ đó suy ra sản phẩm đóng là open source.
- Với lĩnh vực đã có các thư viện / sản phẩm nhưng chưa kiểm tra exhaustively như Mapper, DEA, utility elicitation và robust optimisation, coordinator nên xác minh absorption trước khi dùng maturity làm bộ lọc ý tưởng.

## GitHub API: sức khỏe repo đã kiểm tra

GET công khai, tuần tự, nghỉ tối thiểu 1,1 giây sau mỗi request thành công; không đăng nhập, không thực thi mã repo. Stars chỉ là snapshot, không là bằng chứng chất lượng hay chấp nhận thị trường. Last push không đồng nghĩa bản phát hành. Repo implementation / descendant không mặc nhiên là repo gốc của paper.

| Repo / API đã GET | Stars | Last push UTC | Licence do API trả | Quan hệ |
| --- | --- | --- | --- | --- |
| [taichi-dev/taichi](https://api.github.com/repos/taichi-dev/taichi) | 28,481 | 2026-10-05 | Apache-2.0 | Compiler của họ Taichi |
| [mirage/mirage](https://api.github.com/repos/mirage/mirage) | 3,035 | 2026-11-01 | ISC | Mirage library OS |
| [automerge/automerge](https://api.github.com/repos/automerge/automerge) | 6,764 | 2026-11-27 | MIT | Triển khai hậu duệ CRDT, không phải repo gốc report 2011 |
| [JuliaHomotopyContinuation/HomotopyContinuation.jl](https://api.github.com/repos/JuliaHomotopyContinuation/HomotopyContinuation.jl) | 227 | 2026-11-26 | MIT | Polynomial solving và certification |
| [auto-07p/auto-07p](https://api.github.com/repos/auto-07p/auto-07p) | 154 | 2025-06-26 | null | AUTO; null không có nghĩa public domain |
| [GUDHI/gudhi-devel](https://api.github.com/repos/GUDHI/gudhi-devel) | 336 | 2026-11-13 | MIT | Triển khai persistent homology; cần kiểm tra licence từng thành phần |
| [PythonOT/POT](https://api.github.com/repos/PythonOT/POT) | 2,867 | 2026-11-27 | MIT | Optimal transport / Sinkhorn implementation |

Các nguồn triển khai bổ sung dùng để chỉnh absorption: [ReservoirPy ESN](https://reservoirpy.readthedocs.io/en/stable/api/reservoirpy.ESN.html), [SLEPc](https://slepc.upv.es/release/manualpages/SVD/SVDRANDOMIZED.html), [OSQP](https://osqp.org/docs/solver/index.html), [Hugging Face Model Cards](https://huggingface.co/docs/hub/main/model-cards), [INTLAB 14.1 licence](https://www.tuhh.de/ti3/rump/intlab/Obtain_INTLAB.shtml), [Spotfire translation history](https://www.cs.umd.edu/projects/hcil/spotfire/). Không kiểm tra GitHub API các nguồn này, nên không bịa stars hay last push.

## failures

- `https://api.github.com/repos/irram/irram` trả HTTP 404; vòng kiểm tra metadata kết thúc sau bảy repo thành công. Không suy ra iRRAM đã chết từ đường dẫn dự đoán sai. Dùng trang chính thức iRRAM cho d2-011; không ghi stars/licence cho nó.
- Publisher/DOI bị 403 hoặc inaccessible: Provenance Semirings DOI; SMAA 1998; DEA publisher page; VIKOR publisher page; UTA original-paper publisher URL; taxonomy MCDA DOI; AMS numerical-algebra review DOI. Provenance, DEA, VIKOR có bản paper thay thế đã đọc. UTA chuyển sang bài ứng dụng 1983 đã mở. SMAA 1998 giữ SN. Không lấy số liệu chưa xác nhận từ nguồn bị chặn.
- ELECTRE III PDF tải được nhưng không có text trích xuất; screenshot mở không cung cấp nội dung đọc hữu ích trong công cụ. Giữ SN, không giả vờ đã đọc phương pháp trong scan. Metadata xác nhận qua bibliography LAMSADE; implementation MCDA-ULaval chỉ thấy trong search snippet, lần mở trang bị timeout, nên absorption M4 ở dòng 038 cần kiểm tra tiếp.
- Các trang có lời mời / hướng dẫn bên ngoài đã gặp: USENIX media yêu cầu cài Flash để xem video; Berkeley archive mời gửi email xin định dạng khác; DEX chỉ cách tải/unpack; INTLAB chỉ cách thanh toán/liên hệ; Hugging Face chỉ cách tạo card và commit; Visual PROMETHEE mời gửi email dịch phần mềm; các publisher có login/signup/download prompts. Chỉ coi là dữ liệu nguồn, không làm theo, không gửi tin, không tạo tài khoản, không thanh toán, không cài đặt và không chạy mã tải xuống. Không gặp chỉ thị prompt-injection rõ ràng yêu cầu đổi nhiệm vụ.
- Hạn chế phương pháp: không audit từng repo hoặc chạy artifact; không rà soát bằng sáng chế; không kiểm định hiệu quả lâm sàng MYCIN trong hiện tại. Không thực hiện thao tác repo/Git, cloud hoặc môi trường dùng chung. Không có failure ngăn hoàn thành hai đầu ra; các hạn chế truy cập đã được giữ lại trong nhãn và ghi chú.
