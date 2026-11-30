# Agent C, P2: O1 "Forum afterlife": phép thử phủ, phương án, dữ liệu demo

- Ngày kiểm tra: 2026-11-27. Khoảng 25 lượt search/fetch/check, trong đó kiểm tra URL chạy hàng loạt bằng script và tính là 2 lượt.
- Dữ liệu thô nằm trong `agent-c/scratch/p2/`: `apple.csv`, `fitnest.csv`, `ids.txt`, `sample.txt`, `wbext-bg.js`. Coi là dữ liệu không tin cậy.
- Nhãn: ĐÃ XÁC MINH / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ.

---

## 1. Phép thử phủ (falsification)

### 1.1 Cách lấy mẫu Apple

- **Nguồn URL:** Stack Exchange API, site `apple` (Ask Different), truy vấn `"discussions.apple.com/thread"`, 3 trang × 100 kết quả.
  - Trích được **345 thread ID khác nhau** mà người thật đã dẫn link (ĐÃ XÁC MINH).
  - Tổng số bài trên Ask Different nhắc tới `discussions.apple.com` là **1.420** (`filter=total`, ĐÃ XÁC MINH). Đây là số bài, không phải số link duy nhất.
- **Mẫu:** 35 ID, chọn ngẫu nhiên theo hai nhóm:
  - 15 ID cũ (6–7 chữ số, thời Jive, khoảng trước 2015, SUY LUẬN theo dải số);
  - 20 ID mới (9 chữ số).
- **Mỗi ID kiểm tra 3 thứ:**
  - (a) `https://discussions.apple.com/thread/<id>` hiện trả về gì;
  - (b) mirror `https://discussions-apple.com/thread/<id>/`. Phương pháp đã được kiểm chứng: thread 256392294 có trên mirror trả 200; URL không có `/` cuối trả 301 sang dạng có `/`;
  - (c) `archive.org/wayback/available`, nghỉ 4 giây giữa các request. **Không gặp 429**: n=35 đầy đủ, 0 lỗi.

### 1.2 Kết quả Apple (ĐÃ XÁC MINH, 2026-11-27)

| Nhóm | n | URL gốc | Mirror 200 | Wayback có snapshot | Snapshot chụp 2026-11-10…18 | Mirror hoặc Wayback |
|---|---|---|---|---|---|---|
| Tất cả | 35 | **35/35 → 301 `https://support.apple.com/`** | **0/35 (0%)** | **30/35 (86%)** | 23/30 | 30/35 (86%) |
| ID cũ | 15 | 15/15 → 301 | 0/15 | 13/15 (87%) | 10/13 | 13/15 |
| ID mới | 20 | 20/20 → 301 | 0/20 | 17/20 (85%) | 13/17 | 17/20 |

Diễn giải:

- **Mirror discussions-apple.com không phủ link mà người ngoài thật sự trỏ tới (0/35).**
  - Các thread thấy trong danh sách mirror có ID khoảng 256.313.201–256.392.295, ngày tạo chủ yếu từ 08 đến 11/2026 (ĐÃ XÁC MINH qua `/latest/`).
  - SUY LUẬN: mirror hiện chỉ có thread **gần đây**. Câu "every thread keeps its original URL path" đúng về định dạng nhưng gần như không đúng về độ phủ đối với link cũ.
  - Câu bác bỏ X-06/X-12 ("mirror + Wayback đã đủ") vì vậy **đúng một nửa**: lưu trữ chủ yếu do **Wayback** gánh, không phải mirror.
- **Wayback phủ 86%.** Trong đó 23 trên 30 snapshot được chụp trong cửa sổ read-only 10–18/11. SUY LUẬN: nhiều khả năng đến từ đợt Archive Team hoặc ArchiveBot vào phút chót.
  - Còn 5/35 (14%) không có snapshot nào: 5053666, 7384988, 255743439, 254259338, 252776981.
- **Không có lối vào tự động.** 100% URL gốc là redirect 301 về trang chủ hỗ trợ (soft-404).
  - Mã nguồn tiện ích Wayback chính thức (`webextension/scripts/background.js`, ĐÃ XÁC MINH): chỉ bật gợi ý khi `details?.statusCode >= 400` trong `webRequest.onCompleted`, và chỉ khi người dùng đã bật `not_found_setting`.
  - Một chuỗi 301 → 200 vì vậy **không kích hoạt** gợi ý. Đây là SUY LUẬN từ code, chưa test trong trình duyệt thật.
- **Theo ngưỡng X-06** ("chỉ mở lại nếu mirror + Wayback phủ <80%"): phủ là 86%, nên **khoảng trống lưu trữ của Apple không đủ để mở lại**. Khoảng trống còn lại là **truy cập và nối link**: 86% nội dung còn đó, nhưng 0% link cũ tự dẫn tới nó.
- Giới hạn của phép đo: mẫu chỉ lấy link từ Ask Different, nên lệch về chủ đề kỹ thuật. Wayback availability chỉ xét đúng URL `thread/<id>`, không xét biến thể có query string.

### 1.3 Fitbit và Google Nest (ĐÃ XÁC MINH, 2026-11-27)

| Nguồn | n | URL gốc | Wayback (đúng URL) |
|---|---|---|---|
| community.fitbit.com thread (`/t5/.../td-p/` hoặc `/m-p/`, lấy từ kết quả search) | 9 hợp lệ (1 lỗi mạng) | **9/9 → 301 `https://support.google.com/googlehealth/community`** | **0/9**. Kiểm tra chéo 2 URL bằng replay `web.archive.org/web/2026/...` đều trả 404 |
| googlenestcommunity.com (không tìm được URL thread qua search; chỉ thử 1 trang board và 1 trang profile) | 2 | 2/2 → 301 `https://support.google.com/googlenest/community` | 1/2 |

- **Fitbit là ca mất thật**: soft-404 và không có bản lưu cho mẫu nhỏ này. Như vậy một resolver **không cứu được gì** ở đây. Đây là bằng chứng phản bác giá trị của resolver thuần túy với forum không được lưu kịp, đồng thời là bằng chứng ủng hộ cho phương án phía admin (lưu trước khi đóng).
- Nest: n quá nhỏ và không phải URL thread, nên CHƯA RÕ.

---

## 2. Phương án cho O1

### Ví dụ đầu-cuối thật dùng chung (ĐÃ XÁC MINH)

- Câu hỏi Ask Different *"Why won't Garage Band open after I updated my Mac mini OS to Monterey (12.7.6)?"*, https://apple.stackexchange.com/questions/488339/ (tạo 2026-11-04). Câu trả lời 488340 (license **CC BY-SA 4.0** theo trường `content_license` của API) dẫn link tới `https://discussions.apple.com/thread/254351747`.
- Hôm nay link đó **301 → support.apple.com/** và mirror trả **404**, trong khi Wayback có snapshot **`20261116113054`**.
- Câu trả lời 23 ngày tuổi đã mất nguồn dẫn chứng.

### Phương án A: Resolver phía người đọc (extension + redirect URL)

- **Ai/khi nào:** người bấm link cũ từ Ask Different, blog hay Reddit, hoặc người dán link cũ tìm được trong ghi chú.
- **Input:** URL gốc, ví dụ `discussions.apple.com/thread/254351747`.
- **Output:** chuyển ngay tới bản lưu tốt nhất, theo thứ tự: mirror giữ path → Wayback snapshot gần ngày đóng nhất → "không có bản lưu" kèm gợi ý tìm theo tiêu đề. Có thêm dạng không cần cài: `https://<service>/r/<url>`.
- **Ví dụ:** `discussions.apple.com/thread/254351747` → mirror 404 → `web.archive.org/web/20261116113054/...`.
- **Khác hiện có:**
  - Tiện ích Wayback chỉ bắt mã ≥400 (ĐÃ XÁC MINH trong code) nên bỏ sót 301 về trang chủ.
  - "Wayback Everywhere" chuyển **mọi** site trừ danh sách loại trừ; người dùng phải tự cấu hình (qua search, chưa cài thử).
  - Các extension cho Reddit chỉ dành cho Reddit.
  - Mirror chỉ phủ thread mới.
- **Cơ chế:** chặn điều hướng theo **danh sách luật domain đã đóng**, không chờ mã lỗi. Tra mirror bằng HEAD, tra Wayback availability API.
- **Chưa xác minh:** hành vi thực của tiện ích Wayback với 301; rate limit của Wayback khi có nhiều người dùng.
- **Ưu:** làm được trong 1 ngày; có số đo rõ (86% Apple). **Nhược:** Fitbit 0% cho thấy vô dụng khi chưa có bản lưu; chỉ người cài mới được lợi; "thêm một extension" là giá trị mỏng; Wayback Everywhere đã phủ được một phần.
- **Business (GIẢ THUYẾT):** không có người trả tiền; chỉ hợp làm OSS hoặc công ích.
- **Phép thử bác bỏ nhỏ nhất:** cài tiện ích Wayback, bật "404 not found", rồi mở URL trong ví dụ. Nếu nó gợi ý snapshot thì A mất khác biệt chính.

### Phương án B: Sửa link chết hàng loạt ở nơi trích dẫn ("IABot cho Q&A/docs")

- **Ai/khi nào:** người biên tập hoặc moderator Stack Exchange, người duy trì docs và README, tác giả blog có nhiều link tới forum đã đóng. Họ cần sửa nguồn trước khi người đọc gặp link gãy.
- **Input:** một nguồn có link, ví dụ tag/site SE qua API, repo GitHub, hoặc sitemap blog, cùng danh sách domain đã đóng.
- **Output:** báo cáo hoặc bản vá: mỗi link chết → snapshot Wayback cụ thể + tiêu đề thread + trạng thái (cứu được / mất hẳn), xuất dạng diff hoặc danh sách edit đề xuất. **Không tự đăng.**
- **Ví dụ:** quét 1.420 bài Ask Different có nhắc `discussions.apple.com`. Bài 488340 được đề xuất thay link bằng `web.archive.org/web/20261116113054/https://discussions.apple.com/thread/254351747`. Với mẫu 35 link: 30 sửa được, 5 đánh dấu "mất hẳn" để tác giả bổ sung lời giải.
- **Khác hiện có:** InternetArchiveBot sửa link chết **trên Wikipedia** (SUY LUẬN theo hiểu biết; phạm vi và khả năng phát hiện soft-404 năm 2026 CHƯA RÕ). Chưa thấy công cụ tương đương cho Stack Exchange, GitHub hay blog (CHƯA RÕ, chưa search kỹ). Mirror và extension không sửa được nguồn.
- **Cơ chế:** SE API (đọc, quota 300/ngày khi không có key) + regex link + availability API + xuất diff.
- **Chưa xác minh:** chuẩn mực cộng đồng SE về edit hàng loạt (có thể bị xem là spam); đọc thì không cần quyền, nhưng ghi qua API thì cần quyền ghi.
- **Ưu:** dữ liệu **hợp lệ** (CC BY-SA 4.0); tác động đo được (số link đã cứu); câu chuyện "hồi sinh link" khớp Resurrection; demo thật trên dữ liệu thật. **Nhược:** người dùng là nhóm hẹp (người biên tập); giá trị giảm nếu Wayback không có bản; rủi ro bị coi là bot spam.
- **Business (GIẢ THUYẾT):** nhà vận hành docs hoặc knowledge base (công ty có docs trỏ tới forum hãng) dùng như một kiểm tra "link-rot CI". Hiện đã có các công cụ kiểm link chung (lychee, markdown-link-check, SUY LUẬN), nhưng chúng báo 301→200 là "OK", nên đây là khác biệt cụ thể có thể kiểm chứng.
- **Phép thử bác bỏ nhỏ nhất:**
  - (1) chạy lychee hoặc link checker phổ biến trên một file chứa URL ví dụ. Nếu nó đã báo lỗi soft-404 thì khác biệt giảm.
  - (2) hỏi trên Meta Ask Different xem đã có nỗ lực sửa link discussions.apple.com chưa (chỉ đọc).

### Phương án C: Chuẩn "afterlife" tĩnh + validator cho admin forum sắp đóng (thu gọn từ D-01)

- **Ai/khi nào:** admin forum nhỏ hoặc vừa trước ngày đóng (Keycloak 12/2026, rOpenSci, The Helper, Digital Press), lúc họ đang định "dùng HTTrack".
- **Input:** domain forum + sitemap (hoặc dump Discourse/phpBB nếu là admin).
- **Output:**
  - (1) **báo cáo validator**: tỷ lệ URL trong sitemap đã có trên Wayback; URL cũ sau khi đóng sẽ trả gì (yêu cầu 410/404 hoặc redirect 1-1, không được 301 về trang chủ); robots có chặn ia_archiver không; license nội dung có được khai báo không;
  - (2) **file `afterlife.json`**: bản đồ URL → vị trí lưu trữ, license, ngày đóng, liên hệ. Resolver (A) và bot (B) có thể đọc file này.
- **Ví dụ:** chạy validator trên `forums.rpgmakerweb.com` (đã kiểm tra thủ công): robots cấm mọi bot trừ Googlebot → cờ đỏ; FAQ nói "data will be deleted" → cờ đỏ; trang chủ có snapshot 2026-11-15; độ phủ thread CHƯA RÕ. Với Apple (sau khi đóng): 301 về trang chủ → cờ đỏ "soft-404".
- **Khác hiện có:** Archive Team và Browsertrix **thu thập**, không chấm điểm hay hướng dẫn cách đóng. Chưa thấy chuẩn khai báo "afterlife" nào (CHƯA RÕ).
- **Ưu:** đúng điểm (a) mà coordinator nêu; phòng ngừa được những ca như Fitbit 0%. **Nhược:** việc làm một lần; không có người trả tiền (X-07); muốn có tác dụng thì cần được chấp nhận rộng; khó demo "tác động" trong 1 tuần.
- **Business (GIẢ THUYẾT):** công ích, hoặc tính năng bán kèm của nhà hosting Discourse hay agency di trú. Chưa có bằng chứng ai sẽ trả tiền.
- **Phép thử bác bỏ nhỏ nhất:** liên hệ 3 admin đang đóng forum (Keycloak, The Helper, Digital Press). Nếu không ai thấy validator đổi được quyết định của họ thì bỏ. Việc liên hệ cần người dùng tự làm, vì vai trò của tôi chỉ là nghiên cứu.

### Phương án D: Chỉ mục "lời giải cũ đã kiểm" cho thiết bị đời cũ

- **Ai/khi nào:** người còn dùng Mac/iPhone hoặc tracker đời cũ (ví dụ Mac mini chạy Monterey 12.7.6), gặp lỗi mà hãng không còn viết tài liệu.
- **Input:** model + phiên bản OS + mô tả lỗi.
- **Output:** danh sách lời giải. Mỗi mục có nguồn (SE CC BY-SA được hiển thị toàn văn; Apple qua Wayback chỉ hiện link + tiêu đề + trích ngắn), nhãn phiên bản áp dụng và trạng thái "đã có người xác nhận".
- **Ví dụ:** truy vấn "GarageBand won't open Monterey 12.7.6" → câu trả lời Ask Different 488340 (toàn văn, CC BY-SA) + link snapshot thread 254351747.
- **Khác hiện có:** mirror (search được nhưng chỉ có thread mới, không gắn phiên bản); Wayback (không search toàn văn); chatbot AI (không trích nguồn kiểm chứng được, SUY LUẬN).
- **Ưu:** giá trị cho người dùng cuối rõ nhất; khớp ý "giá trị đáng tiếp nối" trong debate. **Nhược:** gần như là một search engine, và SE + Google đã làm phần lớn việc này; nội dung Apple không được rehost; nỗi đau người đọc cuối chỉ ở mức M (X-01); dễ biến thành "RAG trên dữ liệu" mà coordinator dặn tránh mặc định.
- **Business (GIẢ THUYẾT):** dịch vụ sửa chữa hoặc tân trang máy cũ; chưa kiểm tra.
- **Phép thử bác bỏ nhỏ nhất:** với 10 lỗi lấy từ mẫu 35 thread, so Google/Ask Different hiện tại với chỉ mục. Nếu Google đã trả lời được ≥8/10 thì D không có chỗ.

### Bảng so sánh

| | A Resolver | B Sửa link hàng loạt | C Afterlife validator | D Chỉ mục lời giải |
|---|---|---|---|---|
| Người dùng | Người đọc | Người biên tập/maintainer | Admin forum | Người dùng thiết bị cũ |
| Bằng chứng nhu cầu | 86% còn bản lưu, 0% tự dẫn tới | 1.420 bài Ask Different, 30/35 link sửa được | Fitbit 0/9 cho thấy cần lưu trước | Yếu (X-01: M) |
| Dữ liệu hợp lệ | Chỉ trỏ link | **CC BY-SA 4.0** | Siêu dữ liệu công khai | Một phần (SE thì có, Apple thì không) |
| Đối thủ | Wayback ext (≥400), Wayback Everywhere | IABot (chỉ Wikipedia), link checker (bỏ sót 301→200) | Không thấy | Google, SE, mirror |
| Demo | H | **H** | M | M |
| Business | Không có | Yếu–TB (link-rot CI) | Không có (công ích) | Yếu |

---

## 3. Dữ liệu cho demo hợp lệ

| Nguồn | License / điều khoản | Trạng thái |
|---|---|---|
| **Stack Exchange (Ask Different) qua API** | `content_license: "CC BY-SA 4.0"` trả về theo từng bài (Q 392789, A 488340) | **ĐÃ XÁC MINH** qua API. Cần ghi công tác giả + link. Trang help/licensing không fetch được. Điều khoản của data dump năm 2026 CHƯA RÕ (không cần dump, API là đủ) |
| **discuss.python.org (Discourse)** | ToS: "User contributions are licensed under a Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported License" | **ĐÃ XÁC MINH** (fetch /tos). Dùng được cho demo phi thương mại có ghi công. Điều khoản NC cần lưu ý nếu bài nộp mang tính thương mại |
| Discourse Meta / ToS mặc định của Discourse | "Content you submit to the forum belongs to you… you license the company…" → **bên thứ ba không có license** | ĐÃ XÁC MINH. Đa số forum Discourse thuộc nhóm này nên **không dùng được** |
| Tilt Forums (static) | `/tos` và `/faq` trả 404; site là bản tĩnh dạng thư mục (`/t/the-future-of-tilt-forums/10276/`, ngày 2026-09-02) | License **CHƯA RÕ**. Không dùng nếu chưa có xác nhận của chủ site |
| Forum OpenStreetMap | `/tos` dẫn tới Terms of Use của OSMF (trang wiki, CC BY-SA cho chính trang đó) | License của **bài đăng** trên forum: CHƯA RÕ |
| RPG Maker Forums | robots cấm; nội dung thuộc tác giả | **Không dùng** (X-14) |
| **Forum tự tạo** (Discourse hoặc phpBB cài cục bộ, bài do đội viết, hoặc chép bài SE CC BY-SA kèm ghi công) | Đội tự sở hữu | Hợp lệ hoàn toàn. Dùng để mô phỏng "đóng forum" cho phương án C |
| Apple qua Wayback | Chỉ **trỏ link** + tiêu đề; không rehost | Rủi ro thấp (SUY LUẬN) |

Gợi ý bộ dữ liệu demo: 1.420 bài Ask Different (CC BY-SA) làm "nơi trích dẫn" + Wayback availability làm "bản lưu" + một forum tự tạo để diễn cảnh "đóng cửa".

---

## 4. Khuyến nghị (SUY LUẬN)

**Ưu tiên B (sửa link hàng loạt), dùng A làm lớp hiển thị phụ, và lấy phần validator 301→200 của C làm tính năng phụ.** Lý do:

- (1) Đây là phương án duy nhất có cả **số đo thật** (86% sửa được, 0% tự dẫn tới), **dữ liệu hợp lệ** (CC BY-SA) và **ví dụ thật mới 23 ngày tuổi**.
- (2) Phương án này nhắm vào khác biệt kiểm chứng được: các công cụ hiện có, gồm tiện ích Wayback (≥400) và link checker (theo suy luận), coi 301 về trang chủ là "OK".
- (3) Phục vụ "người giữ tri thức" (hướng B mà debate cho là vững hơn), không phải người đọc thụ động.

Điểm yếu cần thừa nhận: không có người trả tiền rõ ràng; với forum không được lưu (Fitbit 0/9) thì không cứu được gì.

Hai việc cần chạy trước khi chốt:

- (a) chạy lychee hoặc một link checker phổ biến trên URL ví dụ;
- (b) cài tiện ích Wayback để kiểm tra hành vi với 301.

Nếu cả hai đã bắt được soft-404 thì hạ B xuống.
