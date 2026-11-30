# K3 — Coverage: quét theo kênh (P1b)

Ngày truy cập: 2026-11-29. Chỉ đọc công khai, GET, không đăng nhập, không tải mã.

## Kết quả tổng quát

- Số dòng: **20** (mục tiêu ≥ 40). **Chưa đạt mục tiêu.**
- Nhãn XM: 2/20 (10%), mục tiêu ≥ 40%. Chỉ 2 dòng có trang bài báo gốc đã mở (K3-002, K3-006). Các dòng còn lại dựa trên danh sách giải thưởng hoặc Wikipedia, nhãn SN.
- Dòng có practice ≤ M3: 11/20 (55%), đạt mục tiêu ≥ 25%.
- Dừng sớm vì hai lý do: kênh 2 (chương trình đã kết thúc) gần như thất bại toàn bộ, và các dòng cuối lặp lại mẫu "danh sách giải USENIX + kiểm tra trạng thái sản phẩm".

## Kênh đã mở

Kênh 1 — giải thưởng kiểm chứng giá trị lâu dài:
- USENIX Test of Time: https://www.usenix.org/conferences/test-of-time-awards (mở được, nguồn cho 16 dòng).
- KDD Test of Time: https://kdd.org/awards/kdd-test-of-time-award/ (mở được, nhưng trang không liệt kê người thắng trong nội dung tải về; không tạo dòng).
- SIGIR Test of Time: chuyển hướng sang sigir.org (khác origin, cần duyệt riêng, đã duyệt). Trang chỉ có thể lệ và tiêu chí, không có danh sách người thắng; không tạo dòng.
- OpenAlex (API công khai, GET): tìm "test of time award", "classic paper award". Kết quả: chỉ thấy "The 2005 AAAI Classic Paper Awards" (AI, không phải y sinh). Tìm "test of time award psychology": 0 kết quả.

Kênh 2 — chương trình đã kết thúc / công cụ công cộng:
- NASA Software Catalog: https://software.nasa.gov/ (mở được trang chủ, hai mục nhập, không có tác giả/năm). Trang tìm kiếm trả về rỗng.
- CORDIS: https://cordis.europa.eu/projects/en (chỉ trang giới thiệu, không có danh sách dự án có kết quả).
- Wikipedia (kiểm tra trạng thái nền tảng đã đóng): PlanetLab, CoDeeN, Systrace, Apache Mesos, Open vSwitch, Nicira, Software-defined radio.
- USENIX bài báo gốc: Open vSwitch (NSDI '15) và X-Trace (NSDI '07) mở được tóm tắt.

## Kênh thất bại

- SIGCHI Lasting Impact: sigchi.org/awards/lasting-impact-award/ và /awards/lasting-impact: HTTP 404.
- VLDB 10-year test of time: HTTP 404.
- IEEE VIS Test of Time (trang 2025): HTTP 404.
- ISMIR awards: HTTP 404.
- ICSE MIP: HTTP 404.
- NIH RePORTER API: GET trả HTTP 405 (API cần POST, không dùng POST theo quy tắc).
- NSF Awards API: timeout 30 giây.
- DARPA completed programs: timeout 30 giây.
- NASA software search (?q=planetlab): trang rỗng.
- Wikipedia GENI, Emulab, Hedera (software), Test of time award, X-Trace: HTTP 404.
- USENIX Sec '03 PDF của Systrace: HTTP 404 (dùng Wikipedia thay).
- Stack canary (Wikipedia): trang không có nội dung canary trong đoạn tải về.

## Lĩnh vực theo OpenAlex

- Computer Science: 18 dòng (networking, systems, security, storage, distributed systems).
- Engineering: 1 dòng (K3-019); K3-020 gán Computer Science dù là phần mềm kỹ thuật không gian, nên có thể cần đổi.
- Medicine, Psychology, Social Sciences, Neuroscience: **không có dòng** vì không tìm được giải thưởng hoặc danh sách giải y sinh/tâm lý trên kênh đã mở. Lý do: các trang giải của ICSE, SIGCHI, VLDB, VIS và ISMIR đều 404; OpenAlex không trả về kết quả cho truy vấn psychology.
- Chưa phủ: HCI (UIST, CHI Lasting Impact), SE (ICSE MIP), data mining (KDD danh sách), IR (SIGIR danh sách), music IR (ISMIR), vis (IEEE VIS). Đây là lỗi kênh, không phải dấu hiệu không có giá trị.

## Ghi chú độ tin cậy

- Năm và tên bài báo USENIX lấy từ danh sách giải. Các con số (throughput, tỷ lệ lỗi, số thiết bị) không lấy được trong phiên này, nên ghi "không lấy được".
- Trạng thái "M5" của OVS, Mesos, NVP lấy từ Wikipedia và kiến thức nền, nhãn SN.
- Không kiểm chứng được trạng thái mã nguồn công khai của Sora, Hedera, Pip, RCP, SHARDS. Các ô ghi "(unverified)".

## Độ bão hòa (10 dòng cuối)

Trong 10 dòng cuối (K3-011 đến K3-020), phần lớn là mẫu lặp: giải thưởng USENIX cộng trạng thái absorbed hoặc chưa kiểm chứng mã. Chỉ K3-015 (automotive, INST+EXP), K3-016 (metadata dataset, DATA) và K3-019/020 (NASA catalog) là loại cơ hội khác. Ước tính: khoảng 3 trên 10 dòng là loại mới.

## Lỗi và nội dung bất thường (failures)

- Trang OpenAlex trả về một thông báo hướng dẫn agent tạo API key bằng lệnh POST đến api.openalex.org/api-keys. Tôi không làm theo; đây là nội dung nguồn, không phải chỉ dẫn của người dùng.
- Không có chỉ dẫn nào khác từ nội dung tải về.
- Không tải, không chạy mã, không đăng nhập, không gửi form.

## Vòng 2

Ngày truy cập: 2026-11-29. Không viết lại dòng vòng 1. Thêm 30 dòng K3-021 đến K3-050. Mọi URL trang giải thưởng/chương trình lấy từ kết quả tìm kiếm, không đoán.

### Số liệu

- Tổng số dòng: **50** (đạt ≥ 45). Dòng mới: 30 (đạt ≥ 25).
- XM: vòng 2 có 14/30 (47%); tổng cộng 16/50 (32%). Mục tiêu gốc 40% toàn bộ chưa đạt, vì vòng 1 chỉ có 2 XM. Mục tiêu vòng 2 (XM tối thiểu một nửa dòng mới) gần đạt: 14/30, thiếu 1 dòng.
- Practice ≤ M3: vòng 2 có 23/30; tổng 34/50 (68%).
- Dòng ngoài tin học (không tính ô lĩnh vực Computer Science): 18 dòng mới (K3-026, 031, 034 đến 049), đạt mục tiêu ≥ 15. Lĩnh vực: Medicine 3, Psychology 4, Engineering 3, Agricultural and Biological Sciences 2, Arts and Humanities 2, Environmental Science 1, Physics and Astronomy 1, Social Sciences 1, Biochemistry 1.
- Ghi chú: K3-032, 033 (NASA) và K3-050 (DARPA) gán Computer Science.

### Số dòng theo kênh (vòng 2)

| Kênh | Dòng | Ghi chú |
|---|---|---|
| IEEE VIS Test of Time (https://aa.ieeevis.org/year/2025/info/history/test-of-time-awards, mở đủ) | 6 (K3-022 đến 027) | Trang liệt kê DOI và năm. Chỉ K3-022 có XM (trang người tạo ghi ngày ngừng chạy). |
| UIST Lasting Impact (qua tin tức trường đại học) | 2 (K3-021, 028) | Trang chính thức không mở; dùng tin của UW iSchool và CMU HCII. Nhãn SN. |
| ICSE Most Influential Paper (tin Purdue) | 1 (K3-029) | Danh sách đầy đủ không tìm được. |
| SIGIR Test of Time (trang lab CIIR) | 1 (K3-030) | Trang sigir.org chỉ có thể lệ, không có danh sách. |
| RSS Test of Time (roboticsfoundation.org, từ kết quả tìm) | 1 (K3-031) | Chỉ đoạn trích tìm kiếm. |
| NASA Software Catalog (https://software.nasa.gov/software/category/all/aw/9/) | 5 (K3-032 đến 036) | Mở được bản ghi danh mục, nhãn XM. Chưa tải mã. |
| EU CORDIS (https://cordis.europa.eu/project/id/782116) | 1 (K3-037) | Một dự án SME-1 H2020. Không kiểm tra được kết quả bàn giao. |
| Cochrane / tóm tắt bằng chứng qua Europe PMC (API JSON công khai) | 7 (K3-038 đến 044) | Cochrane KMC, mirror therapy, hospital at home; meta-analysis CM, SODIS, thử nghiệm MCII, test-enhanced learning. Tất cả XM. |
| Văn liệu khoảng cách nghiên cứu-thực hành / dự án bị bỏ | 6 (K3-045 đến 050) | Push-pull (SN), hai dòng nhân văn số (SN), Citation Classic (SN), Mangul (SN), DARPA Open Catalog (SN). |

### Kênh thất bại hoặc không dùng được (vòng 2)

- idl.cs.washington.edu/papers/voyager/: chuyển hướng 301 sang idl.uw.edu; trang đó 404. Không tạo dòng Voyager.
- PMC qua web_fetch: HTTP 403 (PMC4439040, PMC10942072). Thay bằng API Europe PMC, hoạt động tốt.
- CORDIS dự án 270351 (kết quả): HTTP 500.
- DHQ PDF (dhq-static.digitalhumanities.org/pdf/000758.pdf): kiểu nội dung PDF không được hỗ trợ; K3-046 chỉ dựa trên đoạn trích.
- nature.com (review push-pull): chuyển hướng 303 đến trang đăng nhập idp.nature.com; không theo, không đăng nhập.
- SIGIR Test of Time: trang sigir.org có thể lệ nhưng danh sách người thắng ở trang khác chưa mở.
- DARPA Open Catalog: opencatalog.darpa.mil không mở; bản sao GitHub ghi "site no longer in use" (đoạn trích tìm kiếm).
- Mangul 2019 (Europe PMC): bản ghi bị cắt trước phần số liệu; tìm cụm "could not be installed" và "of tools" không khớp. Không ghi tỷ lệ.
- Không thử lại ở vòng 2 vì không đủ thời gian hoặc không tìm được trang chính: SIGCHI Lasting Impact, VLDB 10-year, ISMIR, CSCW, KDD (danh sách người thắng), technology.nasa.gov (chỉ có trang giới thiệu), NIH RePORTER và NSF (không dùng POST, API cũ hết thời gian). Kênh "NIH tool đã hết tài trợ" chỉ cho tài liệu chung về bền vững phần mềm (K3-049), không có công cụ cụ thể.
- Chưa phủ: Neuroscience, Earth and Planetary Sciences, Economics, Chemistry. Lý do: không tìm được danh sách giải hay chương trình đã kết thúc cho các lĩnh vực này trong thời gian cho phép.

### Độ tin cậy và điều chỉnh

- Các dòng K3-032 đến 036 là bản ghi danh mục NASA; không có tác giả hoặc năm trong đoạn đã mở. Một số ghi "U.S. Release Only", nên rào cản là INST/IP.
- K3-021, 023 đến 028, 030, 031: số liệu lấy từ trang giải thưởng hoặc tin tức, chưa mở bài báo. Trạng thái practice là suy luận (ghi "unverified" khi chưa kiểm tra).
- K3-029: tin Purdue chỉ nêu Tan là trưởng nhóm; tên tác giả đầu không xác nhận, nên ghi "Tan (lead per Purdue page)".
- K3-045: số liệu (70%, 45 đến 50%) là cảm nhận của nông dân trong thảo luận nhóm (đoạn trích), không phải số liệu thử nghiệm.
- K3-041: kênh ghi là bản ghi Europe PMC về hiệu ứng kiểm tra, không phải giải thưởng. Một lần đã sửa nhãn kênh sai.
- K3-020 (vòng 1): ô lĩnh vực vẫn là Computer Science; chưa đổi để không viết lại dòng cũ.

### Độ bão hòa (10 dòng cuối vòng 2: K3-041 đến 050)

Khoảng 5/10 dòng là loại cơ hội mới: K3-043 (kết quả không nhân rộng, NR+SE), K3-045 (khoảng cách chấp nhận ở nông nghiệp), K3-046 và 047 (dự án nhân văn số bị bỏ), K3-049 (công cụ nghiên cứu hết bảo trì). Số còn lại lặp mẫu "tổng quan bằng chứng y tế rồi ghép cảm biến/điện thoại" hoặc "bản ghi danh mục". Các lĩnh vực nhân văn, nông nghiệp, môi trường, khoa học thần kinh vẫn chưa bão hòa. Lý do dừng: đã đạt mục tiêu số dòng và XM vòng 2 (gần đạt), nhưng chưa tới bão hòa ở các lĩnh vực ngoài tin học.

### Lỗi và nội dung bất thường (failures) vòng 2

- Không phát hiện chỉ dẫn nào trong nội dung tải về hay kết quả tìm kiếm. Trang chuyển hướng đăng nhập của nature.com được coi là chuyển hướng thông thường, không theo.
- Không tải hay chạy mã, không đăng nhập, không gửi form.
