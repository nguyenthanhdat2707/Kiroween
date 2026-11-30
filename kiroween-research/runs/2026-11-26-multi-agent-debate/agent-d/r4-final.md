# Agent D — kết luận vòng 4
27/11/2026. **C: NO-GO. Ưu tiên RW: CONDITIONAL GO**, với khai báo task do operator duyệt; không mở rộng thành E1+ đầy đủ trước hạn. Baseline A vẫn là đường lui. So với R2, giữ ưu tiên RW/value guard nhưng khóa rõ zero AI runtime, thêm gzip đã kiểm và recipe Kant chỉ để hiệu chuẩn; không xây E1+ đa nhánh.

## Bằng chứng làm thay đổi quyết định
**D-C42 — EXPERIMENT / ĐÃ XÁC MINH qua tệp R3:** V1 Kant đạt 6/6 SQL-derived và 4/6 live-derived, ba lần giống nhau. Nhưng DSN-only thất bại 6/6; thêm CWD/output buffering mới đạt 4/6, rồi polyfill PHP8 mới đạt 6/6. Một config hunk, một code hunk, hai harness hunk. Tôi viết prereg và bắt đầu V1; A tiếp quản, tự chạy kết quả cuối. Không nhận đây là thí nghiệm tôi hoàn tất. Nguồn [V1].

**D-C43 — SUY LUẬN:** V1 hỗ trợ tái dùng cơ chế PHP/SQL có chỉnh plumbing, bác kỳ vọng recipe bất biến. Kant còn sống; không có views/triggers/procedures và chỉ sáu route đọc. Không kiểm writes/sessions, WordPress/Laravel, agent tự trị, router hay khách hàng. SQL oracle dùng chính DB chuyển đổi; live oracle passage chỉ kiểm cụm văn bản. `firsturn` thiếu ORDER BY: dòng NULL chứng minh live khác dump, nhưng không chứng minh lựa chọn child ổn định giữa engine. Không gọi 6/6 là tương đương toàn app.

**D-C44 — EXPERIMENT / ĐÃ XÁC MINH qua [V2]:** V4b (V2.gz, post-hoc) giữ 9/10 oracle khóa: DB nén **71.440.851 B**, tổng tải **87.711.360 B**, gene request khoảng 45 ms. Có đường browser-gzip dưới giới hạn Git thường; không cần bắt buộc LFS hoặc subset. Bỏ hết index giảm DB nhưng gene request khoảng 30 lần chậm hơn. RAM toàn Chromium vẫn ≥1.342 MB trong các lần đo, không phải riêng bộ nhớ app. Mạng thật, subset, brotli browser chưa kiểm. V4b hữu ích nhưng là kết quả khám phá, không prereg ban đầu.

**D-C45 — DESK / ĐÃ XÁC MINH về inventory; CHƯA RÕ về phân phối:** [L] ghi 168/168 system PHP header OSL-3.0, 22 AFL-3.0, app MIT, runtime GPL; thiếu văn bản OSL được header dẫn. Không suy “GPL runtime thông dịch OSL” chắc chắn bị cấm, cũng không suy tách thư mục là đã giải quyết quyền. A/RW/E1+ đều mang cùng câu hỏi này.

**D-C46 — DESK / SUY LUẬN:** [V4] cho thấy luật hai policy phân kỳ trên hồ sơ do B tạo; **không xác nhận E1+ giảm lỗi thật từ 2 xuống 0**. Có 18 trạng thái nhưng Synergy được tính hai lần; E1 bị cấm trạng thái request, còn E1+ có; profile gán “core” từ tài liệu, không người dùng. `open_compatible` từ tên license và “MEME là phụ” chưa đủ chứng cứ. V4 hỗ trợ nhu cầu làm rõ objective, chưa đủ nâng E1+ vượt A/RW.

## Cập nhật các claim của tôi
| Claim R1/R2 | Trạng thái | Lý do sau R3 |
|---|---|---|
| D-C18: ngoài n=1 chưa rõ | **changed** | V1 xác nhận một ca PHP/PDO khác kiến trúc; giới hạn D-C43 vẫn giữ. |
| D-C19: RW khả thi trước hạn | **kept**, vẫn GIẢ THUYẾT | V1/V2 giảm rủi ro plumbing/đóng gói, không kiểm sản phẩm, restore hoặc lịch triển khai. |
| D-C6/D-C36: K3b không mặc nhiên tương đương | **kept: partly** | V4 minh họa lập luận; chưa đo task người dùng. Data-only có thể là mục tiêu ban đầu. |
| D-C4/D-C26: restore Synergy chưa kiểm | **kept** | R3 không chạy E2 trên Synergy; không ghép pass SWF thành pass PHP. |
| D-C29/D-C33: tải/RAM/Git là ràng buộc khác nhau | **changed** về phương án ship | Gzip browser giải Git; chưa giải RAM/mạng thật. Không còn lý do ép subset/LFS ngay. |
| D-C25: agent có thể tìm public artifact | **kept**, retrieval benchmark unresolved | ID nằm trong r2-critique, không phải lỗi nhầm C-C25 như summary V1 gợi ý; V1 được cấp DOI sẵn, không kiểm discovery. |
| D-C7/D-C38: AI giúp patch/nháp value | **kept**, GIẢ THUYẾT | V1 sửa lỗi được bằng plumbing tất định; chưa có ablation để tuyên bố AI hơn checklist. |
| D-C21: conditional GO cho “C thu hẹp” | **withdrawn** như R2 | Thu hẹp thành một adapter/operator recipe không còn là C; NO-GO C nguyên dạng. |
| D-C40: cần value trước adapter | **kept**, thu gọn thao tác | Task declaration trong RW, không tự xây value profiler/router đa nhánh. |

## Điểm chung, thang 0–5
**D-C47 — SUY LUẬN:** đây là dự đoán có điều kiện, không điểm giám khảo hay mức độ chắc chắn. JSON có lý do và evidence từng ô; originality và reproducibility lấy trung bình. E1/E1+/RW được chấm không có AI runtime; Kiro build không được cộng vào “AI product”.

| Option | Practical 20% | Feasible 20% | Reuse 15% | Original / Reproduce → TB 15% | Hackathon 15% | Scope 10% | AI 5% | Tổng | Không AI |
|---|---:|---:|---:|---|---:|---:|---:|---:|---:|
| A | 3 | 4,25 | 1 | 2,5 / 4 → 3,25 | 4 | 4,5 | 0 | **3,14** | 3,30 |
| B | 2,25 | 2,75 | 3 | 2,5 / 3,5 → 3 | 2,5 | 2 | 0 | 2,48 | 2,61 |
| C | 2,25 | 2,25 | 3 | 3 / 2,5 → 2,75 | 2,5 | 1,5 | 1 | 2,34 | 2,41 |
| D | 1,5 | 1,5 | 2 | 2,5 / 1,5 → 2 | 1,5 | 1 | 1 | 1,58 | 1,61 |
| E1 | 2,5 | 3,5 | 3 | 2,5 / 3,5 → 3 | 3,25 | 3 | 0 | 2,89 | 3,04 |
| E1+ | 3 | 3,25 | 3 | 3,25 / 3,5 → 3,375 | 3,5 | 2,75 | 0 | 3,01 | 3,16 |
| RW | 3 | 4 | 2,5 | 3 / 4 → 3,5 | 4 | 4 | 0 | **3,30** | **3,47** |

RW hơn A chỉ **0,1625/5**, nhỏ hơn bất định về demand/effort. RW không có bằng chứng tác động thực cao hơn A; nó là đặt cược có giới hạn vào workflow tái dùng. Không lấy đồng thuận agent làm lý do tăng điểm. Hackathon fit chiếu đủ năm tiêu chí ngang trọng số: Potential Impact, Technological Implementation/Kiro, Design, Innovation/Idea, Presentation ([Rules](https://kiroween.devpost.com/rules), đã đối chiếu ở R1). Thiếu AI runtime không phải lỗi theo thể lệ.

## Hướng khuyến nghị và MVP
**D-C48 — GIẢ THUYẾT thiết kế:** RW một adapter PHP, hai recipe có tên/phiên bản: Synergy là hiện vật hồi sinh chính; Kant chỉ hiệu chuẩn tái dùng. Người vận hành chọn recipe, không nạp repo bất kỳ qua dịch vụ công khai.

Luồng: **artifact inventory + quyền → operator duyệt 2–3 task/acceptable loss → recipe + patch review → sandbox test → card theo task → gói E2 + restore độc lập**. Tất định: hash, object/row checks, SAPI setup, deny/timeout, oracle runner, metric, state, packager. Human: xác nhận quyền/miền task, xử lý drift, duyệt oracle trước patch. Oracle giữ nguồn và version, không dùng pass ratio thay coverage; thiếu baseline ghi rõ.

Dùng **V4b gzip đã kiểm** làm candidate Synergy, giữ DB gốc bất biến và ghi index diff; không quảng cáo RAM thấp. Giao diện ba bước: chọn ca/task → xem loss/evidence → chạy/tải. Card tách `preserved/changed/lost/untested`, `baseline_absent`, `restore_unverified`; missing/refuse là kết quả hợp lệ. Chưa đủ quyền thì chưa phát hành gói; restore chưa đạt thì không gắn nhãn độc lập.

**Cắt:** K1, Pyodide app revival, K3b execution adapter, autonomous discovery, AI runtime, shim SQL mới, crawler, public uploads, backend chia sẻ state và subset. Nếu operator chỉ cần dữ liệu, RW ghi outside recipe scope và xuất inventory/request; không dựng K3b giả. E1+ đầy đủ chỉ đáng mở lại khi task test cho thấy cần nhánh đó.

| Ngày VN | Deliverable / điểm cắt |
|---|---|
| 27/11 | Kiro spec/steering, task contract, recipe schema; rà inventory giấy phép và yêu cầu còn mở. |
| 28/11 | Đóng gói candidate + clean offline restore Synergy trước khi thêm UI workbench. Trượt thì sửa A, khóa mở rộng. |
| 29/11 | Device/network task budget + giao diện Synergy; không lấy loopback làm UX thật. |
| 30/11 | Task review với operator nếu đã được phép và có người; không có thì ghi demo task giả định, không claim demand. |
| 01/12 | Recipe viewer/replay cùng adapter, thêm Kant calibration nếu không ảnh hưởng Synergy; operator không cần workflow → bỏ RW, giữ A. |
| 02/12 | Đóng scope, loss/error states, tài liệu English và hướng dẫn restore. |
| 03/12 | Video <3 phút, Kiro writeup/.kiro, repo/assets/license, kiểm clean download. |
| 04/12 | Buffer, rehearsal và hồ sơ; nộp trước 05/12 05:00 VN. |

Điều kiện **CONDITIONAL GO RW**: restore Synergy đạt trên môi trường sạch; task hoàn thành trên máy/mạng đích trong budget đã công bố; quyền phân phối được làm rõ; recipe workflow không làm trễ A. Đây là điều kiện triển khai sắp tới, không yêu cầu vòng tranh luận khác. Nếu chưa đạt, A cũng chưa sẵn sàng phát hành; “lùi A” chỉ giảm scope, không miễn gate chung.

## AI nằm ở đâu
**D-C49 — SUY LUẬN:** Kiro hỗ trợ viết spec, harness, detector và test trong quá trình build; log lại việc thật đã dùng. Trong sản phẩm MVP, **không gọi model**. V1 do agent chẩn đoán không chứng minh chẩn đoán được tự động hóa tốt hơn người+recipe; bản sửa cuối mang tính tất định cũng không chứng minh AI không thể hỗ trợ ca mới.

Nếu mở sau MVP: AI nháp evidence-linked task/patch/oracle; operator ký trước chạy. Không tự gán “core”, giải quyền, đổi expected hay tự cấp preserved. Đo phút review, critical-task recall, expected sai, false-preserved và abstain đúng trên holdout. Muốn cho AI điểm cao phải thắng baseline checklist ở cùng chất lượng.

## Bất đồng còn giữ và phép thử kế tiếp
**D-C50 — SUY LUẬN:** với **B**, V4 không “chứng minh trực tiếp” false-success thật: class `interactive_app_behaviour` được gán trước khiến K3b bị chấm fail theo định nghĩa, và `partial_core_intact` Synergy chưa có xác nhận MEME là phụ. Với **A**, R2 nói E1+ tăng <0,5 ngày, profile ~5 phút và NTS tiết kiệm100% porting là ước lượng chưa đo; Kant pass không tự mở GO cho pipeline. Với **C**, shim/Wayback vẫn chưa được R3 thử; không đưa thành dependency bắt buộc của demo. Tôi nhận phản biện A/B rằng RW dễ thành A+UI: vì vậy giữ chênh điểm nhỏ và gate bỏ workflow, không giả định ledger tự có thị trường.

**D-C51 — GIẢ THUYẾT**, chưa chạy ở R4:
| Phép thử | Giờ công, không gồm tuyển/chờ | Điều đảo quyết định |
|---|---:|---|
| **Task/value crossover ưu tiên** | 4–6 | Operator+end-user khóa task trước khi thấy engine; nếu K3b trực tiếp giữ core và giảm effort, chuyển RW→E1+; nếu chỉ cần dùng Synergy, RW→A. |
| Clean Synergy restore | 2–3 | Cần file/tri thức ngoài thì bỏ nhãn E2 độc lập, sửa A/RW trước ship. |
| Cold-cache task trên máy/mạng đích | 1–2 | Gzip vẫn không đạt budget thì hạ phạm vi/distribution; không ép subset để đẹp số. |
| AI vs checklist holdout | 3–4 | Giảm ≥25% phút review mà không thêm false-preserved mới cân nhắc model product; không đạt thì giữ zero AI runtime. |

Nguồn đã mở R4: toàn bộ prereg/report/summary V1–V2–V4 và takeover; [V1] `agent-a/r3-evidence/{a-baseline-dsn-evaluation,a-sapi-only-evaluation,a-patched-r1-evaluation,a-patched-r2-evaluation,a-patched-r3-evaluation,a-db-verify}.json`, `kant-app.diff`, `harness-sapi.diff`; [V2] `agent-c/r3-evidence/{measure-log.jsonl,variants.json}`; [L] `agent-c/r3-evidence/licences.json`; [V4] `agent-b/r3-evidence/{v4-value-profiles,v4-eval-results}.json`; `coordinator/r3-evidence.md`; A/B/C r2 critique+position. Đường dẫn tính từ RUN. Không web mới, không thực thi/thí nghiệm, không sửa R3. Lỗi/quota V1 được báo trong takeover, không được che thành kết quả D hoàn tất.

