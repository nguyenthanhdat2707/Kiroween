# Requirements Document — Kiroween Demo Video (Revision 2)

## 1. Introduction

Tài liệu này xác định các yêu cầu đối với video demo Vocal Joystick Web tham gia Kiroween Hackathon.

Video phải tập trung vào con người, vấn đề thực tế, sứ mệnh xã hội và khả năng giải quyết vấn đề của sản phẩm.

Tài liệu không quyết định trước concept, script, storyboard, visual direction hoặc cách dựng phim. Những nội dung này được xác định thông qua nghiên cứu và creative agent debate.

### Source of Truth

- `docs/video/CREATIVE-CONTEXT.md`
    
- `docs/INTERACTION-FROZEN.md`
    
- `.kiro/steering/*`
    
- `AGENTS.md`
    
- `kiroween-research/competition/rules.md`
    
- `docs/submission/DEVPOST.md`
    
- `docs/evidence/`
    
- Implementation hiện tại.
    
- Các quyết định mới nhất của Owner.
    

Khi có mâu thuẫn, quyết định mới nhất của Owner được ưu tiên đối với quy trình sản xuất. Cơ chế tương tác phải tuân thủ Frozen_Table và implementation thực tế. Luật cuộc thi vẫn là ràng buộc bắt buộc.

### Conventions

- SHALL: yêu cầu bắt buộc.
    
- SHOULD: yêu cầu được khuyến nghị.
    
- MAY: tùy chọn.
    
- Owner: chủ dự án.
    
- Producer: Codex hoặc Antigravity Pro theo thứ tự ưu tiên.
    
- Draft: video đã dựng nhưng chưa bổ sung các cảnh cần Owner.
    
- Final: video hoàn chỉnh với footage thực tế.
    
- Placeholder: vị trí dành cho footage chưa được Owner cung cấp.
    
- Verify: phương pháp kiểm chứng bằng script, human review hoặc evidence.
    

---

## Group 1 — Mission & Social Impact

**DV1.1** THE Video SHALL truyền tải rõ ràng sứ mệnh xã hội của Vocal Joystick Web.

**DV1.2** THE Video SHALL giúp giám khảo hiểu sản phẩm hướng đến những người gặp rào cản khi sử dụng các phương thức điều khiển truyền thống, đặc biệt là người hạn chế vận động tay.

**DV1.3** THE Video SHALL thể hiện rõ vấn đề thực tế mà sản phẩm hướng đến giải quyết.

**DV1.4** THE Video SHALL giải thích tại sao sản phẩm cần tồn tại, thay vì chỉ giới thiệu những tính năng mà sản phẩm sở hữu.

**DV1.5** THE Video SHALL thể hiện mối liên hệ giữa khả năng tiếp cận công nghệ, quyền tự chủ và cơ hội sáng tạo.

**DV1.6** THE Video SHALL đặt con người ở trung tâm của câu chuyện. Công nghệ đóng vai trò hỗ trợ.

**DV1.7** THE Video SHALL giúp người xem hiểu được sứ mệnh và giá trị sản phẩm mà không cần đọc Devpost hoặc tài liệu bổ sung.

**DV1.8** THE Video SHALL NOT xây dựng câu chuyện dựa trên sự thương hại, cứu rỗi hoặc những tuyên bố thay đổi cuộc đời chưa được chứng minh.

**Why:** Sứ mệnh và ý nghĩa xã hội phải là trọng tâm xuyên suốt video.

**Verify:** Human review.

---

## Group 2 — Submission Constraints

**DV2.1** THE Final Video SHALL có thời lượng dưới 180 giây.

**DV2.2** THE Video SHOULD hướng đến thời lượng khoảng 170 giây hoặc ngắn hơn nếu đã truyền tải đầy đủ nội dung.

**DV2.3** THE Final Video SHALL được đăng YouTube công khai theo yêu cầu cuộc thi.

**DV2.4** THE Final Video SHALL có cảnh quay sản phẩm hoạt động trên thiết bị thực tế.

**DV2.5** THE Final Video SHALL có lời dẫn và phụ đề giúp giám khảo quốc tế hiểu nội dung.

**DV2.6** THE Producer SHALL xác minh lại quy định và deadline từ tài liệu cuộc thi trước khi bàn giao.

**DV2.7** THE Draft MAY chứa placeholder và không được xem là bản nộp chính thức.

**Verify:** Competition rules, ffprobe, human review.

---

## Group 3 — Agent Authorization & Model Constraints

### Codex — Primary Producer

**DV3.1** Codex SHALL là Producer chính, chịu trách nhiệm sản xuất, dựng và render video.

**DV3.2** Codex SHALL chỉ sử dụng model GPT-6.

**DV3.3** Codex SHALL NOT sử dụng GPT-6.1, GPT-6.2 hoặc tự động chuyển sang model khác.

**DV3.4** Codex SHALL kiểm tra model thực tế trước khi bắt đầu production.

**DV3.5** Codex SHALL chịu trách nhiệm Remotion, motion graphics, animation, typography, xử lý tư liệu, dựng timeline, audio và render.

### Antigravity Pro — Backup Producer

**DV3.6** Antigravity SHALL chỉ được sử dụng khi Codex không thể tiếp tục hoặc hết quota.

**DV3.7** Antigravity SHALL chỉ sử dụng tài khoản Antigravity Pro của Owner.

**DV3.8** Antigravity SHALL NOT sử dụng:

- `GEMINI_API_KEY`.
    
- Bất kỳ Gemini API key nào khác.
    
- Gemini API trả phí.
    
- API key lấy từ `.env` hoặc credentials.
    
- Cơ chế fallback sang API để vượt giới hạn quota.
    

**DV3.9** Antigravity SHALL xác minh phương thức authentication thực tế trước khi chạy.

**DV3.10** IF không xác minh được Antigravity đang sử dụng tài khoản Pro, THEN Antigravity SHALL NOT được sử dụng.

### Claude Code và Kiro

**DV3.11** Claude Code và Kiro SHALL chỉ thực hiện nghiên cứu, specification, brainstorm, debate, script, storyboard, coordination và review.

**DV3.12** Claude Code và Kiro SHALL NOT trực tiếp tạo, chỉnh sửa hoặc render tài nguyên video, hình ảnh và âm thanh đưa vào video.

### Handoff

**DV3.13** WHEN Codex không thể tiếp tục, THE Coordinator SHALL lưu trạng thái và chuyển công việc sang Antigravity Pro nếu khả dụng.

**DV3.14** WHEN cả hai Producer không thể tiếp tục, THE Coordinator SHALL tạo hoặc cập nhật `docs/video/HANDOFF.md`.

**DV3.15** THE Handoff SHALL ghi rõ trạng thái source, tài nguyên, timeline, cảnh đã hoàn thành, cảnh còn lại, blocker và lệnh render.

**DV3.16** THE Producer SHALL tiếp tục từ trạng thái đã lưu khi quota được khôi phục, không khởi động lại toàn bộ production.

**DV3.17** THE Producer SHALL NOT tự ý commit, push, merge hoặc deploy.

**Verify:** Agent session logs, model configuration, authentication status, handoff document. Không ghi hoặc làm lộ API key trong bằng chứng.

---

## Group 4 — Research & Creative Debate

**DV4.1** THE Research Agents SHALL nghiên cứu các nguồn tham chiếu ngoài phạm vi video hackathon thông thường.

**DV4.2** THE Research SHALL bao gồm:

- Phim tài liệu và phóng sự.
    
- Câu chuyện có sứ mệnh xã hội.
    
- Accessibility campaigns.
    
- Assistive technology.
    
- Cinematic storytelling.
    
- Product demonstration.
    
- Motion graphics.
    
- Sound design.
    
- Video hackathon chất lượng cao.
    

**DV4.3** THE Agents SHALL khám phá và tận dụng các creative skills thực sự khả dụng trong môi trường.

**DV4.4** THE Agents SHALL đề xuất nhiều concept độc lập trước khi lựa chọn hướng sáng tạo.

**DV4.5** THE Agents SHALL phản biện các concept dựa trên sứ mệnh, storytelling, cảm xúc, product demo, nhịp độ và khả năng sản xuất.

**DV4.6** THE Agents SHALL NOT sao chép nguyên kịch bản hoặc concept của video tham chiếu.

**DV4.7** THE Creative Debate SHALL kết thúc bằng một concept thống nhất, có lý do lựa chọn và những đánh đổi rõ ràng.

**DV4.8** THE Coordinator SHALL lưu kết quả nghiên cứu và tranh luận trước khi Producer triển khai bản dựng.

**Verify:** `RESEARCH.md`, `CREATIVE-DEBATE.md`, `CONCEPT.md`.

---

## Group 5 — Documentary & Third-Party Material

**DV5.1** THE Agents MAY nghiên cứu tư liệu từ mọi nguồn phù hợp, bao gồm VTV, BBC, PBS, YouTube, phim tài liệu và các nguồn phóng sự khác.

**DV5.2** THE Research SHALL ưu tiên các câu chuyện thật về đam mê nghệ thuật, khả năng sáng tạo, hạn chế vận động và rào cản tiếp cận.

**DV5.3** THE Research SHALL NOT bị giới hạn bởi quy trình xin phép hoặc kiểm tra bản quyền ở giai đoạn tìm kiếm ý tưởng.

**DV5.4** THE Producer MAY đề xuất sử dụng các đoạn trích ngắn có giá trị kể chuyện và phù hợp với sứ mệnh video.

**DV5.5** THE Producer SHALL ghi rõ nguồn gốc, URL, nội dung gốc và vị trí sử dụng của từng tư liệu.

**DV5.6** THE Video SHALL NOT làm sai lệch lời nói, hoàn cảnh hoặc câu chuyện của nhân vật thật.

**DV5.7** THE Video SHALL NOT ngụ ý rằng nhân vật trong phóng sự đã sử dụng, kiểm thử hoặc chứng thực Vocal Joystick Web.

**DV5.8** THE Producer SHALL đánh dấu tư liệu chưa xác định quyền sử dụng để Owner xem xét hoặc thay thế trước khi xuất bản công khai.

**DV5.9** THE Research Agents SHALL NOT biến việc quản lý quyền sử dụng tư liệu thành trọng tâm của creative research.

**Why:** Ưu tiên chất lượng câu chuyện và khả năng kết nối với con người thật, đồng thời giữ khả năng truy xuất nguồn.

**Verify:** `SOURCES.md`, human review.

---

## Group 6 — AI-Generated Content & Motion Graphics

**DV6.1** THE Producer MAY sử dụng AI để tạo:

- Hoạt ảnh nghệ thuật.
    
- Hình ảnh ẩn dụ.
    
- Minh họa sứ mệnh.
    
- Motion graphics.
    
- Kinetic typography.
    
- Cảnh chuyển tiếp.
    
- Hình ảnh khó thực hiện bằng camera.
    
- Nhạc nền và hiệu ứng âm thanh phù hợp.
    

**DV6.2** THE AI-generated content SHALL phục vụ câu chuyện, không chỉ dùng để trang trí.

**DV6.3** THE Producer SHALL NOT sử dụng AI để giả lập sản phẩm đang hoạt động.

**DV6.4** THE Producer SHALL NOT tạo giả giao diện, con trỏ, thao tác, nét vẽ hoặc kết quả demo.

**DV6.5** WHERE motion graphics giải thích cơ chế sản phẩm, THE Video SHALL phân biệt rõ hình ảnh minh họa với footage thực tế.

**DV6.6** THE Generated Clips SHALL NOT giả danh người thật hoặc tạo lời chứng thực giả.

**DV6.7** WHERE AI-generated content có thể bị nhầm với tư liệu thực tế, THE Video SHALL ghi chú rõ ràng.

**DV6.8** THE Producer SHALL ghi lại công cụ, model, nguồn và thông tin sử dụng của tài nguyên AI trong tài liệu sản xuất.

**Verify:** Source code, asset records, human review.

---

## Group 7 — Product Demo

**CRITICAL REQUIREMENT**

**DV7.1** THE Product Demo SHALL thể hiện cực kỳ rõ ràng cách sản phẩm hoạt động và vấn đề mà nó hướng đến giải quyết.

**DV7.2** THE Demo SHALL thể hiện được chuỗi tương tác:

Human Action → System Response → Creative Result → User Value.

**DV7.3** THE Producer SHALL đọc `docs/INTERACTION-FROZEN.md` và đối chiếu với implementation trước khi thiết kế demo.

**DV7.4** THE Demo SHALL chỉ sử dụng các tính năng đang hoạt động trên bản build thực tế.

**DV7.5** THE Demo SHALL ưu tiên những thao tác chứng minh rõ nhất giá trị của sản phẩm đối với người hạn chế vận động tay.

Các tính năng có thể lựa chọn nếu được xác minh:

- Điều khiển con trỏ bằng đầu.
    
- Xác nhận bằng mắt.
    
- Hủy hoặc hoàn tác.
    
- Khóa và mở khóa con trỏ.
    
- Lựa chọn công cụ.
    
- Thay đổi màu sắc.
    
- Vẽ hình.
    
- Vẽ bằng bút chì.
    
- Tô màu.
    
- Điều khiển bằng giọng nói tùy chọn.
    

**DV7.6** THE Demo SHALL NOT cố gắng trình diễn toàn bộ tính năng nếu điều đó làm giảm chất lượng câu chuyện.

**DV7.7** THE Final Video SHALL có ít nhất một Take liên tục chứng minh người dùng thực hiện thao tác và sản phẩm tạo ra kết quả thật.

**DV7.8** THE Demo SHALL thể hiện rõ mối liên hệ giữa khuôn mặt, chuyển động đầu, thao tác mắt, phản hồi giao diện và kết quả khi cần thiết.

**DV7.9** THE Producer MAY sử dụng split-screen, picture-in-picture, zoom hoặc chú thích để tăng độ rõ ràng.

**DV7.10** THE Producer SHALL NOT chỉnh sửa footage theo cách khiến người xem hiểu sai tốc độ phản hồi hoặc khả năng thực tế của sản phẩm.

**DV7.11** THE Demo SHALL NOT sử dụng những interaction đã lỗi thời từ kịch bản cũ.

**DV7.12** THE Video SHALL NOT đưa ra số liệu, tuyên bố hiệu quả hoặc kết quả thử nghiệm chưa có bằng chứng.

**DV7.13** THE Video SHALL NOT tuyên bố đã được kiểm thử bởi người khuyết tật nếu chưa có bằng chứng xác thực.

**DV7.14** THE Producer SHALL NOT tự ý thay đổi sản phẩm hoặc interaction specification để phục vụ video.

**Verify:** Frozen_Table, implementation, real footage, evidence, Owner review.

---

## Group 8 — Human & AI Production Boundary

**DV8.1** THE Producer SHALL chỉ sản xuất những phân đoạn mà AI phù hợp để thực hiện trong giai đoạn hiện tại.

**DV8.2** THE Producer SHALL hoàn thành tối đa các cảnh hoạt ảnh, motion graphics, typography, tư liệu, chuyển cảnh, nhạc nền, sound design và timeline.

**DV8.3** THE Owner SHALL chịu trách nhiệm các cảnh:

- Trực tiếp sử dụng sản phẩm.
    
- Xuất hiện trước camera.
    
- Demo tương tác thực tế.
    
- Cảnh quay cá nhân.
    
- Lời dẫn cần chính Owner thu âm.
    

**DV8.4** THE Producer SHALL để trống các cảnh cần Owner bằng placeholder.

**DV8.5** THE Producer SHALL NOT sử dụng AI để tạo người thay thế Owner hoặc giả lập cảnh demo thật.

**DV8.6** EACH Placeholder SHALL chứa:

- Scene ID.
    
- Timecode.
    
- Thời lượng dự kiến.
    
- Mục đích cảnh quay.
    
- Góc quay.
    
- Camera framing.
    
- Hành động cần thực hiện.
    
- Nội dung màn hình.
    
- Yêu cầu âm thanh.
    
- Lời thoại nếu có.
    
- Điểm kết nối với các cảnh khác.
    

**DV8.7** THE Producer SHALL tạo hướng dẫn quay tại `docs/video/OWNER-RECORDING-GUIDE.md`.

**DV8.8** THE Producer SHALL NOT trì hoãn toàn bộ production vì chưa có footage từ Owner.

**DV8.9** THE Draft SHALL có timeline hoàn chỉnh, bao gồm cả placeholder, để Owner hiểu được toàn bộ trải nghiệm video.

**DV8.10** THE Draft SHALL được thiết kế để thay thế placeholder bằng footage thật mà không cần xây dựng lại toàn bộ video.

**Verify:** Draft render, storyboard, source code, recording guide.

---

## Group 9 — Storytelling, Emotion & Pacing

**DV9.1** THE Video SHALL có nhịp độ cô đọng, hiện đại và có chủ đích.

**DV9.2** THE Video SHALL tạo được sự kết nối cảm xúc với con người thật.

**DV9.3** THE Video SHALL tránh tình tiết kéo dài, đoạn giải thích dư thừa và nội dung lặp lại.

**DV9.4** THE Video SHALL NOT biến thành một bài thuyết trình tập trung quá mức vào công nghệ.

**DV9.5** THE Video SHALL có sự kết nối tự nhiên giữa tư liệu phóng sự, hoạt ảnh, motion graphics và product demo.

**DV9.6** THE Video SHALL có những điểm nhấn cảm xúc phục vụ sứ mệnh.

**DV9.7** THE Video MAY sử dụng khoảng lặng, thay đổi nhịp độ hoặc slow-motion nếu phù hợp với câu chuyện.

**DV9.8** THE Video SHALL NOT sử dụng hiệu ứng chỉ nhằm tạo sự thương hại.

**DV9.9** THE Agents SHALL quyết định thời lượng từng cảnh, số điểm nhấn cảm xúc và tỷ lệ các loại nội dung dựa trên creative debate.

**DV9.10** THE Specification SHALL NOT áp đặt cứng:

- Một cảnh tối đa 12 giây.
    
- Một Take tối đa 25 giây.
    
- Người thật phải xuất hiện ít nhất 25%.
    
- Giải thích kỹ thuật không quá 30%.
    
- Bắt buộc chính xác hai hoặc nhiều cao trào.
    

Các con số trên chỉ có thể được sử dụng làm tham chiếu nếu phù hợp với concept.

**DV9.11** THE Video SHALL có phần kết thúc truyền tải được sứ mệnh và giá trị của sản phẩm.

**Verify:** Creative review trên bản render thực tế.

---

## Group 10 — Audio & Accessibility

**DV10.1** THE Video MAY sử dụng lời dẫn, âm thanh phóng sự, nhạc nền, ambient sound, sound effects, khoảng lặng và audio transitions.

**DV10.2** THE Audio SHALL hỗ trợ storytelling và cảm xúc.

**DV10.3** THE Audio SHALL NOT khiến người xem hiểu sai phản hồi thực tế của sản phẩm.

**DV10.4** THE Video SHALL có phụ đề rõ ràng, phù hợp với người xem quốc tế.

**DV10.5** THE Captions SHALL có kích thước, độ tương phản và thời gian hiển thị đủ để đọc.

**DV10.6** THE Video SHOULD truyền tải được nội dung chính ngay cả khi người xem tắt âm thanh.

**DV10.7** THE Video SHOULD sử dụng lời dẫn mô tả các hành động và kết quả quan trọng.

**DV10.8** THE Video SHALL tránh hiệu ứng nhấp nháy nguy hiểm.

**DV10.9** THE Audio Mix SHOULD có âm lượng nhất quán, lời dẫn rõ ràng, không clipping.

**DV10.10** THE Producer SHALL lưu thông tin nguồn của nhạc và âm thanh.

**DV10.11** THE Agents MAY lựa chọn giọng đọc tổng hợp hoặc Owner narration theo concept. Không được giả giọng người thật.

**DV10.12** Các tiêu chuẩn WCAG và thông số loudness từ spec cũ SHOULD được sử dụng làm tham chiếu chất lượng, không mặc định là luật bắt buộc của cuộc thi.

**Verify:** Caption review, audio analysis, human review.

---

## Group 11 — Technical Production & Deliverables

**DV11.1** THE Producer SHALL sử dụng hoặc mở rộng Remotion project tại:

`video/vocal-joystick-demo/`

**DV11.2** THE Producer SHALL kiểm tra công cụ và khả năng render thực tế trước khi production.

**DV11.3** THE Video SHALL hướng đến thông số:

- Resolution: 1920 × 1080.
    
- Frame rate: 30 FPS.
    
- Container: MP4.
    
- Codec: H.264.
    
- Pixel format: yuv420p.
    
- Audio track.
    
- Caption sidecar nếu phù hợp.
    

**DV11.4** THE Producer SHALL giữ source code có khả năng chỉnh sửa và render lại.

**DV11.5** THE Draft SHALL được lưu tại `video/vocal-joystick-demo/out/draft/`.

**DV11.6** THE Final Video SHALL được lưu tại `video/vocal-joystick-demo/out/final/`.

**DV11.7** THE Producer SHALL giữ nguyên footage gốc do Owner cung cấp.

**DV11.8** THE Producer SHALL NOT để lộ secrets, API key, thông tin xác thực hoặc dữ liệu riêng tư.

**DV11.9** THE Coordinator SHALL lưu tài liệu theo cấu trúc gọn nhẹ:

```
docs/video/
├── REQUIREMENTS.md
├── RESEARCH.md
├── CREATIVE-DEBATE.md
├── CONCEPT.md
├── SCRIPT.md
├── STORYBOARD.md
├── SOURCES.md
├── OWNER-RECORDING-GUIDE.md
├── HANDOFF.md
└── REVIEW.md
```

**DV11.10** Các bảng claims, assets, traceability và AI disclosure MAY được tích hợp vào những tài liệu trên nếu vẫn đảm bảo khả năng kiểm chứng.

**DV11.11** THE Agents SHALL NOT tạo nhiều báo cáo trùng lặp hoặc tài liệu không trực tiếp phục vụ production.

**DV11.12** THE Producer SHALL giữ khả năng tiếp tục công việc khi hết quota hoặc chuyển agent.

**Verify:** File inspection, ffprobe, render test, documentation review.

---

## Group 12 — Review & Acceptance Gate

### Draft Gate

THE Draft SHALL được kiểm tra theo các tiêu chí sau:

|ID|Acceptance criteria|
|---|---|
|G1|Sứ mệnh xã hội rõ ràng.|
|G2|Đối tượng sử dụng được xác định rõ.|
|G3|Vấn đề thực tế được truyền tải rõ.|
|G4|Câu chuyện có khả năng kết nối cảm xúc.|
|G5|Storytelling và nhịp độ phù hợp.|
|G6|Tư liệu và hoạt ảnh phục vụ câu chuyện.|
|G7|Các phân đoạn AI đã được sản xuất.|
|G8|Product demo được thiết kế trực quan.|
|G9|Không có footage demo giả.|
|G10|Các cảnh cần Owner có placeholder đầy đủ.|
|G11|Có hướng dẫn quay chi tiết.|
|G12|Codex sử dụng GPT-6.|
|G13|Không sử dụng Gemini API key.|
|G14|Claude Code và Kiro không sản xuất tài nguyên video.|
|G15|Source có khả năng chỉnh sửa và tiếp tục production.|
|G16|Draft render thành công.|

### Final Gate

Sau khi Owner cung cấp footage:

|ID|Acceptance criteria|
|---|---|
|F1|Tất cả placeholder đã được thay thế.|
|F2|Product demo sử dụng footage thực tế.|
|F3|Có ít nhất một Take liên tục.|
|F4|Các tương tác đúng với Frozen_Table.|
|F5|Giám khảo nhìn rõ hành động, phản hồi và kết quả.|
|F6|Không chứa tuyên bố sai sự thật.|
|F7|Thời lượng dưới 180 giây.|
|F8|Hình ảnh, âm thanh và phụ đề đạt chất lượng.|
|F9|Không để lộ thông tin riêng tư.|
|F10|Nguồn tư liệu được ghi nhận và quyền sử dụng phù hợp với việc xuất bản.|
|F11|Owner phê duyệt bản cuối.|

### Publication Gate

Chỉ thực hiện sau Final Gate:

- Đăng YouTube công khai.
    
- Kiểm tra URL bằng trình duyệt không đăng nhập.
    
- Xác nhận video phát được.
    
- Xác nhận phụ đề và mô tả.
    
- Bàn giao URL để nộp cuộc thi.
    

**DV12.1** THE Reviewer SHALL đánh giá bản render thực tế, không chỉ đánh giá source code hoặc kết quả render thành công.

**DV12.2** THE Coordinator SHALL lưu bằng chứng và kết quả review trong `REVIEW.md`.

**DV12.3** THE Draft SHALL NOT bị đánh dấu thất bại chỉ vì thiếu những cảnh Owner đã được xác định là placeholder.

**DV12.4** THE Final Video SHALL NOT được đánh dấu hoàn thành hoặc xuất bản khi còn placeholder.

---

## Group 13 — Current Production Scope

Phạm vi của giai đoạn hiện tại:

1. Context discovery.
    
2. Creative research.
    
3. Agent debate.
    
4. Concept selection.
    
5. Script.
    
6. Storyboard.
    
7. AI production.
    
8. Draft rendering.
    
9. Review và refinement.
    
10. Owner handoff.
    

THE Agents SHALL hoàn thành tối đa các công việc trong phạm vi trên mà không cần Owner tham gia quay.

THE Producer SHALL chỉ dừng tại một trong hai trạng thái:

- DRAFT_READY: bản draft đã render, sẵn sàng bổ sung footage thật.
    
- QUOTA_BLOCKED: cả hai Producer không thể tiếp tục, đã lưu đầy đủ HANDOFF.
    

Không đánh dấu hoàn thành chỉ vì đã viết xong specification, script hoặc storyboard.

Không tự động xuất bản video.

## Out of Scope

- Thay đổi sản phẩm.
    
- Thay đổi Frozen_Table.
    
- Giả lập cảnh Owner.
    
- Giả lập product demo.
    
- Sử dụng API key để vượt quota.
    
- Sử dụng model ngoài phạm vi được Owner cho phép.
    
- Quay footage thay Owner.
    
- Xuất bản khi chưa được Owner phê duyệt.
    

## Definition of Done

Giai đoạn hiện tại được xem là hoàn thành khi có một bản video draft có thể xem từ đầu đến cuối, trong đó các phân đoạn AI đã hoàn thiện, các cảnh cần Owner được giữ trống đúng vị trí, và toàn bộ source có thể tiếp tục chỉnh sửa.

Video phải được xây dựng để giám khảo không chỉ hiểu công nghệ hoạt động như thế nào, mà còn hiểu sản phẩm phục vụ ai, giải quyết vấn đề gì và tại sao sứ mệnh đó có ý nghĩa.

**Human first. Technology second. Mission throughout.**