# Báo cáo độ phủ — P1c Đông Á (`e1`: Tiếng Nhật, Tiếng Hàn, Tiếng Trung)

## Tổng quan
- **Tổng số dòng:** 44 dòng (`E1-001` đến `E1-044`), phân bổ đều giữa 3 ngôn ngữ: **15 tiếng Nhật (`ja`)**, **14 tiếng Hàn (`ko`)**, **15 tiếng Trung (`zh`)**.
- **Chất lượng nguồn (`Label`):** 44/44 dòng đạt **`XM`** (100% đã mở trực tiếp trang báo cáo KAKEN, trang bài báo J-STAGE/JOS/AAS/DBpia/Koreascholar, hoặc bản ghi OAI-PMH/DOAJ gốc có số liệu/tóm tắt đầy đủ).
- **Khoảng trống thực tiễn (`Practice maturity <= M3`):** 40/44 dòng (**90.9%**) ở mức M1–M3; 4 dòng ở mức M4–M5 (`E1-019`, `E1-026`, `E1-030`, `E1-039`, gắn mã `AB`) cộng 1 dòng M2 có mã `INF+AB` (`E1-029`) để hiệu chuẩn bản đồ sản phẩm tiếng Anh.
- **Phân bổ lĩnh vực (OpenAlex, 9 lĩnh vực, không lĩnh vực nào vượt 30%):**
  - `Medicine`: 10 dòng (22.7%)
  - `Computer Science`: 9 dòng (20.5%)
  - `Engineering`: 7 dòng (15.9%)
  - `Agricultural and Biological Sciences`: 5 dòng (11.4%)
  - `Environmental Science`: 5 dòng (11.4%)
  - `Social Sciences`: 3 dòng (6.8%)
  - `Materials Science`: 3 dòng (6.8%)
  - `Arts and Humanities`: 1 dòng (2.3%)
  - `Physics and Astronomy`: 1 dòng (2.3%)

---

## Chi tiết theo ngôn ngữ & kênh nguồn

### 1. Tiếng Nhật (`ja`) — 15 dòng (`E1-001` – `E1-015`)
- **Kênh đã dùng thành công:**
  - `CiNii Research Projects API` (`cir.nii.ac.jp/opensearch/projects`) để tìm mã đề tài tài trợ JSPS đã kết thúc, sau đó mở trực tiếp báo cáo tổng kết `seika` trên **`kaken.nii.ac.jp`** (4 dòng: `16K12222`, `18H03263`, `21K00633`, `21320092`).
  - `J-STAGE Search API` (`api.jstage.jst.go.jp`) + mở trực tiếp trang bài báo toàn văn/tóm tắt trên **`jstage.jst.go.jp`** (11 dòng trải rộng y tế/phục hồi chức năng, nông nghiệp, thủy sản, kết cấu hạ tầng, gỗ lịch sử, ngôn ngữ học).
- **Tiểu lĩnh vực đã phủ:** bảng điều khiển chăm sóc điều dưỡng (`E1-001`), đo đạc 3D dưới nước đục (`E1-002`), quang phổ NIR đạm đất (`E1-003`), phục hồi nhận thức qua nấu ăn (`E1-004`), nhận dạng ngôn ngữ ký hiệu Nhật theo vùng miệng (`E1-005`), gõ laser kiểm tra bong tróc hầm bê tông (`E1-006`), hệ thống dạy tự-tha động từ và ngữ liệu Hinoki (`E1-007`, `E1-008`), dự báo thủy triều đỏ và bẫy chia ngẫu nhiên (`E1-009`), âm thanh nuốt cổ/trong tai (`E1-010`, `E1-011`), sóng đàn hồi không phá hủy gỗ lớn (`E1-012`), sàng lọc sa sút trí tuệ bằng ASR/TTR (`E1-013`) và VR theo dõi mắt (`E1-015`), dự báo nảy mầm lúa gieo sạ khô (`E1-014`).
- **Tiểu lĩnh vực chưa phủ & lý do:** nghiên cứu cơ khí nặng/vật liệu lượng tử sâu trong `JSME` hoặc ngành y dược phân tử vì thiếu góc độ ứng dụng phần mềm/thiết bị thực dụng ngắn hạn; chưa khai thác kho lưu trữ riêng của từng trường đại học Nhật (institutional repositories) do J-STAGE và KAKEN đã đủ sâu và mở hoàn toàn.
- **Kênh gặp lỗi:** `kaken.nii.ac.jp/opensearch/` trả lỗi HTTP `403 Exceeds allowed rate` (đã chuyển sang `cir.nii.ac.jp/opensearch/projects` + trang HTML `kaken.nii.ac.jp/ja/report/...` và hoạt động ổn định).

### 2. Tiếng Hàn (`ko`) — 14 dòng (`E1-016` – `E1-029`)
- **Kênh đã dùng thành công:**
  - **`KAIST KOASAS OAI-PMH`** (`koasas.kaist.ac.kr/oai/request`): khai thác trực tiếp 6 công trình/luận văn nghiên cứu bị xếp kho từ Graduate School of Culture Technology và Mechanical Engineering (`E1-016` – `E1-021`).
  - **`DBpia`** (truy cập qua DOI `10.5573/ieie...` của Viện Kỹ sư Điện tử & Thông tin Hàn Quốc IEIE và các hội nghị KFPS/KRS, đọc trực tiếp thẻ `citation_abstract`): 7 dòng (`E1-022` – `E1-027`, `E1-029`).
  - **`Koreascholar`** (`db.koreascholar.com`): 1 dòng sinh thái học bọ cánh cứng mặt đất toàn quốc (`E1-028`).
  - `OpenAlex API` + `KIPS KTSDE` (`ktsde.kips.or.kr`) + `JKPMHN` (`jkpmhn.org`) dùng để định vị và kiểm tra mở cổng.
- **Tiểu lĩnh vực đã phủ:** phân loại phong cách hòa âm Markov (`E1-016`), đũa chỉ huy gia tốc kế (`E1-017`), cân bằng độ khó game tự động (`E1-018`), thanh thời gian ngữ nghĩa dựa trên chat (`E1-019`), vùng âm thanh cục bộ (`E1-020`), lớp phủ chống oxy hóa SOFC (`E1-021`), cân gia cầm bằng Mean-shift + OCR (`E1-022`), kiểm chuẩn phantom CT (`E1-023`), tách sự kiện âm thanh đa nguồn NTF-HMM (`E1-024`), radar thụ động sóng FM dùng CNN (`E1-025`), ECG không dây (`E1-026`), giả lập HIL giải mã lỗi TCU xe bánh xích (`E1-027`), bản đồ đa dạng sinh học bọ cánh cứng (`E1-028`), điều khiển cử chỉ tay Kinect (`E1-029`).
- **Tiểu lĩnh vực chưa phủ & lý do:** các bài báo Y học cổ truyền Hàn Quốc (한의학 / bắt mạch 맥진) và một số bài nông nghiệp KCI trên cổng ScienceON/KISS/KCI bị chặn tường lửa hoặc thu phí nên không lấy được bản gốc `XM` trực tiếp; ETRI Journal chủ yếu xuất bản bằng tiếng Anh nên không đưa vào tập tiếng Hàn.
- **Kênh gặp lỗi:**
  - `koreascience.kr`: treo kết nối / trả 0 byte qua `curl`.
  - `kci.go.kr`, `dspace.kci.go.kr`, và DOI chuyển hướng về KCI (`10.17958/ksmt...`): bị tường lửa web KISTI (`042-869-6736`) chặn với thông báo từ chối truy cập bất thường.
  - `earticle.net` và `kiss.kstudy.com`: trả HTTP `403 Forbidden`.
  - `s-space.snu.ac.kr` và `ir.ymlib.yonsei.ac.kr`: chặn bởi JS anti-bot cookie challenge (`jc-data`).
  - `scholarworks.bwise.kr/cau/oai/request`: trả phản hồi rỗng.

### 3. Tiếng Trung (`zh`) — 15 dòng (`E1-030` – `E1-044`)
- **Kênh đã dùng thành công:**
  - **`Journal of Software` (`jos.org.cn`)**: truy cập trực tiếp HTML toàn văn 4 bài (`E1-030` – `E1-033`), gồm sửa lỗi tự động C/C++, kiểm chứng rò rỉ bộ nhớ concolic, phòng mổ không tiếp xúc đa kênh, và đọc khẩu hình tiếng Trung cấp câu (ChLipNet).
  - **`Acta Automatica Sinica` (`aas.net.cn`)**: truy cập trực tiếp HTML song ngữ (`?viewType=HTML`) 2 bài (`E1-034`, `E1-035`) về đánh giá EEG tự kỷ bằng wavelet coherence và nhận dạng động tác phục hồi chi trên SODDAG-SVM.
  - **`DOAJ API v2`** (`doaj.org/api/v2/articles/...`) đọc trực tiếp tóm tắt và số liệu của các tạp chí lõi tiếng Trung truy cập mở (*Industrial Water Treatment*, *Journal of Soil and Water Conservation*, *Journal of Sun Yat-sen Univ Med Sci*, *Chinese Journal of Hearing and Speech Rehabilitation*, *China Oils and Fats*, *Progress in Steel Building Structures*, *Chinese Journal of Stroke*): 9 bài (`E1-036` – `E1-044`).
  - `Gitee` (`gitee.com/duyu09/MKTY-System`) đã mở kiểm tra nhưng không đưa vào bảng chính do là đồ án tốt nghiệp đại học 2025 dạng tích hợp LLM tổng quát, ít đóng góp phương pháp định lượng mới.
- **Tiểu lĩnh vực đã phủ:** phân tích tĩnh/sửa lỗi C/C++ (`E1-030`, `E1-031`), tương tác phòng mổ vô trùng (`E1-032`), đọc khẩu hình P2P+P2CC (`E1-033`), EEG tự kỷ (`E1-034`), phục hồi chức năng sau đột quỵ (`E1-035`), cảm biến mềm tổng nitơ nước thải (`E1-036`), xói mòn đất bãi thải (`E1-037`), pháp y tảo cát chết đuối (`E1-038`), nhạc cắt khuyết trị ù tai (`E1-039`), kiểm định dầu trà giả bằng LF-NMR (`E1-040`), từ nhớ 3D kiểm tra khuyết tật mối hàn (`E1-041`), dự báo đột quỵ theo trễ thời tiết (`E1-042`), giàn thí nghiệm keo tụ PLC tự động (`E1-043`), phục hồi ngôn ngữ thính giác-lời nói trẻ khiếm thính (`E1-044`).
- **Tiểu lĩnh vực chưa phủ & lý do:** Nông nghiệp thị giác máy trên `tcsae.org` và Đông y trên `xb.bucm.edu.cn` bị chặn `403`, và vật lý quang học trên `opticsjournal.net` bị Alibaba WAF chặn, nên chuyển sang các tạp chí nông nghiệp/thực phẩm/môi trường mở trên DOAJ.
- **Kênh gặp lỗi:**
  - `tcsae.org`, `xb.bucm.edu.cn`: HTTP `403 Forbidden`.
  - `opticsjournal.net` (`10.3788/...`): bị Alibaba WAF JS challenge (`acw_sc__v2`).
  - `sciengine.com` (`10.1360/...`, `10.3724/...`): trả trang bọc JS 2.6 KB không chứa nội dung tóm tắt.
  - `gdnykx.cnjournals.org`: HTTPS trả 0 byte.

---

## Nhận xét bão hòa (Saturation note)
Trong 10 dòng cuối (`E1-035` đến `E1-044`):
- Có **8/10** dòng mang lại bài toán hoặc cơ chế kỹ thuật thực sự mới so với các dòng trước (phân tầng lỗi SODDAG-SVM trong phục hồi đột quỵ `E1-035`, cảm biến mềm tổng nitơ `E1-036`, yếu tố đất-đá cho xói mòn bãi thải `E1-037`, tiêu hóa enzyme + CNN tảo cát pháp y `E1-038`, LF-NMR kiểm định dầu trà `E1-040`, gradient mô-đun từ 3D tách ứng suất dư mối hàn `E1-041`, độ trễ nhiệt độ 72h dự báo đột quỵ `E1-042`, và giàn PLC tạo dữ liệu huấn luyện keo tụ `E1-043`).
- Chỉ **2/10** dòng (`E1-039` trị ù tai đã có sản phẩm tiếng Anh `AB`, và `E1-044` phục hồi ngôn ngữ trẻ em gần với nhóm can thiệp phục hồi trước đó) lặp lại mẫu quen thuộc.
- **Kết luận:** Dữ liệu ở cấp độ *ứng dụng chuyên ngành* vẫn đa dạng cao, tuy nhiên ở cấp độ *mẫu kỹ thuật* (thay thế cảm biến/quy trình thủ công đắt đỏ bằng xử lý tín hiệu cổ điển + ML gọn nhẹ), các mẫu đã bắt đầu lặp lại rõ rệt và đã vượt chỉ tiêu tối thiểu ở cả 3 ngôn ngữ nên dừng đúng quy tắc.

---

## Failures
- **Lỗi công cụ/kết nối:** Một lệnh `curl` tới `koreascience.kr` (`task-24`) bị treo và phải hủy; từ đó mọi lệnh `curl` đều gắn `--max-time 15`. Một lệnh `curl` sau đó vào trang bài viết `koreascience.kr` trả về `0` byte.
- **Tường lửa / chặn truy cập:** `kaken.nii.ac.jp/opensearch` (`403 Exceeds allowed rate`), `kci.go.kr` & `dspace.kci.go.kr` (tường lửa KISTI chặn IP), `earticle.net` (`403`), `kiss.kstudy.com` (`403`), `tcsae.org` (`403`), `xb.bucm.edu.cn` (`403`), `s-space.snu.ac.kr` & `ir.ymlib.yonsei.ac.kr` (`jc-data` JS challenge), `opticsjournal.net` (`acw_sc__v2` JS challenge), `sciengine.com` (JS wrapper), `gdnykx.cnjournals.org` (0 byte HTTPS), `scholarworks.bwise.kr/cau/oai` (phản hồi rỗng).
- **Bảo mật / Prompt injection:** Không phát hiện chỉ thị bất thường hay prompt injection nào trong các trang và API công khai đã truy cập. Không thực thi mã tải về, không cài đặt gói, không đăng nhập hay ghi ngoài `RUN/e1/`.
