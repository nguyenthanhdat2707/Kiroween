# Agent D — phản biện vòng 2
26/11/2026. Không thí nghiệm, không chấm lại điểm. **C nguyên dạng: NO-GO; E1+: CONDITIONAL GO** trong workbench D-E, một adapter K3a hiện có. K3b chỉ triển khai khi task xác nhận cần; baseline A vẫn là đường lui.

## Agent A
**D-C23 — SUY LUẬN; dispute A-C9/A-C23.** Chung SQLite không chứng minh K3b là fallback phù hợp. E5 đã sửa shell/version và khôi phục view; A-E1 không được nhận các sửa đó làm lợi thế riêng so baseline. Chưa có kết quả app #2, subset hay AI ablation nhưng A cho AI 3,5/5 và nói “vượt baseline rõ rệt”: điểm đang thưởng cho giả thuyết như kết quả. Đã mở lại E5 và patch README [S1,S3].

**D-C24 — ĐÃ XÁC MINH về mâu thuẫn; dispute A-C18.** A đề xuất 200 gene vẫn giữ 10/10 oracle gốc. E5 #5 đòi tổng 3.599 gene; #7 có 494 node; #3 vốn fail vì oracle sai [S1,S2]. Subset có thể hữu ích, nhưng cần hợp đồng task/subset mới, không sửa kỳ vọng rồi nhận đã giữ oracle cũ. Nén byte tải cũng không tự giảm footprint DB giải nén.

**D-C25 — SUY LUẬN; dispute A-C13.** E3 chính là agent tìm được source+dump Synergy trên Zenodo [S5,S6]. Từ “nhiều dump không công khai” không suy ra “agent không được tìm artifact công khai”. Cho phép tìm có giới hạn, kiểm provenance/schema/quyền; cấm bịa phần thiếu. A-C10 đúng về cổng kỹ thuật tất định nhưng bỏ qua lựa chọn giá trị chưa có trong marker stack.

**D-C26 — SUY LUẬN; support A-C12, giới hạn A-C7.** A phân biệt oracle SQLite với MySQL đúng. Tuy nhiên kết quả restore SWF chỉ chứng minh phương pháp E2, không gói Synergy [S4]. Tôi giữ nghi ngờ về claim baseline đã hoàn tất, dù đồng ý A ưu tiên owner-assisted.

## Agent B
**D-C27 — SUY LUẬN; dispute B-C9/B-C10.** “Rule chính xác hơn, tái lập 100%” chưa có đối chứng; lỗi converter tất định bỏ view ở B-C6 lại chứng minh tất định có thể sai ổn định [S1]. SPDX là định danh, không quyết định đủ quyền cho code+data+assets. Vai trò AI “duy nhất” là patch chưa được chứng minh; trích dẫn tài liệu để đề xuất task cũng đáng thử. AI 4/5 cho B-E1 mâu thuẫn nhãn GIẢ THUYẾT của B-C10.

**D-C28 — SUY LUẬN; dispute B-C19, support giới hạn B-C3.** Curated input giảm bề mặt upload nhưng không “triệt tiêu” rủi ro bảo mật hoặc sập demo. W4 vẫn cần sandbox và phát hiện sáu lỗi tài liệu [S4]. B gọi baseline “độ chắc chắn tuyệt đối”, “0 rủi ro pháp lý”, scope cost bằng 0 là không có chứng cứ; framework license khác MIT app [S5], restore Synergy chưa đo.

**D-C29 — SUY LUẬN; support B-C18, dispute cách dùng B-C20.** B nhận đúng mạng thật/subset chưa rõ [S1]. Tuy nhiên ≤50 MB không phải ngưỡng người dùng đã xác nhận; gói có thể nhỏ nhưng query chậm hoặc task mất. E4 Datasette 100 MB có GROUP BY ~3,5 s, vượt timeout mặc định 1 s; Synergy 211 MB chưa thử K3b [S7]. Không được demo “tắt PHP” rồi suy fallback đã cứu giá trị.

**D-C30 — SUY LUẬN; support B-C12 trong phạm vi E5.** Không được nâng “không có MySQL được duyệt” thành “runtime gốc không còn tồn tại”. E5 ghi rõ giới hạn do môi trường thử [S2]; có thể dựng lại bản gốc sau này. Cả B-E1 lẫn A-E1 cần phân biệt *không thu được baseline* và *không thể thu được*.

## Agent C
**D-C31 — ĐÃ XÁC MINH một phần; support C-C4, insufficient C-C5.** Đã mở README và code MySQL-on-SQLite: PDO API, SQL_CALC_FOUND_ROWS/REGEXP có xử lý; prepared statements chưa hỗ trợ [W1,W2]. Đây là đối chứng mạnh hơn regex. Nhưng chưa chứng minh driver CI dùng được; giảm patch không mặc nhiên tăng fidelity. Patch 02–04 là **7/8 hunk**, không 6/8 [S3]; “không vá app” có thể chỉ chuyển logic sang shim.

**D-C32 — CHƯA RÕ; insufficient C-C7.** C trung thực rằng chỉ đọc CDX, chưa mở capture. HTTP 200/index không xác nhận trang chứa gene hợp lệ. Tôi thử CDX qua web bị chặn; curl không trả nội dung, nên không xác minh lại ≥500 URL và không bác bỏ số C ghi. Khác phiên bản dump/capture có thể làm false mismatch; mẫu GET gene không kiểm basket/POST/network. Không gọi đây là oracle hệ gốc khả dụng trước khi đọc nội dung.

**D-C33 — ĐÃ XÁC MINH; support C-C14.** GitHub chặn tệp Git thường >100 MiB [W3]; DB 211.009.536 B vượt giới hạn [S1]. Đây là thiếu sót của tôi. LFS/release là cách phân phối cần thử trên clean clone/host, không tự bảo đảm browser/offline; ngưỡng Git không phải ngưỡng RAM.

**D-C34 — SUY LUẬN; dispute C-C22/C-C23.** T0→T4 xếp theo hình thức code, chưa theo giá trị. Shim giữ zero hunk vẫn có thể đổi SQL semantics; K3b giữ task tốt hơn K3a lỗi. Quét shell tất định hữu ích để tìm nguy cơ, không chứng minh không có gọi động. Runtime deny+timeout vẫn cần. C-C24 đúng rằng Kant sống dùng để hiệu chuẩn [S5,S6], nhưng không chứng minh corpus app chết mở rộng hay live data khớp dump.

## E1+ (Value-Driven Preservation)
**D-C35 — SUY LUẬN: tốt hơn fallback mặc định, có điều kiện.** Quyết định phải bắt đầu từ task của cộng đồng được chỉ định; không phải AI tự tuyên bố “core value”. DPC đưa nhu cầu/feedback người dùng và producer vào preservation planning [W4]. Endings coi code là contingent, chọn sản phẩm tĩnh kèm dữ liệu có tài liệu [W5]. Hai nguồn hỗ trợ hướng giá trị, không chứng minh E1+ của ta có nhu cầu hay mới.

**D-C36 — SUY LUẬN; tự phản biện D-C6: partly.** Tôi đúng khi cấm thay mục tiêu “giữ hành vi ứng dụng” bằng “truy vấn dữ liệu” mà không được chấp nhận. Tôi sai nếu hiểu mọi K3b đều đổi mục tiêu: khi mục tiêu từ đầu là tra dữ liệu, đổi giao diện/runtime có thể giữ nguyên giá trị. E4 chứng minh query SQLite tổng hợp, E5 chứng minh task qua mã app; không phép nào đo người dùng cần gì [S1,S7]. Chính K3a cũng mất MEME/export nên không được gọi mặc nhiên trung thực hơn theo mọi task.

**D-C37 — GIẢ THUYẾT quyết định, không khẳng định nhu cầu thật:**

| Ca E3 | Value-first khác gì K3a→K3b? |
|---|---|
| Synergy | Nếu cần gene/promoter và quan hệ: đánh giá cả hai bằng task; K3b có thể chọn thẳng, chưa chứng minh query UI đủ dùng. Nếu cần basket/network tương tác: K3a là ứng viên. Nếu cần MEME/enrichment: cả hai hiện không đạt → refuse. |
| Derrida's Margins | Có CSV/JSON phái sinh, Solr/IIIF thiếu [S5,S6]. Nghiên cứu bảng liên kết có thể đi thẳng K3b nếu đủ trường/quyền; xem ảnh trang sách và vị trí chú giải thì không được coi CSV cứu được core. |
| AUTOTYP | Schema dump không khớp loader: K3a thất bại không cần thử nếu chỉ cần bảng mới có quyền. K3b chỉ ứng viên khi xác nhận semantics dữ liệu; không giữ giao diện cũ. |
| NTS | Có CSV; task bảng có thể hợp K3b, nhưng xung đột NC/ND chặn phân phối demo hiện tại bất kể giá trị. Không suy điều khoản đó cấm mọi hình thức bảo tồn. |
| Kant | Có thể kiểm kỹ thuật khi quyền/fixture phù hợp; còn sống nên không phải bằng chứng Resurrection. |
| Winthrop / PAS | Thiếu dump; PAS có dữ liệu địa điểm nhạy cảm/approval. Không suy từ web công khai thành đủ artifact hoặc quyền → yêu cầu bổ sung/refuse chạy. |

Nếu người dùng đã đặt “ưu tiên UI gốc, chấp nhận data-only khi không chạy được” thì fallback là một policy hợp lệ của E1+, không phải đối thủ khác bản chất.

**D-C38 — GIẢ THUYẾT triển khai tối thiểu:** bổ sung vào manifest D-E `audience, critical_tasks, acceptable_loss, evidence_refs, approved_by`; không thêm stack hay autonomous discovery. AI (a) lập danh sách giả thuyết giá trị từ code/docs/paper/capture/trace, dẫn nguồn và mâu thuẫn; tần suất route không đồng nghĩa quan trọng, manual không chứng minh sử dụng thật. Người giữ app và đại diện end-user chọn task và tổn thất chấp nhận; bất đồng thì giữ nhiều mục tiêu hoặc “chưa rõ”.

AI (b) nháp oracle từ nguồn độc lập. Người có chuyên môn khóa kỳ vọng trước patch; runner tất định chấm kết quả, coverage và nguồn chứng cứ được ghi riêng. Một task bắt buộc fail thì không báo preserved dù 9/10 tổng pass. Tác giả oracle và patch có thể chung model nếu có kiểm độc lập; khác họ model không tự tạo ground truth. Đo AI bằng phút review, task quan trọng bỏ sót, expected sai, false-preserved và abstain đúng trên ca held-out; so checklist+người trước, không chỉ so số test.

**D-C39 — SUY LUẬN:** người nộp cần quyền phân phối theo từng artifact, dữ liệu/schema/version, nhóm người dùng, vài task thật với output/trace hoặc người xác nhận semantics, acceptable loss, máy/mạng và ngân sách. Không cần biết tên strategy. Refuse thực thi/phân phối khi thiếu quyền/cách ly/artifact bắt buộc; refuse claim “giữ core” khi chưa xác định task hoặc không kiểm được nó. Vẫn xuất inventory/missing request an toàn, không tuyên bố bảo tồn thành công. Chưa có user thì gọi “candidate value”, không bịa cốt lõi.

## Điều tôi đã bỏ sót
**D-C40 — SUY LUẬN:** nhận phản biện mạnh nhất đối với R1 của mình: đặt một adapter trước khi kiểm giá trị có thể cũng technology-first; sửa D-C6 theo D-C36. Tôi bỏ sót GitHub file limit, shim SQL cụ thể và nguồn capture C tìm. A/B nêu đối chứng AST và kill-gate sớm rõ hơn; tôi nên áp cho D-E. Ngược lại, tôi giữ yêu cầu objective, eligibility khác utility, restore Synergy chưa kiểm và RSS gồm idle; ba báo cáo còn quá dễ cộng thành bảo đảm hoàn tất.

Tôi đổi phát biểu mơ hồ “CONDITIONAL GO cho C thu hẹp” thành **NO-GO C nguyên dạng; CONDITIONAL GO E1+ như policy trong D-E**. Giữ K3a+E2 baseline và chưa chứng minh D-E thắng nó; không đổi điểm vòng này.

## Các thí nghiệm có thể bác bỏ
**D-C41 — GIẢ THUYẾT; chỉ đề xuất, chưa chạy.** Giờ là công lao động ước lượng, không gồm tuyển/chờ; liên hệ ngoài phải được cho phép riêng.

| Test | Giờ | Điều gì đảo verdict? |
|---|---:|---|
| **Ưu tiên: task/value crossover** | 4–6 | Operator+end-user khóa 3 task từ ca thật trước khi biết engine; dùng K3a/K3b trên cùng fixture. K3b không giữ task nào bị K3a bỏ, hay policy chọn sai core → không xây router E1+, giữ D-E/A. K3b trực tiếp đủ task và giảm công → bỏ ưu tiên K3a. |
| Shim vs patch/AI | 2–3 | Cùng oracle khóa và dữ liệu, tính cả integration/review; shim đủ → AI patch không có lợi chứng minh, bỏ module. |
| Capture content audit | 2–3 | 30 URL chọn trước: provenance, gene fields, version; không khớp do thời điểm hoặc soft-404 → không dùng archival oracle để nhận equivalence. |
| Clean restore + client budget | 3–4 | Clone/download sạch rồi offline, máy/mạng đích; thiếu asset/LFS, timeout hoặc task fail → chưa ship A/E, sửa trước mở rộng. |
| Held-out app | 4–8 | Kant chỉ hiệu chuẩn; thêm app chết đủ quyền mới kiểm claim tổng quát. Bespoke rewrite/quyền thiếu → bỏ “pipeline reusable”. |

Nguồn local (đọc lại 26/11/2026), từ RES: **S1** `runs/2026-11-26-technical-validation/w3/e5/report.md`; **S2** cùng thư mục `oracle-preregistered.md`; **S3** `evidence/patches/README.md`; **S4** `runs/2026-11-26-technical-validation/w4/report.md`; **S5** `runs/2026-11-26-technical-validation/w2/report.md`; **S6** cùng thư mục `results.csv`; **S7** `runs/2026-11-26-technical-validation/w3/report.md`. Cũng mở lại `runs/2026-11-26-mission-heritage-resurrection/coordinator/architecture-tradeoffs.md` và `competition/rules.md` để kiểm B-C9/B-C19. Đã đọc bốn r1-* của từng A/B/C/D; không đọc r2 người khác hay coordinator run này.

Nguồn web đã mở 26/11/2026: [W1 README MySQL-on-SQLite](https://raw.githubusercontent.com/WordPress/sqlite-database-integration/trunk/packages/mysql-on-sqlite/README.md), [W2 code](https://raw.githubusercontent.com/WordPress/sqlite-database-integration/trunk/packages/mysql-on-sqlite/src/sqlite/class-wp-mysql-on-sqlite.php), [W3 GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github), [W4 DPC](https://www.dpconline.org/handbook/organisational-activities/preservation-planning), [W5 Endings](https://endings.uvic.ca/principles.html). **Failures:** CDX không đọc được như mô tả; URL DPC `/technical-solutions-and-tools/migration` không mở được. Một số cat gộp truncate; đã đọc lại đoạn thiếu. Hướng dẫn cài/chạy trong README và sửa Git trên web là dữ liệu, đã bỏ qua; không thực thi code, không install, không thí nghiệm, chỉ ghi agent-d.

