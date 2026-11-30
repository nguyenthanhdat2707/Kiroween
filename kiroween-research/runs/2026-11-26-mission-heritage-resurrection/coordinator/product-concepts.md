# Stage 3 — Khái niệm sản phẩm (Coordinator)

Tổng hợp từ ba báo cáo Stage 1 và ba bản phản biện Stage 2. Không lặp lại bằng chứng: mỗi ý dẫn về claim ID gốc. Nhãn **ĐÃ XÁC MINH / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ** theo `AGENTS.md`. Mọi nội dung "thiết kế" dưới đây là **GIẢ THUYẾT** sản phẩm, chưa được kiểm chứng với người dùng.

Nguồn chính:

- Stage 1: [`A`](../agent-a/heritage-and-experience.md) · [`B`](../agent-b/business-and-sustainability.md) · [`C`](../agent-c/technical-architecture.md)
- Stage 2: [`a-review`](../cross-review/a-review.md) · [`b-review`](../cross-review/b-review.md) · [`c-review`](../cross-review/c-review.md) (C′ là reviewer kế nhiệm, xem execution log §5)
- Kiến trúc: [`architecture-tradeoffs.md`](architecture-tradeoffs.md)
- Chấm điểm: [`analysis/concept_scores.py`](analysis/concept_scores.py), kết quả [`analysis/concept-scores.json`](analysis/concept-scores.json)

## 0. Những điều cả ba miền đã thống nhất (ràng buộc cho mọi khái niệm)

1. **Không cạnh tranh ở tầng lưu trữ.** Internet Archive, Wayback, Flashpoint, Ruffle và EaaSI đã phục vụ nhu cầu chung, miễn phí, ở quy mô lớn (B-C26, B-C37). Giá trị mới, nếu có, nằm ở **lớp giám tuyển, ngữ cảnh và so sánh** xây trên hạ tầng sẵn có (B-C37, GIẢ THUYẾT).
2. **Không tái phát minh định dạng.** Dùng WACZ/ReplayWeb.page cho web, Ruffle cho SWF, BagIt cho gói bàn giao (C-C27, C-C28, C §9).
3. **Chi phí dài hạn là nhân công, không phải byte.** Theo mô hình của C: hạ tầng 8–12 USD/tháng, còn nhân công 225–275 USD/tháng cho 100 artifact (C-C31, C-C32, SUY LUẬN, số liệu giả định). Mốc so sánh thực là hosting tĩnh dùng chung của KDL (khoảng £600/năm cho hai máy) và SLA khoảng £2.000/năm/dự án (B-C48, A-C8), **không phải** cột 7.953 USD/tháng của C. C′ đã hạ cột đó xuống thành giới hạn trên (c-review K5).
4. **Ba tầng nội dung theo quyền** (b-review xung đột 4, c-review K7):
   - (a) giấy phép mở hoặc chủ sở hữu tự nộp: được host và chạy;
   - (b) bản chụp của bên thứ ba: chỉ **liên kết** sang kho có đặc quyền bảo tồn;
   - (c) dữ liệu cá nhân hoặc giao thức văn hóa: mặc định hạn chế, quyền thực thi tại custodian.

   Demo hackathon chỉ dùng tầng (a).
5. **Hai lớp xác thực, không trộn.** Code tất định sinh các trường tính được (hash, ngày capture, số resource thiếu, phiên bản engine). AI chỉ ghi vào lớp chú giải riêng, có trích nguồn và người duyệt. AI không được đặt cờ "đã bảo tồn chức năng" và không mô phỏng backend bị mất (A-C14, C-C40, c-review K2, K8).
6. **"Hiện tại" cũng là capture có ngày**, không phải iframe trang live, vì X-Frame-Options/CSP chặn nhúng và trang live thay đổi (C-S2-C6, ĐÃ XÁC MINH phạm vi MDN).
7. **Phát lại trực tiếp từ IA không khả thi** khi không có bản sao hoặc proxy riêng: file WACZ trên archive.org trả 206 nhưng không có header CORS (C-S2-C3, ĐÃ XÁC MINH: một item, một thời điểm).
8. **Ngoài phạm vi hackathon:** C-X3 (runtime Linux theo session), A-E3 (hộp thời gian cộng đồng, A tự rút), crawler dịch vụ, upload tự do của người lạ.

## 1. K1 — Phòng đọc runtime đã khai tử: "chạy lại, rồi xem nó trở thành gì"

| Trường | Nội dung |
|---|---|
| Người dùng mục tiêu chính | Giảng viên và sinh viên khoa học, giáo dục, lịch sử công nghệ (persona P2), cần chạy lại một mô phỏng tương tác đã chết và so với bản hiện tại. Phụ: thủ thư bộ sưu tập đặc biệt (P4) |
| Quy trình người đóng góp | Chủ sở hữu (hoặc người giữ bản có giấy phép mở) nộp SWF/JAR, tài liệu và giấy phép → kiểm closure và quyền → tạo gói BagIt (bản gốc + access derivative + manifest + kết quả kiểm từng chức năng) → bản bảo tồn gửi kho có nghĩa vụ, nền tảng giữ tham chiếu + hash → phát hành trang hiện vật (C-X2, B-M5 + B-M3) |
| Quy trình người khám phá | Tìm theo môn học hoặc runtime → trang hiện vật có URL bền vững → **Thẻ Nguồn gốc & Độ trung thực** → bấm chạy trong trình duyệt (Ruffle) → xem bản kế nhiệm HTML5 cạnh đó kèm "khác biệt đã biết" → trích dẫn (A-E2, đã chỉnh theo C: chỉ một họ runtime OSS) |
| Cơ chế bảo tồn lõi | Bitstream gốc bất biến + access derivative chạy phía client bằng engine đã pin (Ruffle MIT/Apache). Java applet chỉ qua CDN cộng đồng CheerpJ, gắn nhãn "không độc lập" (C-C14; licence self-host **CHƯA RÕ**) |
| Trải nghiệm quá khứ – hiện tại | Cặp **cùng chủ sở hữu, cùng giấy phép mở**: simulation PhET legacy (SWF/JAR, CC BY 3.0 US) và bản HTML5 kế nhiệm (CC BY 4.0) (B-C47, ĐÃ XÁC MINH phạm vi "PhET tuyên bố"). So sánh mô hình tương tác, không chỉ giao diện |
| Phương án hiện có | Ruffle, IA Emularity, Flashpoint (hơn 190k–200k mục, B-C20, A R23), EaaSI, chính trang PhET |
| Khác biệt (giả thuyết) | (1) Thẻ độ trung thực có dữ liệu tính được và "tổn thất đã biết"; (2) ghép cặp quá khứ – hiện tại có giám tuyển; (3) gói tự phục hồi được kiểm bằng bài thử C-C33. **Rủi ro:** phần chưa chạy được sau Ruffle và sau các bản port của PhET **chưa đo** (C-C42, A-Q7: không có tỷ lệ tương thích nào được công bố) |
| Đóng góp AI có ý nghĩa | Soạn nháp Thẻ độ trung thực từ manual/source cũ (ví dụ "tính năng X dùng API Y mà Ruffle chưa hỗ trợ"), có trích dòng và người duyệt; đo so với baseline quy tắc (C-C40). **Không chịu tải**; giám khảo có thể đánh giá là thứ yếu (b-review xung đột 6) |
| Mô hình bền vững | Phi lợi nhuận, chi phí thấp: hosting tĩnh + access copy (khoảng 15–30 USD/tháng cho 1.000 × 1 GB, C-S2-C9, ước tính). Biên tập chỉ cho bộ nhỏ có bên bảo trợ (thư viện, lab) theo mô hình SLA của KDL (B-C48). **Chưa có ai cam kết trả** (V5) |
| Khả năng áp dụng quốc tế | Flash EOL là sự kiện toàn cầu. PhET có quy mô quốc tế, nhưng bằng chứng về người dùng PhET theo vùng **không được thu thập trong run này** (CHƯA RÕ) |
| Phù hợp chủ đề Resurrection | Mạnh: Adobe Flash Player EOL 31/12/2020 và Java browser applet đứng **ở trung tâm cả sản phẩm và demo** (anchor 5) |
| Kiến trúc | C-X2 profile đơn (SWF + Ruffle), catalogue tĩnh, origin replay tách biệt. Xem `architecture-tradeoffs.md` §2 |
| Phạm vi MVP | 3–5 simulation PhET legacy có bản HTML5 tương ứng; trang hiện vật, thẻ độ trung thực, chạy Ruffle, cặp so sánh, gói BagIt tải về + hướng dẫn phục hồi. Ngày 1–2: phép thử residue; nếu không có artifact nào chạy được vào cuối ngày 2 thì hạ phạm vi (kill rule của C, C-X2) |
| Loại trừ rõ ràng | Java tự host, phần mềm OS cũ, upload công khai, tài khoản người dùng, crawl, AI tự sinh nội dung lịch sử, nội dung thương mại không có quyền |
| Giả định then chốt và phép thử | (1) **Residue:** bao nhiêu SWF/JAR PhET chưa có HTML5 hoặc chạy sai trên Ruffle (B-V2 / C-C44 #2). **Cần chạy SWF lịch sử, tức cần anh/chị duyệt**. (2) Nhu cầu explorer (V1, landing page). (3) Có thư viện hay lab nhận bảo trợ (V5). (4) Có thể mở rộng ra ngoài PhET (V6 cho bộ thứ hai) |

## 2. K2 — Dòng thời gian "Ngày ấy – Bây giờ" cho một dòng sản phẩm có quyền

| Trường | Nội dung |
|---|---|
| Người dùng mục tiêu chính | Giảng viên và sinh viên thiết kế/UX, lịch sử web (P2), nhà sử học web (P1) |
| Quy trình người đóng góp | Chủ sở hữu cung cấp ≥ 2 capture có ngày (WACZ) của cùng một sản phẩm, hoặc cho phép nhóm capture. Nội dung bên thứ ba chỉ được **liên kết** sang Wayback hoặc Arquivo.pt (tầng b) |
| Quy trình người khám phá | Chọn một "dòng" (lineage) → kéo thanh thời gian → hai khung, cả hai đều là capture có ngày, đồng bộ theo mốc chứ không theo từng click → lớp chú giải tách riêng, có nhãn nguồn (A-E1, đã chỉnh theo B xung đột 1 và C K1) |
| Cơ chế bảo tồn lõi | WACZ + ReplayWeb.page phía client, origin riêng, catalogue tĩnh có version (C-X1) |
| Trải nghiệm quá khứ – hiện tại | Là trục chính của sản phẩm |
| Phương án hiện có | Wayback "Changes", Web Design Museum (ảnh tĩnh), oldweb.today |
| Khác biệt (giả thuyết) | So sánh **tương tác** có giám tuyển thay cho diff HTML thô hay ảnh tĩnh. Phản chứng: người dùng kho web chủ yếu tra cứu có mục tiêu, không "đi dạo bảo tàng" (A-C15, SUY LUẬN, một phần từ snippet) |
| Đóng góp AI | Gợi ý liên kết phiên bản và nháp chú giải, có người duyệt. Không chịu tải |
| Mô hình bền vững | Như K1. Thêm chi phí capture "hiện tại" định kỳ (b-review xung đột 1) |
| Quốc tế | Phụ thuộc corpus. Không có bằng chứng vùng cụ thể |
| Chủ đề Resurrection | **Có điều kiện (3, độ tin cậy thấp):** chỉ đạt khi dòng thời gian chứa phần đã khai tử (Flash/applet) ở trung tâm. Nếu là site HTML thường thì 1–2 (A-E1, c-review combo 2) |
| Kiến trúc | C-X1 (+ C-X2 cho các mốc SWF) |
| Phạm vi MVP | 1 lineage có quyền, ≥ 2 mốc, replay + chú giải. **Điều kiện tiên quyết:** tìm được lineage hợp lệ trong 1–2 ngày (c-review K9). Lineage PhET legacy → HTML5 là ứng viên, nhưng khi đó K2 trùng phần lớn với K1 |
| Loại trừ rõ ràng | Khung trang live, so sánh site thương mại không có quyền, đồng bộ từng click |
| Giả định then chốt và phép thử | (1) Có lineage hợp lệ (V6, 0,5 ngày); (2) nhu cầu "đi dạo so sánh" (V1); (3) công biên tập mỗi cặp có chịu được không (đo giờ trên 1 cặp) |

## 3. K3 — Hậu kỳ không máy chủ cho web app nghiên cứu: "giữ được truy vấn, bỏ được server"

| Trường | Nội dung |
|---|---|
| Người dùng mục tiêu chính | Phòng lab DH/RSE và thư viện đại học giữ các dự án hết grant (P4: KDL có khoảng 100 dự án kế thừa, A-C8). Người khám phá là học giả cần **truy vấn** dữ liệu cũ (P1) |
| Quy trình người đóng góp | PI hoặc lab nộp source + dump DB (chuyển được sang SQLite) + giấy phép → kiểm closure → tạo access derivative chạy trong trình duyệt (Datasette Lite qua Pyodide, hoặc WordPress Playground cho site WordPress) → gói BagIt kèm source gửi SWH (source) và kho tổ chức (dữ liệu) (C-X2 mở rộng, C-S2-C4, C-S2-C5) |
| Quy trình người khám phá | Trang dự án → bản capture giao diện cũ (WACZ) để xem "nó từng trông thế nào" → mở bản truy vấn chạy trong trình duyệt → tải dữ liệu và trích dẫn |
| Cơ chế bảo tồn lõi | Backend chạy phía client bằng WebAssembly (C-S2-C4: WordPress Playground và Datasette Lite tự công bố chạy hoàn toàn phía client, ĐÃ XÁC MINH phạm vi tài liệu dự án) + WACZ cho giao diện gốc |
| Trải nghiệm quá khứ – hiện tại | Giao diện gốc (capture) đặt cạnh truy vấn hiện đại trên cùng dữ liệu. Yếu hơn K1 về mặt câu chuyện |
| Phương án hiện có | Nguyên tắc Endings (tĩnh hóa), KDL archiving/SLA, Zenodo cho file dữ liệu, Browsertrix cho capture |
| Khác biệt (giả thuyết) | Giữ **chức năng truy vấn** mà không còn server sống phải vá (C-C36, C-C38). Lập luận kinh tế là "bỏ được SLA bảo trì bảo mật", không phải "tiết kiệm compute" (b-review xung đột 8) |
| Đóng góp AI | Đề xuất ánh xạ schema MySQL → SQLite và chuyển truy vấn, có diff và oracle; đo so với công cụ chuyển đổi thường (C-X2 mục AI). **Có thể đo được**, nhưng chưa đo |
| Mô hình bền vững | Tổ chức trả qua SLA nội bộ. Đây là **khoản chi đã có thật** (KDL khoảng £2.000/năm, B-C48, ĐÃ XÁC MINH phạm vi "KDL tuyên bố"), nhưng chưa có bằng chứng họ trả cho một công cụ bên ngoài (H0 vẫn đứng) |
| Quốc tế | KDL (Anh), Endings (Canada), NBDC Life Science Database Archive (Nhật, 89 cơ sở dữ liệu, A Phase 3) |
| Chủ đề Resurrection | 3: runtime đã ngừng hỗ trợ chính thức (PHP 5, Python 2) neo một quy trình hồi sinh. Khả năng chạy PHP 5 trên Wasm hiện có: **CHƯA RÕ** (C-S2-C5) |
| Kiến trúc | C-X2 + backend Wasm phía client; xem `architecture-tradeoffs.md` §2 |
| Phạm vi MVP | **Một** app có source + dữ liệu có quyền, chuyển được sang SQLite; bản truy vấn trong trình duyệt + capture giao diện + gói phục hồi |
| Loại trừ rõ ràng | MySQL/Postgres trực tiếp, app nhiều người dùng có trạng thái chung, API ngoài, DB lớn hơn bộ nhớ trình duyệt, converter tổng quát |
| Giả định then chốt và phép thử | (1) **Tìm được một app có quyền** với source + data (0,5 ngày, chưa có ứng viên trong run này); (2) app đó chạy được bằng Pyodide/Playground; (3) PI có đóng góp không (V3); (4) AI có hơn công cụ chuyển đổi thường không |

## 4. Chấm theo rubric chọn ứng viên

**Giới hạn hiệu chuẩn.** Chỉ Coordinator chấm, nên đây **không phải** điểm độc lập và không so được trực tiếp với điểm ba agent ở Phase 2. Mỗi điểm dựa trên claim đã dẫn ở trên. "L" nghĩa là độ tin cậy thấp.

| Tiêu chí (trọng số) | K1 | K2 | K3 | Cơ sở ngắn |
|---|---|---|---|---|
| demand (20) | 2 M | 2 M | 3 M | Không có bằng chứng hành vi cho nền tảng khám phá mới (B-C26). K3 có chi tiêu SLA thật của tổ chức (B-C48) |
| international (15) | 3 L | 3 L | 3 M | K3 có ca ở ba vùng. K1/K2 chưa có dữ liệu vùng |
| innovation (15) | 2 M | 2 M | 3 L | K1/K2 có nhiều phương án sẵn. K3: backend Wasm cho app hết grant chưa thấy ai làm (GIẢ THUYẾT) |
| theme (15, cổng ≥ 3) | **5 M** | 3 L | 3 M | Flash EOL ở trung tâm K1. K2 có điều kiện. K3 neo qua PHP 5/Python 2 |
| ai (10) | 2 M | 2 M | 3 L | AI không chịu tải ở cả ba. K3 có phép đo khả thi |
| feasibility (10) | 4 M | 3 L | 3 L | K1 có corpus có quyền đã xác minh. K2 thiếu lineage. K3 thiếu app |
| demo (10) | 5 M | 4 M | 3 M | Chạy mô phỏng Flash đã chết cạnh bản HTML5 là câu chuyện rõ nhất |
| sustainability (5) | 2 M | 2 M | 3 M | K3 gắn với khoản chi đã tồn tại |
| **Tổng (0–100)** | **62,0** | **52,0** | **60,0** | |

**Độ nhạy** (`analysis/concept-scores.json`):

- Cả ba qua cổng theme. K2 qua sát nút, với độ tin cậy thấp.
- **One-at-a-time** (mỗi trọng số × 0,5 và × 1,5): K1 dẫn ở 15/16 trường hợp. Chỉ khi **theme × 0,5** thì K3 vượt (60,0 so với 58,9).
- **Dirichlet** (α = 40, N = 20.000, có seed): K1 đứng đầu 68%, K3 32%, K2 0%.
- **Nhiễu ±1 trên các điểm độ tin cậy thấp:** K1 71%, K3 29%, K2 khoảng 1%.

**Diễn giải (SUY LUẬN):**

- Khoảng cách K1 và K3 (2 điểm) **nhỏ hơn độ bất định** của một người chấm duy nhất. Bằng chứng **không đủ để tách K1 khỏi K3**.
- K1 thắng nhờ theme, demo và feasibility. K3 thắng ở demand và sustainability.
- K2 kém rõ rệt và phần mạnh nhất của nó (cặp PhET) trùng với K1.

## 5. Khuyến nghị

- **Ưu tiên có điều kiện: K1**, vì đây là khái niệm duy nhất có (1) corpus có quyền **đã xác minh** (B-C47), (2) công nghệ đã khai tử ở trung tâm demo, và (3) kiến trúc không cần server.
- Điều kiện: phép thử residue (B-V2 / C-C44 #2) phải cho thấy còn phần đáng làm sau Ruffle và sau các bản port của PhET.
  - Nếu ≥ 80% đã chạy được hoặc đã có bản HTML5, K1 chuyển trọng tâm từ "cứu chức năng" sang "giải thích quá khứ – hiện tại". Khi đó giá trị khác biệt giảm.
- **Giữ K3 làm phương án thay thế mạnh.** K3 có bằng chứng chi tiêu thật và đúng nhiệm vụ phụ (giúp người giữ dự án). Nhưng nó cần tìm được một app có quyền trước khi có gì để demo.
- **K2 không nên là hướng riêng.** Phần có giá trị của nó (cặp quá khứ – hiện tại) đã nằm trong K1.
- **Điều mọi khái niệm đều thiếu:**
  - bằng chứng hành vi rằng explorer sẽ dùng một nền tảng mới (V1);
  - bằng chứng có ai trả tiền cho công cụ (H0 từ Task B).

  Hai điều này không thể kiểm xong trước hạn nộp mà không có phép thử bên ngoài.

## 6. Liên hệ với ứng viên Phase 2 (mô tả, không xếp hạng)

- Nhiệm vụ này không yêu cầu so với B-P1 và A-P4.
- **A-P4** (bảo tồn nội dung web): cùng vùng với K2 và tầng WACZ của K1/K3.
- **B-P1** (thiết bị phụ thuộc cloud): khác cơ chế.
- Muốn so sánh chính thức thì cần anh/chị yêu cầu.
