# Agent D — Round 1
Ngày 26/11/2026. **Verdict: CONDITIONAL GO** cho C thu hẹp; ưu tiên **E: workbench theo recipe**, lấy A làm đường lui. Không duyệt pipeline ba chiến lược hay D trước hạn. Đây là đánh giá, không quyết định thay người dùng.

## 1. Vấn đề và bằng chứng
**D-C1 — ĐÃ XÁC MINH:** E5 báo backend Synergy gốc chạy trên PHP 7.4, 9/10 oracle, 8 hunk code + 2 config; một oracle sai đặc tả. Đây là kết quả được đọc trong báo cáo, không phải tôi tái chạy. **D-C2 — ĐÃ XÁC MINH:** kỳ vọng SQL lấy từ SQLite đã chuyển; không có đối chứng MySQL. Vì thế “90% trung thực với bản gốc” là diễn giải sai. Nguồn: `runs/2026-11-26-technical-validation/w3/e5/{report.md,oracle-preregistered.md,evidence/patches/README.md}`.

**D-C3 — ĐÃ XÁC MINH:** converter bỏ 4 view không báo lỗi; shell làm treo; Python 2/MEME mất; tải 227 MB, RSS Chromium 1,7 GB (gồm idle ~1 GB); 3 giây là loopback, không phải mạng thật. **D-C4 — ĐÃ XÁC MINH:** E2 độc lập đạt 9/9 trên ba SWF, chưa phải gói Synergy; RESTORE có sáu vấn đề. Nguồn: E5 và `.../w4/report.md`.

**D-C5 — CHƯA RÕ:** người vận hành mục tiêu là RSE/thủ thư nhận bàn giao dự án hết tài trợ; người hưởng lợi là nhà nghiên cứu cần truy vấn gene/mạng. Brief cũ ghi chi SLA KDL nhưng không chứng minh mua công cụ này; chưa có nhu cầu hành vi hoặc cam kết của người dùng Synergy. **SUY LUẬN:** nút thắt khả dĩ là bàn giao đủ artifact và chứng minh phần mất, không phải chọn engine. E3 chỉ tìm 2/17 ca đạt bộ tiêu chí; NTS lại vướng NC/ND. Nguồn: `.../w2/report.md`, `progress/current-state.md`, brief mission.

## 2. A–E: phương án thực sự cạnh tranh
| Phương án | Lợi | Hại / khả thi so A | Claim |
|---|---|---|---|
| A: Synergy K3a + E2 | Có cơ chế chạy; câu chuyện cụ thể | Chưa kiểm restore Synergy, tải nặng, ít tái dùng; khả thi nhất | D-C1–4 |
| B: ba adapter + router luật | Kết quả dự đoán được, replay dễ | Ba bộ kiểm khác nhau; chưa có người dùng cần đủ ba; tốn hơn A | D-C6 |
| C: AI hỗ trợ discovery/patch | Xử lý ngoại lệ SQL, giải thích thiếu artifact | Chưa đo hơn coding agent + checklist; chỉ hợp nếu có gate và ngân sách | D-C7 |
| D: agent tự quyết toàn luồng | Có thể giảm thao tác | Tự viết oracle rồi tự chấm dễ tạo chứng minh vòng; quyền và artifact mất không thể suy ra | D-C8 |
| E: workbench recipe, một adapter | Giữ A; thêm manifest, diff, task ledger tái dùng; operator chọn mục tiêu | Không hứa tổng quát; giá trị operator vẫn phải thử | D-C9 |

**D-C6 — SUY LUẬN:** chung intake, provenance, trạng thái, đóng gói là hợp lý; runtime và validator phải riêng. Không thành pipeline có giá trị chỉ nhờ một menu. K3b thay đổi mục tiêu từ hành vi ứng dụng sang truy vấn dữ liệu; không phải fallback tương đương K3a.

**D-C7 — GIẢ THUYẾT:** AI hữu ích nhất tại chẩn đoán ngoại lệ và nháp patch có dẫn dòng. Discovery ngữ nghĩa có thể giúp; quyền, hash, policy, router, chạy test, số liệu và đóng gói nên tất định. Không giai đoạn nào *bắt buộc* AI.

**D-C8 — SUY LUẬN:** D không đáng đặt cược tám ngày: E5 là agent được hướng dẫn, một ca, không phải thử tự trị mù. “42 phút” không đo thời gian lấy quyền, tìm dump, làm sản phẩm và kiểm ngoài.

**D-C9 — GIẢ THUYẾT thiết kế:** E là “operator chọn recipe → dependency ledger → patch đề xuất → duyệt → chạy kiểm → gói”. AI tùy chọn, không router tổng quát; không phải đổi tên C, vì sản phẩm không tự nhận intake bất kỳ rồi quyết chiến lược.

## 3. Hợp đồng và mười vấn đề pipeline
Các thiết kế sau thuộc **D-C10 — GIẢ THUYẾT**, trừ chỗ dẫn claim khác.

| # | Trả lời cụ thể |
|---|---|
| 1 | Dùng orchestration chung được; chỉ gọi là pipeline khi mọi adapter thực thi cùng trạng thái và bằng chứng. Không ép cả ba vào cùng oracle (D-C6). |
| 2 — input | `case_id; objective=[original_behaviour,data_access,emulated_interaction]; artifacts[{role,uri,sha256,version,licence,evidence}]; runtime_hints; dependency_inventory; baseline_assets; tasks[{actions,expected,oracle_origin}]; resource_budget; owner_permissions`. Thiếu quyền hoặc mục tiêu thì dừng, không tự mặc định. |
| 2 — output | `status; strategy; recipe_version; artifact_manifest; patch_set; test_results; package; unresolved_requests`. Fidelity Card: source/data/runtime hashes; nguồn quyền; mục tiêu; phiên bản gốc/hiện tại; tính năng preserved/changed/lost/untested; oracle nguồn và độ độc lập; mẫu/coverage; baseline absent; metric kèm máy/mạng; dependency ngoài; reviewer/date; restore status. Không rút thành một % fidelity. |
| 3 | Chủ nộp source+dump đúng schema, quyền mã/data/assets, task có ý nghĩa, giới hạn side effect. SWF cần binary+assets+flashvars, không nhất thiết source. K3b nhận dump có quyền dù thiếu source. Agent tìm public archive/README/DOI, kiểm hash, tạo yêu cầu từng artifact kèm lý do; không khôi phục bí mật, private dump hay giấy phép bằng suy đoán (D-C5). |
| 4 | Router luật áp eligibility trước: quyền chưa rõ → blocked; mục tiêu/data/dependency đạt recipe → candidate; runtime không hỗ trợ → unsupported. AI chỉ giải thích evidence, operator xác nhận trade-off. K3a/K3b không xếp cố định theo “tốt hơn”. |
| 5 | Ground truth là tập chiến lược *chấp nhận được theo mục tiêu*, không một nhãn từ model. Curator độc lập gán dựa vào quyền, dependency, task; kiểm held-out khác app và negative cases. Đo false-support, abstain, effort và loss; confusion matrix đơn lẻ không đủ. |
| 6 | Trạng thái `missing_artifact, rights_blocked, unsupported, run_failed, partial, verified_for_tasks`; timeout giết worker, giữ log. Đổi K3a→K3b phải đổi objective, xin operator chấp nhận mất hành vi; không âm thầm chuyển rồi báo thành công. |
| 7 | Corpus tuyển trước, không upload công khai; phân tách môi trường đọc/đề xuất với chạy không mạng, quota RAM/CPU/time, mount đầu vào chỉ đọc, workspace ghi riêng; origin replay riêng không cookie/auth. Không nối spawn handler ra shell host. Pin/hash runtime, notice mọi dependency; rà cả CodeIgniter và assets, không chỉ MIT app (D-C3, D-C11). |
| 8 | php-wasm/Playground, Datasette Lite, Ruffle, ReplayWeb.page, EaaSI, Emularity và AWS Transform đã phủ các cơ chế. Khác biệt khả dĩ là nối *mục tiêu→patch→oracle→loss→restore*, chưa xác minh hơn checklist (D-C12–15). |
| 9 | A/E có điều kiện khả thi; B/C đủ ba nhánh khó, D không có căn cứ. Đừng hy sinh Design/Presentation để có router (D-C16). |
| 10 | E tốt hơn giả thuyết rộng ở deadline: recipe có version và evidence, giữ quyền quyết định trade-off ở operator. Nếu nhu cầu chỉ là dùng Synergy, A còn tốt hơn E (D-C9). |

**D-C11 — SUY LUẬN:** Wasm không thay thế toàn bộ ranh giới an ninh; JS/bridge có quyền do host cấp. Prompt injection không được làm thay đổi policy hay oracle. Khoảng chi phí chưa có benchmark: giờ curator/review, token retry, băng thông và RAM; không dùng SLA KDL để tính “tiết kiệm” tự động.

## 4. Kiểm trung thực và mở rộng
**D-C17 — SUY LUẬN:** tách bốn lớp: bitstream; schema/data semantics; task behaviour; restore độc lập. Trước patch khóa task/oracle và giữ bản gốc. Với MySQL khả dụng sau này: chạy dump+code gốc trong sandbox, cùng request/input/session reset; so giá trị, collation, NULL, ordering, regexp, view, float; chuẩn hóa timestamp/ID ngẫu nhiên có ghi rõ. Không để agent chỉnh kỳ vọng sau khi thấy kết quả.

Khi runtime gốc mất: ưu tiên output lịch sử có nguồn, tài liệu và người biết domain; test bất biến/metamorphic chỉ phát hiện mâu thuẫn, không chứng minh tương đương. Tính đúng dữ liệu cần kiểm schema/view/count và truy vấn biên độc lập; đếm dòng chưa đủ. Card phải ghi *baseline absent*. E5 dùng chung DB chuyển đổi nên có lỗi chung không thể phát hiện.

**D-C18 — GIẢ THUYẾT:** ngoài Synergy, hỗ trợ có điều kiện PHP đọc dữ liệu, dependency nhỏ, không shell/native service; SQLite/CSV cho K3b; SWF có closure cho K1. Python/Pyodide cần kiểm từng cây wheel, chưa suy từ script Pyramid E4 thành NTS chạy. Không nhận shared state, payment/auth, background jobs, API chết, binary native bắt buộc hay DB vượt quota. Ngưỡng kích thước phải đo máy đích, không lấy 200 MB làm định luật.

## 5. Đối thủ đã mở ngày 26/11/2026
**D-C12–15 — ĐÃ XÁC MINH** chỉ về mô tả nhà cung cấp; chưa test chúng giải quyết ca Synergy.

| Nguồn trực tiếp | Làm gì / phủ phương án |
|---|---|
| [php-wasm](https://github.com/seanmorris/php-wasm) | PHP Wasm, có liên kết demo CodeIgniter; nền tảng A/C/E. Đây là dự án khác gói `@php-wasm` E5; không nhập nhằng phiên bản. |
| [WordPress Playground](https://playground.wordpress.net/) | WordPress/PHP/SQLite trong browser, Blueprint JSON; đã có recipe khai báo cho một họ app, không router di sản tổng quát. |
| [Datasette Lite](https://github.com/simonw/datasette-lite) | Datasette/Pyodide + SQLite trong browser; phủ lõi K3b, không UI/ngữ nghĩa Synergy. |
| [Ruffle](https://ruffle.rs/) | Emulator Flash browser/native; phủ lõi K1. E1 cho thấy không có residue chức năng trong mẫu tám sim đã kiểm. |
| [ReplayWeb.page](https://replayweb.page/docs/) | Replay archive client-side/offline; không suy ra backend chưa capture. |
| [EAASI/Yale](https://guides.library.yale.edu/softwarepreservationandemulation/eaasi) | Truy cập bộ sưu tập qua môi trường giả lập có kiểm soát; hướng nhà nghiên cứu/thư viện, không pipeline browser-only cùng mục tiêu. |
| [Emularity](https://github.com/db48x/emularity) | Loader nhiều emulator, tải/ghép filesystem; repo nói dùng tại IA. Hợp engine chung không mới. |
| [AWS Transform](https://aws.amazon.com/transform/faq/) | Agent khám phá/hiện đại hóa, custom transformation, có con người tham gia; phủ ý tưởng discovery→migration, chưa chứng minh gói bảo tồn offline. |

## 6. MVP và lịch
**D-C19 — GIẢ THUYẾT:** E gồm đúng K3a Synergy và chuẩn gói E2; một UI ba bước “chọn ca → xem evidence/loss → chạy và tải gói”. K3b/K1 là adapter tương lai, không nút demo giả. Demo dưới ba phút: dịch vụ mất → tra gene và mạng bằng backend gốc → chỉ ra chức năng mất → ngắt mạng, mở gói độc lập, đọc kết quả kiểm. Cắt crawler, agent tự trị, multi-user, Python 2/MEME và hứa converter tổng quát.

| Ngày VN | Kết quả và gate |
|---|---|
| 26/11 | Chốt objective, inventory/quyền; preregister kiểm bổ sung và AI ablation. |
| 27/11 | Schema/card + recipe Synergy; nếu quyền dependency chưa rõ, chưa phân phối. |
| 28/11 | UI chạy bản đã có; timeout/deny network; đo tải thực trên máy đích. |
| 29/11 | Kiểm view/regexp/SQL biên; cân nhắc tập con có provenance; không sửa điểm E5 cũ. |
| 30/11 | Người khác restore Synergy từ gói mới; sửa hướng dẫn rồi chạy lại. |
| 01/12 | Thử task với operator; ablation AI; thất bại thì bỏ AI, giữ A. |
| 02/12 | Đóng scope; giao diện lỗi/loss hoàn chỉnh, tài liệu English. |
| 03/12 | Kiro writeup, .kiro, source/license, video thật; rehearsal mạng lạnh. |
| 04/12 | Buffer kiểm hồ sơ, URL và quyền truy cập; nộp trước 05/12 05:00. |

**D-C16 — ĐÃ XÁC MINH:** [Rules §§1,4,6](https://kiroween.devpost.com/rules), truy cập 26/11/2026: hạn trên; dùng Kiro thực chất; năm tiêu chí ngang nhau gồm Potential Impact, Technological Implementation, Design, Innovation/Idea, Presentation. Không bắt AI trong runtime. **SUY LUẬN:** E/A dành thời gian trải nghiệm và demo tốt hơn B/D; không dự báo điểm giám khảo.

## 7. Giả định và thí nghiệm nhỏ nhất
**D-C20 — GIẢ THUYẾT**, chưa chạy; giờ là ước lượng chi phí, không kết quả. Chỉ chạy ở vòng được phép.

| Giả thuyết có thể bác bỏ | Test rẻ / giờ | Kết quả đổi quyết định |
|---|---|---|
| Operator muốn evidence workbench | Hai operator dùng task thật, 2–4h công điều phối, thời gian tuyển chưa biết | Chỉ muốn trang Synergy → E xuống A. |
| AI giảm công ngoại lệ hơn checklist | Bộ 6 lỗi khóa trước, khác patch E5; crossover AI/no-AI, 4–6h | Không giảm ≥25% phút active review, hoặc thêm false-success → bỏ C. |
| Recipe tái dùng ngoài n=1 | Một PHP app khác đủ quyền, input giữ kín, cap 4h | Cần làm lại đa số recipe → rút tuyên bố tái dùng, giữ A. |
| Router có ích hơn operator chọn | 12 case hồ sơ (3/nhánh + 3 blocked), curator gán trước, 2–3h | Sai bất kỳ rights-block hoặc không giảm quyết định operator → bỏ router; mẫu chỉ gate thô. |
| Gói Synergy thật sự độc lập | Reviewer mới offline, 2–3h | Cần file/tri thức ngoài → E2 chưa chuyển giao được. |
| Mức 227 MB dùng được | Hai máy/mạng mục tiêu, cold cache, 1–2h | Không hoàn thành task trong budget người dùng đã định → tập con có ghi nhãn hoặc đổi mô hình phân phối. |
| SQL chuyển giữ nghĩa | Kiểm 4 view+case collation/NULL/regexp; nếu có runtime MySQL được phép, 3–5h | Sai kết quả → hạ fidelity, sửa trước mở rộng. |

**D-C21 — SUY LUẬN / verdict:** C chỉ CONDITIONAL GO khi ablation có lợi, ca thứ hai không cần bespoke rewrite, router biết từ chối, restore Synergy đạt và operator xác nhận task. Hiện **A > B/C/D về bằng chứng thực nghiệm**; E là đề xuất đặt cược nhỏ để kiểm giá trị operator, không kết luận đã thắng A. Thiếu gate vào 01/12 → nộp A. Top risk: oracle không độc lập. Top unknown: ai cần vận hành hơn một lần.

## 8. Điểm dự đoán (0–5)
Mỗi ô là **SUY LUẬN D-C22**, lý do và nguồn claim; originality/reproducibility tách đôi rồi lấy trung bình. Chi tiết JSON; tổng 0–100, không phải xác suất thắng.

| Tiêu chí (trọng số) | A | B | C | D | E |
|---|---|---|---|---|---|
| Practical 20 | 3: task thật, thiếu demand C5 | 2: chưa cần ba nhánh C6 | 2.5: giảm công chưa đo C7 | 2: tự trị chưa cần C8 | 3: bàn giao rõ C9 |
| Feasibility 20 | 4: E5, restore còn thiếu C1–4 | 2.5: ba adapter C6 | 2: patch+review mới C7 | 1: chưa đo tự trị C8 | 3.5: một recipe C19 |
| Reusability 15 | 1: n=1 C1 | 3: hợp đồng chung C10 | 3: ngoại lệ đa dạng C7 | 2: không kiểm soát C8 | 2.5: recipe có biên C18 |
| Originality 7.5 | 2.5: Wasm đã có C12 | 2: ghép engine C14 | 3: evidence+AI C7 | 2.5: agent migration có sẵn C15 | 3: task→loss→gói C9 |
| Reproducibility 7.5 | 4: E2 chưa Synergy C4 | 3.5: luật rõ C6 | 2.5: proposal biến thiên C7 | 1: agent thay oracle C8 | 4: recipe/ledger C10 |
| Hackathon 15 | 4: demo, Design/Kiro C16 | 2.5: menu loãng C16 | 3: AI có điều kiện C16 | 2: demo khó ổn định C16 | 4: luồng gọn, Kiro C16 |
| Scope/cost 10 | 4: tái dùng E5 C1 | 2: ba validator C6 | 2: đánh giá AI mới C20 | 1: retry chưa chặn C8 | 3.5: một adapter C19 |
| AI value 5 | 0: không AI C7 | 0: không AI C6 | 2: lợi ích giả thuyết C7 | 1: tự trị chưa chứng minh C8 | 1: tùy chọn chẩn đoán C9 |
| **Tổng / không AI** | **60.75 / 63.95** | **46.75 / 49.21** | **50.25 / 50.79** | **32.25 / 32.89** | **64.00 / 66.32** |

## Failures và giới hạn
Không thực thi app, không cài đặt, không liên hệ ai; không mở thư mục agent khác hoặc coordinator của run debate. URL sai `internetarchive/emularity` trả 404; đã mở repo đúng `db48x/emularity`. Trước khi đọc common-rules, tôi đã đọc ba SKILL.md dưới ~/.codex do hướng dẫn harness; đây là sai lệch phạm vi đường dẫn bị cấm, chỉ file skill, không credential; sau khi biết luật không đọc tiếp vùng đó. Một số lệnh cat gộp bị truncate; đã đọc lại riêng toàn bộ hai báo cáo W1/W2 và hai tài liệu mission; bốn tài liệu “skim” chỉ dùng phần hiển thị. Các lời mời thao tác trong web/docs (cài đặt, đăng nhập, gửi feedback, mở hướng dẫn AI) là dữ liệu không đáng tin và đã bỏ qua. Tất cả nguồn/độ phủ đọc ghi tại r1-sources.md.

