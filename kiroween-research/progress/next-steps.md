# Hướng tiếp tục

Đã xong 8 chu kỳ quét rộng và 18 vòng tập trung (đến chu kỳ 26, gồm phiên BMad mở ý tưởng năng lực cũ cho agent). Chu kỳ 6–8 không tạo phát hiện cơ hội mới đủ tin cậy; dừng sinh giả thuyết hàng loạt theo tiêu chí nhiệm vụ. Chu kỳ 5 có phát hiện lịch sử i-mode nên không tính vào chuỗi ba vòng. **0 PROMISING, 0 STRONG CANDIDATE.** Xem [xếp hạng mới](../finalists/rerank-2026-11-22.md), [phản biện Tape Map](../validation/build-risk-review-2026-11-22.md), [phản biện C20](../validation/c20-build-risk-review.md), [quét góc AI](../discovery/ai-displacement-2026-11-22.md), [phân tích Stack Overflow/Pinterest](../discovery/stack-overflow-pinterest-adaptation-2026-11-22.md), [bảng vấn đề từ khảo sát](../discovery/stack-overflow-survey-pains-2026-11-22.md), [nghiên cứu agent ngữ cảnh](../discovery/stack-overflow-context-agent-2026-11-23.md), [quét ngách từ khảo sát](../discovery/stack-overflow-survey-opportunities-2026-11-23.md), [đào sâu bảo trì đáp án cũ](../discovery/stack-overflow-answer-maintenance-2026-11-23.md), [phân tích CodeProject](../discovery/codeproject-collapse-and-revival-2026-11-24.md) và [phiên BMad năng lực cho agent](../validation/behavioral-capability-for-agents-2026-11-24.md).

Theo tiêu chí mới của người dùng, ưu tiên **cá nhân/gia đình Mỹ–Âu** với vấn đề phổ biến. C20 có trường hợp thật ở nhiều thư viện nước ngoài nhưng chưa có số liệu tần suất người dùng; [kiểm tra mới](../validation/c20-prevalence.md) hạ ưu tiên C20. Người dùng làm rõ rằng trọng tâm họ quan tâm là tái dựng **câu chuyện** từ tư liệu rời rạc; [kiểm tra đối thủ sâu hơn](../validation/story-reconstruction.md) cho thấy Remi, 1Time, TagVerse và Famli phủ cả các biến thể từng xem là khoảng trống. Bước kế tiếp là thử trực tiếp khả năng khác biệt và cơ chế Resurrection; không coi demo đẹp là đủ.

1. Lấy một bộ ảnh/video/giọng nói thật từ ít nhất hai người về cùng sự kiện, có điểm thiếu/mâu thuẫn thật; dùng Remi, 1Time, TagVerse (nếu có quyền truy cập), Famli, cùng Apple Photos/Siempre làm đối chứng. Kiểm tra liệu luồng AI nêu chứng cứ, hỏi đúng người và cập nhật chuyện có thật sự chưa được phục vụ đủ.
2. Chọn công nghệ lỗi thời và cơ chế cụ thể làm nền cho Resurrection; photo album/scrapbook chung có nguy cơ yếu vì vẫn tồn tại.
3. Hỏi 3–5 gia đình về việc gom tư liệu và mời người khác xác nhận; chỉ tiếp tục nếu họ muốn làm và có đầu ra rõ.
4. Tape Map, Recipe Box, Scrapbook và các hướng cũ còn trong backlog theo [xếp hạng](../finalists/rerank-2026-11-22.md); không tự động loại hoặc xây.
5. Theo phản biện mới, ưu tiên kiểm tra Tape Map trên 3 gia đình có băng đã số hoá và so trực tiếp Kincorder/EverPresent. Nếu công cụ hiện có giải được tác vụ, hạ hướng này thay vì ghép thêm tính năng. Hướng home inventory, emergency binder và offline travel đã bị đối thủ phủ phần lõi trong quét nhanh; chưa thêm vào shortlist.
6. C20 chỉ mở lại nếu người dùng muốn chuyển khỏi đối tượng cá nhân/gia đình sang thư viện và có một kho sẵn hợp tác. Cần 20 ảnh thẻ có quyền, 5 truy vấn catalog thất bại và so thời gian/sai sót với workflow đang dùng; xem [Build Risk Review](../validation/c20-build-risk-review.md).
7. Nếu theo góc AI làm giảm giá trị website/thiết bị: đối chứng 20 kết quả của một tác vụ DIY trên Pinterest/Etsy/Cosmos/Threadloop/Ravelry và hỏi 5 người làm thật. Chỉ xem là hướng mới khi khác biệt còn đứng vững sau đối chứng, đặc biệt yếu tố Resurrection của bao pattern/thẻ hướng dẫn; nếu đối thủ đáp ứng đủ, đóng hướng. Thiết bị smart home/camera cần chứng minh tác vụ chưa được Home Assistant/Flic hoặc RAW/C2PA giải trước khi mở lại.
8. Theo đính chính Stack Overflow của người dùng: nếu muốn chuyển đối tượng sang developer, đối chứng 10 lỗi thật do thay đổi phiên bản với AI Assist, Stack Overflow for Agents và GitHub Discussions, đo thời gian tới lời giải đúng và bằng chứng chạy được. Ý tưởng “forum AI có nguồn/agent verification” đã có đối thủ trực tiếp, chỉ mở hướng khi chứng minh được khoảng trống theo điều kiện áp dụng/phiên bản. Nếu giữ đối tượng cá nhân/gia đình, Pinterest DIY được kiểm chứng trước theo mục 7; đối chứng thêm Instructables “I Made It”. Cả hai cần một cơ chế công nghệ lỗi thời thiết yếu để hợp Resurrection.
9. Theo điều chỉnh tiêu chí của người dùng, chấp nhận **cải thiện một ngách** dù đối thủ đã làm một phần. Thử bản nhỏ của (a) “Stack Overflow answer fit by version” với 10–15 lỗi thay phiên bản, hoặc (b) “Pinterest → sewing pattern preflight” với 20–30 mẫu và 5 người dùng. Đo quyết định đúng/thời gian/tự tin sai so với luồng hiện tại. Bản đầu nên chỉ trích và dẫn nguồn có thể kiểm tra; trạng thái thiếu chứng cứ là “chưa rõ”. Không yêu cầu sự mới hoàn toàn nhưng vẫn phải giải thích cơ chế Resurrection nếu nộp hạng mục này.
10. Người dùng đã chuyển trọng tâm sang **Stack Overflow** và yêu cầu dùng brainstorming skill. [Khảo sát 2026](../discovery/stack-overflow-survey-pains-2026-11-22.md) đã lập danh sách vấn đề. Bước hội thoại kế tiếp: người dùng chọn điểm đau họ muốn giải trước giữa A phù hợp phiên bản, B giảm rào cản hỏi công khai, C kiểm chứng câu trả lời AI và đóng góp kết quả trở lại. Sau đó mới đối chiếu cách làm với AI Assist, Question Assistant, Stack Overflow for Agents và viết thiết kế. Không suy từ khảo sát rằng A chắc chắn phổ biến nhất.
11. Theo gợi ý mới của người dùng về thiếu ngữ cảnh, [chu kỳ 19](../discovery/stack-overflow-context-agent-2026-11-23.md) đã đối chiếu với hướng dẫn MRE, Question Assistant, AI Assist, Stack Overflow for Agents, Stack Internal và chính sách AI của Stack Overflow. Trong buổi brainstorming, chọn một điểm vào: **A** giúp người hỏi tạo MRE an toàn, **B** giúp người đọc kiểm tra đáp án với repo riêng, hoặc **C** nối cả hai chiều. Khuyến nghị thử **B** trước, nhưng chờ người dùng chọn. Sau đó xác định đầu vào/phạm vi repo được phép đọc và thử 10–15 ca thực so với coding agent/AI Assist; đo quyết định đúng, thời gian, tự tin sai và lộ dữ kiện riêng. Chưa có bằng chứng sản phẩm vượt đối thủ hay phù hợp Resurrection; không nâng hạng trước phép thử.
12. Người dùng không sử dụng Stack Overflow nên không hỏi trải nghiệm cá nhân; tiếp tục từ [khảo sát và nghiên cứu công khai](../discovery/stack-overflow-survey-opportunities-2026-11-23.md). Tìm thấy [Use with AI và agent verification](https://meta.stackoverflow.com/questions/440618/testing-adding-context-for-agents-and-ai-content-health-signals), do đó hướng B của chu kỳ 19 không còn là khuyến nghị ưu tiên; giữ mục 11 như lịch sử quyết định. Bước brainstorming kế tiếp: cân nhắc **bảo trì đáp án cũ bởi người am hiểu**, **giúp ca khó gặp chuyên gia**, hoặc **giảm ngại tham gia**; nghiêng về hướng bảo trì nhưng chưa chốt. Nếu người dùng chọn, kiểm tra 20 bài thuộc một tag có API thay đổi, so với Trending/edit/verification hiện tại và hỏi người am hiểu có muốn bảo trì không. Không xây trước khi có bằng chứng.
13. Người dùng chọn đào sâu **bảo trì đáp án cũ**. [Chu kỳ 21](../discovery/stack-overflow-answer-maintenance-2026-11-23.md) phân rã tìm ứng viên → người am hiểu phân loại → sửa/viết đáp án mới/để nguyên → đưa thay đổi tới người đọc. Bước hội thoại: xác định ưu tiên là **giúp người đọc tới đáp án đúng** hay **giảm công bảo trì cho người am hiểu**; hai mục tiêu cho sản phẩm và phép đo khác nhau. Sau đó đối chứng 20–30 Q&A của một migration cụ thể, hai người đánh giá độc lập, kiểm tra nhu cầu tham gia và khác biệt với sort Trending/verification hiện hành. Không dùng thống kê “20% đáp án cũ được sửa” vì nghiên cứu gốc không nói vậy. Không xây trước khi có phép thử và chưa rõ Resurrection.
14. Sau khi người dùng hỏi hướng này có đủ mạnh không, đánh giá chiến lược: **tạm dừng Stack Overflow answer maintenance như ứng viên build chính**. Mục 13 vẫn là phép thử nếu sau này có đối tác/người bảo trì; không tự động chạy tiếp. Nếu tiếp tục Kiroween, chuyển khỏi bề mặt Stack Overflow sang công nghệ/dữ liệu cũ có đầu vào và quyền kiểm soát thật, hoặc kiểm chứng lại shortlist hiện có; giữ ràng buộc nhu cầu người dùng và khác biệt đối thủ.

Nếu thiếu dữ liệu/người dùng, giữ **NEEDS EVIDENCE** và không triển khai. Khi tiếp tục ở phiên sau, kiểm tra lại quy định/ngày/nguồn vì có thể đổi. Xem [nhật ký](research-log.md), [toàn bộ ý tưởng](../ideas/all-candidates.md) và [nguồn đối thủ](../validation/competitors.md) để không lặp nghiên cứu.

## Hướng mới sau chu kỳ 22

15. Theo yêu cầu quét nền tảng tương tự Stack Overflow từng lớn nhưng đang suy tàn, xem [báo cáo](../discovery/declining-qa-platforms-2026-11-23.md). **Ưu tiên kiểm chứng CodeProject**, không quay lại hướng bảo trì Stack Overflow nếu không có lý do mới: lấy 10 bài hướng dẫn legacy kèm code từ nguồn lưu có quyền, kiểm tra chủ sở hữu/điều khoản, thử tái chạy trong đúng môi trường, tìm người dùng hiện còn cần và đối chứng Wayback/GitHub/tài liệu hãng/coding agent. Nếu dữ liệu hoặc quyền không đủ, không xây trên archive. DaniWeb là hướng hợp tác với cộng đồng đang sống; Yahoo Groups là hướng riêng cho nhóm hobby công khai/có quyền. Chưa đưa lead mới vào sổ 41/31/10/0/0 hay nâng hạng Kiroween trước phép thử.

16. [Chu kỳ 23](../validation/dead-communities-rubric-2026-11-23.md) hiệu chỉnh mục 15: **không tái đăng bài CodeProject** nếu tác giả chưa đồng ý; chỉ thử bài do tác giả tự host/cấp quyền, mã có license rõ hoặc ví dụ tự tạo. Đối thủ Microsoft/AWS buộc Living Legacy Lab chứng minh giá trị ở **điều kiện bài hướng dẫn + hành vi được kiểm**, không chỉ nâng cấp code. Đối với Radio Casebook, dùng archive được chủ nhóm cho phép; đối chứng Groups.io, Discourse Ask AI và iFixit, có người biết thiết bị duyệt ca. Hai hướng có điểm rubric tiềm năng có điều kiện nhưng **đều NEEDS EVIDENCE ngoài sổ**; ưu tiên lấy dữ liệu/quyền và một ca thật trước khi chọn để xây.

17. [Chu kỳ 24](../validation/living-legacy-lab-niche-2026-11-23.md) thu Living Legacy Lab xuống **kiểm hành vi Web Forms sau postback/dynamic control**. Trước khi thiết kế, kiểm [eShopModernizing](https://github.com/dotnet-architecture/eShopModernizing) MIT có trang chạy được và ca state phù hợp, xác nhận môi trường Windows/IIS; đối chứng Copilot upgrade + Playwright codegen/trace trên cùng 3 luồng. Có thể dùng bài CodeProject do tác giả tự host làm nguồn ngữ cảnh và liên kết, không tái đăng. Chỉ đi tiếp nếu tìm được một sai khác hành vi thật mà hợp đồng giúp phát hiện rõ/nhanh hơn, một người bảo trì xác nhận muốn dùng, và demo được phép sử dụng dữ liệu. Nếu không, hạ hướng; không gọi Web Forms đang được hỗ trợ là “đã chết”.
18. [Chu kỳ 25](../discovery/codeproject-collapse-and-revival-2026-11-24.md) tách **đóng công ty 2024 vì lỗ** khỏi **domain hiện đỗ trang parking** và giả thuyết sức ép cạnh tranh chưa được chứng minh. Bước tiếp: tìm một bài/code được phép, một developer bảo trì có ca thật và môi trường chạy; thử một claim/hành vi cũ với Copilot + Playwright làm đối chứng. Nếu thiếu app legacy chạy được, kiểm tra Author Rescue Kit với tác giả tự host; chỉ nâng ngách nếu nó tạo giá trị hơn GitHub Pages/Wayback. Không tạo thêm ý tưởng chỉ để thay thế bằng một clone CodeProject.
19. [Sổ 5 ý tưởng từ chu kỳ 26](../ideas/behavioral-resurrection-ideas-2026-11-25.md) lưu Behavioral Resurrection Engine, Verified Capability Capsule, Behavioral Time Machine, Behavioral Archaeology và Digital Fossil Runtime. [Ghi chép chứng cứ](../validation/behavioral-capability-for-agents-2026-11-24.md) giữ các đối chứng. Câu hỏi đang chờ người dùng: nếu quy tắc cũ có bằng chứng từng chạy nhưng chưa được xác nhận còn đúng, agent được phép làm gì? Sau đó chọn một năng lực và bộ dữ liệu có quyền, thử đầu vào chưa thấy, tắt runtime gốc, đo độ đúng và tỷ lệ từ chối đúng; đối chứng AWS Transform/IBM và nghiên cứu black-box. Không nâng hạng trước phép thử.

## Mốc và tiêu chí dự thi cập nhật 24/11

- Nếu cần Kiro credits, xem [điều kiện và biểu mẫu trên Devpost](https://kiroween.devpost.com/details/credit-info) trước **02/12/2026 03:00 giờ Việt Nam**; thời gian xét duyệt/cấp mã có độ trễ. Không gắn quyết định chọn ý tưởng vào việc credits chắc chắn được cấp.
- Hạn nộp theo [Official Rules](https://kiroween.devpost.com/rules): **05/12/2026 05:00 giờ Việt Nam**. Khi một hướng vượt cổng bằng chứng và được chọn để xây, dự trù sản phẩm chạy được, ghi nhận cách dùng Kiro và video demo dưới 3 phút; xem [góc nhìn giám khảo](../competition/judges-brief-2026-11-24.md). Không thay trọng số chính thức hoặc nâng hạng ứng viên chỉ vì email.

## Hướng mới sau chu kỳ đa agent (26/11)

18. Chờ người dùng quyết định D1–D5 trong [tài liệu quyết định sản phẩm](../runs/2026-11-26-mission-heritage-resurrection/human/product-decision-brief.md).
    - Nếu chọn **K1**: chạy phép thử residue trước (20–30 SWF/JAR PhET trong Ruffle, môi trường cô lập, **cần duyệt**). Kill rule: cuối ngày 2 chưa chạy được hiện vật nào thì hạ phạm vi.
    - Nếu chọn **K3**: tìm trong 0,5 ngày một app nghiên cứu có source + dữ liệu + giấy phép, chuyển được sang SQLite. Không có thì dừng nhánh.
    - Phép thử bên ngoài (V1 landing page, V3 thư cho chủ dự án, V5 hỏi thư viện) chỉ chạy khi được duyệt.
    - Không xây trước khi có kết quả phép thử.

## Hướng mới sau kiểm chứng kỹ thuật (26/11)

19. Chờ người dùng quyết định D1–D5 trong [brief kiểm chứng kỹ thuật](../runs/2026-11-26-technical-validation/human/technical-validation-brief.md).
    - Nếu chọn **K3/Synergy**: quyết định kích thước demo (toàn bộ 227 MB hay tập con có ghi rõ), sửa 6 lỗi tài liệu gói phục hồi, và cân nhắc thư cho tác giả Synergy (cần duyệt riêng).
    - Nếu chọn **K1 rút gọn**: giải quyết mâu thuẫn giấy phép PhET trước.
    - Lỗ hổng chưa đóng: bằng chứng người dùng muốn dùng (V1/V3) và ai trả tiền (H0).
    - Không xây trước khi người dùng chọn.

## Hướng mới sau Multi-Agent Debate (27/11)

20. Chờ người dùng quyết định G1–G5 trong [báo cáo debate](../runs/2026-11-26-multi-agent-debate/human/debate-report.md).
    - Đề xuất chạy N1 trước: đóng gói Synergy V2.gz + NOTICE, agent khác họ khôi phục offline (2–3 giờ). Trượt → sửa trước khi xây.
    - N2: tải từ host thật trên laptop 8 GB. N3 (operator chọn K3a vs K3b) cần duyệt liên hệ người ngoài.
    - Xin Kiro credits trước 02/12/2026 03:00 VN.
    - Không xây trước khi người dùng chọn.

## Hướng mới sau Opportunity Room (27/11)

21. Chờ người dùng đọc [opportunity-room.md](../runs/2026-11-27-opportunity-room/opportunity-room.md) mục "Đọc nhanh" và mục 6, rồi chọn: theo O1-B, theo O2, quay lại K3/Synergy, hoặc dừng ở mức nghiên cứu.
    - O1-B: chạy lychee `--suggest --archive wayback` trên 20 link Apple (cần duyệt nếu phải cài lychee); đo độ chính xác chọn bản lưu trên 50 URL; hỏi ≥2 moderator/maintainer (liên hệ người ngoài, cần duyệt).
    - O2: thử với ≥10 hộ không chuyên thật (cần duyệt).
    - Cập nhật `competition/rules.md` với các giải phụ mới.
    - Không xây trước khi người dùng chọn. Hạn Kiro credits 02/12/2026 03:00 VN; hạn nộp 05/12/2026 05:00 VN.

## Hướng mới sau Kindle Deep Research (29/11)

22. Chờ người dùng đọc [kindle-room.md](../runs/2026-11-29-kindle-deep-research/kindle-room.md) mục "Kết quả" và chọn hướng. Đề xuất của coordinator: dừng Kindle.
    - Nếu muốn giữ lĩnh vực đọc sách: phép thử S5 với 3 file thật (`My Clippings.txt`, `KoboReader.sqlite`, sidecar KOReader) qua KMate, Lexpad, Calibre, trước khi xây gì.
    - Các hướng cũ vẫn mở: O1-B, O2 (mục 21), K3/Synergy (mục 20).
    - Kiro: giữ mẫu agent kiểm toán + sub-agent khác họ model cho mọi quyết định lớn; khi build dùng specs → Analyze Requirements → design → tasks, steering kỷ luật bằng chứng, hook PreToolUse/PostToolUse (xem `runs/2026-11-29-kindle-deep-research/k0/kiro-strategy.md`).
    - Còn ~6 ngày: hạn nộp 05/12/2026 05:00 VN. Credits Kiro đã nhận (4000, hết hạn ~01/01/2027).

## Hướng mới sau Re-triage ý tưởng bị loại (29/11)

23. Chờ người dùng đọc [báo cáo tổng hợp](../runs/2026-11-29-rejected-retriage/synthesis/report.md) và chọn.
    - Đề xuất của synthesis: sáng 30/11 chạy song song phép thử C32 (≤½ ngày: 4 PDF tổng hợp TCVN3/Akruti/Zawgyi/Limon + 10 tài liệu viparse-corpus; đạt khi tự nhận đúng mã ≥3/4, syllable ≥0,95 ở ≥3/4, hơn Tesseract ≥5 điểm ở ≥2 chữ viết, và tìm được ≥2 bài người thật 2025–2026) và A-P4 (≈1 giờ: 50 link Apple, ≥80% có bản Wayback trước 10/11/2026 đúng thread, lychee không tự làm được, mở 4 trang Devpost snippet-only).
    - Cả hai trượt → không build từ kho ý tưởng bị loại; quay lại K3/Synergy (mục 20) hoặc O1-B/O2 (mục 21).
    - Quyết định build trước tối 30/11 (hạn credits 02/12 03:00, hạn nộp 05/12 05:00).

## Sau Research-driven Discovery (29/11)

24. Không thêm nghiên cứu bàn giấy cho 6 ứng viên CONDITIONAL; mỗi ứng viên có một phép thử rẻ quyết định (xem bảng S3 trong [research-room](../runs/2026-11-29-research-driven/research-room.md)): Vocal Joystick — spike phân loại nguyên âm ≥85%/4 hướng trên micro laptop; Whyline — 5 bug cài sẵn so với coding agent + chrome-devtools-mcp; Bliss — 50 câu đa nghĩa, LLM hơn tra từ điển ≥15 điểm %; Mermaid sonification — khác rõ so với đọc mã thô; EdgeWrite — ≥3 lời kể ngôi thứ nhất; Classic Mac — kiểm What the .SIT!?. Chạy spike cần người dùng duyệt (thực thi code). Quyết định build trước tối 30/11 (hạn credits 02/12 03:00, hạn nộp 05/12 05:00).
