# K0: Kiro nghiên cứu Kiro — chiến lược tích hợp cho Kiroween 2026

Agent: k0 (Kiro CLI 3.7.1, harness V3, Builder ID, Claude Sonnet 5.5). Ngày: 2026-11-29. Không có shell nên không chạy thử được gì; mọi mục dưới đây là đọc tài liệu và nguồn, không phải kết quả kiểm thử.

Nhãn: **ĐÃ XÁC MINH** (đọc trực tiếp nguồn chính, có URL), **XÁC MINH GIÁN TIẾP** (nguồn thứ cấp hoặc ghi chú team, chưa đối chiếu lại hôm nay), **SUY LUẬN**, **GIẢ THUYẾT**, **CHƯA RÕ**.

Hạn chế lớn nhất của báo cáo này: mọi lần tải `kiroween.devpost.com` (trang chính, `/rules`, `/details/credit-info`) bằng `web_fetch` đều trả HTTP 403. Tôi **không đọc lại được Official Rules hôm nay**. Chi tiết xem mục `failures` cuối file. Coordinator hoặc người dùng cần mở trang luật bằng trình duyệt để chốt các điểm đánh dấu CHƯA RÕ ở mục 1.

---

## 1. Luật yêu cầu gì về việc dùng Kiro, và Kiro được chấm thế nào

### 1.1 Yêu cầu nộp bài

| Điều khoản | Nội dung | Nguồn | Nhãn |
|---|---|---|---|
| Phải dùng Kiro | Ứng dụng phải chạy được và được xây bằng Kiro IDE, CLI, Web hoặc Crew; dùng Kiro quá ít có thể bị loại ở vòng 1 (đạt/không đạt về chủ đề và công cụ) | Ghi chú team `competition/rules.md`, trích Rules §4 và §6 (truy cập 21/11 và 24/11) | XÁC MINH GIÁN TIẾP |
| Dự án mới | Chỉ dự án tạo mới từ 30/10/2026 09:00 PT đến 04/12/2026 14:00 PT; công bố mã hoặc công việc có sẵn đã đưa vào | `competition/rules.md` (Rules §1, §4); AWS Builder Center nhắc lại: "anything started before October 30 ... does not qualify" (diễn đạt lại) | XÁC MINH GIÁN TIẾP, hai nguồn khớp |
| Hồ sơ | URL ứng dụng dùng được, video YouTube công khai dưới 3 phút, GitHub công khai có mã nguồn đầy đủ và giấy phép nguồn mở, thư mục `/.kiro` ở gốc, bài viết về cách Kiro hỗ trợ | `competition/rules.md` (Rules §4) | XÁC MINH GIÁN TIẾP |
| Bản tóm tắt độc lập | "a public, open-source GitHub repository with the /.kiro directory at its root, a working app, a demo video under three minutes, and a write-up of how Kiro was used" | [AWS Builder Center, Kiro Weekly Reading List 1/11/2026](https://builder.aws.com/content/3LWfIgHmjUGOCCYX7sZXC0DJSn6/kiro-weekly-reading-list-1st-november-2026) (đọc 29/11) | XÁC MINH GIÁN TIẾP (nguồn AWS nhưng thứ cấp) |
| Hạn nộp | 04/12/2026 14:00 PT = **05/12/2026 05:00 giờ Việt Nam**, không gia hạn | `competition/rules.md` (Rules §1) | XÁC MINH GIÁN TIẾP |
| Xin 4.000 credits | Hạn 01/12/2026 12:00 PT = 02/12/2026 03:00 giờ VN | `competition/rules.md`; AWS Builder Center nêu cùng hạn | XÁC MINH GIÁN TIẾP |

Luật không quy định số tính năng Kiro tối thiểu nào (specs, hooks, steering...). Các nguồn tôi đọc chỉ nói "write-up of how Kiro was used" và "dùng Kiro quá ít có thể bị loại". Ngưỡng "quá ít" là **CHƯA RÕ**.

### 1.2 Kiro được chấm thế nào

- Vòng 2 có 5 tiêu chí, mỗi tiêu chí 20% (10 điểm): Potential Impact, **Technological Implementation (đặc biệt cách dùng Kiro)**, Design, Innovation/Idea, Presentation. Không có điểm riêng cho độ cổ của công nghệ. (`competition/rules.md`, Rules §6; XÁC MINH GIÁN TIẾP.) Hệ quả: cách dùng Kiro chỉ chiếm một phần trong một tiêu chí chiếm 20%. Một bài dùng Kiro rất sâu nhưng sản phẩm yếu vẫn thua ở bốn tiêu chí còn lại (SUY LUẬN).
- Mô tả trên trang cuộc thi liệt kê các bề mặt Kiro: "Work across a crew of agents in Kiro Crew, add structure with specs, customize workflows with hooks or steering, streamline with Kiro powers, or bring in new capabilities with MCP." ([kiroween.devpost.com](https://kiroween.devpost.com/), qua đoạn trích của công cụ tìm kiếm, không tải được trang). Đây là danh sách gợi ý, không phải danh sách bắt buộc.
- Góc nhìn ba giám khảo (email Devpost 24/11, người dùng cung cấp, `competition/judges-brief-2026-11-24.md`): một người muốn thấy specs, steering, hooks trong quá trình tạo sản phẩm và coi phát hiện bất ngờ do Kiro tạo ra là điểm cộng; một người ưu tiên giải pháp đơn giản, giao diện gọn; một người muốn thấy phạm vi các bề mặt Kiro, video nêu vấn đề rõ và demo chạy được. Ý kiến cá nhân, danh sách giám khảo có thể đổi (Rules §6). Hai kỳ vọng "phạm vi rộng" và "đơn giản" kéo ngược nhau, xem mục 3.
- Bài viết bắt buộc: một bài cộng đồng về **kỳ 2025** viết "A detailed write-up explaining your use of these features is a mandatory part of your submission." ([Decoding Kiroween, dev.to](https://dev.to/brian_mk/decoding-kiroween-4nm), 2025). Kỳ 2026 có yêu cầu tương đương theo bản tóm tắt AWS. Chưa đối chiếu câu chữ 2026.

### 1.3 Giải thưởng phụ liên quan Kiro

Theo [AWS Builder Center 1/11](https://builder.aws.com/content/3LWfIgHmjUGOCCYX7sZXC0DJSn6/kiro-weekly-reading-list-1st-november-2026) (XÁC MINH GIÁN TIẾP, chưa đối chiếu Official Rules):

| Giải | Tiền | Ghi chú |
|---|---|---|
| Best Startup Project | $10.000 | Tiêu chí chi tiết CHƯA RÕ (trang 2025 mô tả là "real-world problem ... clear freemium model" ở một bài cộng đồng; chưa xác nhận cho 2026) |
| Best Ghost of Kiroween Past | $2.000 | Dành cho người đã đăng ký Kiroween 2025 |
| Best Kiro Crew App | $1.000 | Tiêu chí CHƯA RÕ. Có ít nhất hai bài tự gắn nhãn: [Ghost Foreman](https://dev.to/sw_d22bda9c33c1dd3f0e/ghost-foreman-your-agents-work-you-have-a-life-built-with-kiro-for-kiroween-2026-35p0) (Frankenstein + Best Kiro Crew App) và Undertaker trong NecroKit (theo bản tóm tắt AWS) |
| Best Demo | $1.000 | **Mới so với ghi chú 27/11 của team**, cần chốt |
| Student | 4 giải × $1.500 + Kiro Pro Max 1 năm | Mọi thành viên phải là sinh viên (`competition/rules.md`) |
| Bonus Blog | 100 bài công khai tốt nhất mỗi bài +2.000 credits | Một bản nháp cộng đồng nói luật yêu cầu bài nhắc "Kiroween Hackathon 2026" đúng tên ([nguồn](https://dev.to/richard_chua_a60c48a2ea11/i-built-an-ai-courtroom-where-four-monsters-argue-with-each-other-built-with-kiro-for-the-4h59)); CHƯA RÕ, cần đọc luật |
| Social | 5 bài #KiroweenHackathon26 thắng 3 tháng Pro+ | |

**Việc coordinator cần làm tay:** mở https://kiroween.devpost.com/rules, chép nguyên văn (a) mục chấm điểm Technological Implementation, (b) điều kiện Best Kiro Crew App, Best Demo, Best Startup, Bonus Blog, (c) hạn nộp blog.

---

## 2. Bản đồ năng lực Kiro

Bảng dưới ghi cái gì tôi đọc được trong tài liệu (ĐÃ XÁC MINH, URL nằm ở cột nguồn) và cái gì là suy luận về giá trị cho dự án này. Phần lớn trang tài liệu tôi chỉ đọc 8.192 ký tự đầu (xem `failures`), nên cột "Hạn chế" chỉ phản ánh phần đã đọc.

Chú thích bề mặt: IDE / CLI / Web / Mobile theo bảng của từng trang tài liệu.

| Tính năng | Là gì (ĐÃ XÁC MINH) | Nghiên cứu hiện tại | Giai đoạn build | Hạn chế/phiên bản |
|---|---|---|---|---|
| **Specs** ([specs](https://kiro.dev/docs/specs.md)) | 3 tệp `requirements.md` (hoặc `bugfix.md`), `design.md`, `tasks.md` trong `.kiro/specs/<tên>/`. Có Feature Spec (requirements-first hoặc design-first), Bugfix, Quick Spec, Plan mode. Chạy tác vụ: CLI `/spec run <tên>`, `/spec new <tên>` | Thấp. Nghiên cứu không phải việc "xây tính năng". Có thể dùng cấu trúc yêu cầu→bằng chứng cho báo cáo (SUY LUẬN) | **Cao nhất.** Nguồn chính của bằng chứng "Kiro tạo ra sản phẩm". Nên có 1 spec cốt lõi + vài spec nhỏ | Analyze Requirements: IDE và CLI, không có trên Web ([trang](https://kiro.dev/docs/specs/analyze-requirements.md)). PBT tích hợp spec: **chỉ IDE** ([trang](https://kiro.dev/docs/specs/correctness.md)) |
| **Analyze Requirements** | Phân tích mâu thuẫn, mơ hồ, thiếu sót trong `requirements.md`, mất vài phút; CLI: `/spec analyze_requirements [tên]` | Không áp dụng | Cao, chi phí thấp. Một lần chạy trước khi sang design, để lại bằng chứng "Kiro tìm ra điều bất ngờ" nếu thật sự có | Chỉ cho Feature Spec. IDE từ 1.4.215 báo lỗi rõ cho spec loại khác |
| **Property-based correctness** | Trích "properties" từ yêu cầu EARS, sinh test ngẫu nhiên, co (shrink) phản ví dụ. Không phải chứng minh hình thức | Không | Có giá trị **nếu** sản phẩm có lõi logic xác định (parser, chuyển đổi, tính điểm). Nếu không có lõi như vậy thì bỏ | Chỉ IDE. Từ CLI vẫn viết được test fast-check nhưng không dùng giao diện properties của spec (SUY LUẬN; các bài dự thi công khai làm vậy) |
| **Steering** ([steering](https://kiro.dev/docs/steering.md)) | Markdown ở `.kiro/steering/` (workspace) hoặc `~/.kiro/steering/` (global; workspace thắng khi mâu thuẫn). Tệp nền: `product.md`, `tech.md`, `structure.md`. Chế độ nạp: `always`, `auto`, `fileMatch`, `manual` (nêu ở [powers](https://kiro.dev/docs/powers.md)). `AGENTS.md` được hỗ trợ ở mọi bề mặt. CLI V3 hỗ trợ đủ chế độ nạp, V1/V2 chỉ một phần | **Cao.** Quy tắc bằng chứng (không bịa nguồn, nhãn XÁC MINH) có thể đặt thành steering cho mọi agent chạy qua Kiro (SUY LUẬN) | **Cao.** Ví dụ: "không bao giờ khẳng định tính năng chưa có test", quy tắc giao diện, quy tắc tránh nhập dữ liệu thật | Steering không phải rào chắn cứng (chỉ là ngữ cảnh). Nội dung ẩn trong comment HTML có thể chứa chỉ dẫn độc ([Vitor Hansen, Medium, qua AWS](https://builder.aws.com/content/3LWfIgHmjUGOCCYX7sZXC0DJSn6/kiro-weekly-reading-list-1st-november-2026)) |
| **Hooks** ([hooks](https://kiro.dev/docs/hooks.md), [types](https://kiro.dev/docs/hooks/types.md)) | JSON `{"version":"v1","hooks":[...]}` trong `.kiro/hooks/`; CLI V3 còn đọc `~/.kiro/hooks/`. Trigger: PromptSubmit, AgentStop, SessionStart, PreToolUse, PostToolUse, PostFileSave, Pre/PostTaskExecution... Action: `command` (nhận sự kiện JSON qua STDIN) hoặc `agent` (chèn prompt). PreToolUse chặn được hành động; PromptSubmit trong CLI **không** chặn được | Trung bình. PostToolUse ghi log là cách tạo bằng chứng có thể kiểm chứng (SUY LUẬN) | **Cao** nếu dùng cho thứ có thật: chạy test khi agent dừng, chặn ghi ra ngoài thư mục, ghi log | Trigger file và task: IDE và CLI V3; Web chỉ 5 trigger. Hook dạng object của CLI 2.x không dùng được ở V3 ([migration](https://kiro.dev/docs/cli/v3/hooks-migration.md)). Cộng đồng báo hook "đã nạp nhưng không thấy chạy" → **bắt buộc tự kiểm tra từng hook** |
| **Custom agents** ([cấu hình](https://kiro.dev/docs/custom-agents/configuration-reference.md)) | `.kiro/agents/*.md` (front matter YAML + prompt) hoặc JSON. Trường: `tools`, `excludedTools`, `permissions`, `mcpServers`, `resources` (`file://`, `skill://`), `model`, `includeMcpJson` | Cao: agent chỉ-đọc, phạm vi ghi hẹp | Cao: agent "reviewer" chỉ đọc | Định dạng IDE 1.0/CLI V3; dùng `/upgrade-agent` với cấu hình cũ |
| **Subagents** ([trang](https://kiro.dev/docs/custom-agents/subagents.md)) | Agent con chạy song song với ngữ cảnh riêng; dùng chung steering, MCP, permissions; riêng: lịch sử, cửa sổ ngữ cảnh, trạng thái spec, trigger hook. Hỗ trợ DAG (đồ thị lên kế hoạch trước, không sửa khi chạy). Có sub-agent dựng sẵn: context gathering, general purpose, validation (đang triển khai dần), **introspect** (hỏi đáp về Kiro từ tài liệu, CLI V3) | Trung bình: nghiên cứu song song, hỏi "introspect" cho câu hỏi về Kiro | Trung bình | Headless V3: lời gọi tool của sub-agent chỉ chạy không cần duyệt khi chính sách của phiên cha cũng cho phép, nếu không thì bị từ chối ([headless](https://kiro.dev/docs/cli/headless.md)) |
| **Permissions** ([trang](https://kiro.dev/docs/permissions.md)) | `permissions.yaml`: capability (`fs_read`, `fs_write`, `shell`, `web_fetch`, `web_search`, `mcp`, `subagent`...), effect (`deny` > `ask` > `allow` > `evaluate`), match glob, exclude. Cấp người dùng và workspace | **Cao.** Cơ chế rào chắn thật. Giới hạn "chỉ ghi trong RUN/k0/" của tôi hợp với mô hình này (SUY LUẬN: tôi không đọc được cấu hình agent của chính mình) | **Cao**: deny ghi ngoài thư mục dự án, deny shell nguy hiểm | Web: không dùng `permissions.yaml`, dùng sandbox đám mây |
| **Local command sandbox** ([trang](https://kiro.dev/docs/sandbox.md)) | Bao quanh lệnh shell và tiến trình con; mặc định **tắt**; IDE 1.3+, CLI 2.31+ V3 local. Linux cần `bwrap` (và `socat` cho vài chế độ) tự cài | Thấp | Trung bình nếu chạy mã không tin cậy hoặc tải về | "Không phải đảm bảo cô lập". Agent harness và tool file nằm ngoài sandbox |
| **Workflows khai báo** ([trang](https://kiro.dev/docs/workflows.md)) | Đồ thị bước agent chạy nền, mỗi bước một session mới (reviewer không thừa hưởng suy luận của coder). Công thức dựng sẵn: `investigate`, `feature-pipeline`, `publish-pr`. V3 hiện kế hoạch để bạn duyệt trước khi chạy | Thấp (điều phối nghiên cứu đã do coordinator ngoài Kiro làm) | Trung bình, **tốn credits** (nhiều session) | Khác với Crew Workflows và với lựa chọn workflow trong IDE. Cách bật tính năng ở CLI hiện tại CHƯA RÕ |
| **Skills** ([trang](https://kiro.dev/docs/skills.md)) | Gói hướng dẫn `SKILL.md` theo chuẩn Agent Skills; `.kiro/skills/`; nạp theo mô tả (khám phá → kích hoạt → thực thi) | Trung bình: đóng gói quy trình nghiên cứu lặp lại | Thấp-trung bình | Cần "trust workspace" thì Kiro mới nạp skill |
| **Powers** ([trang](https://kiro.dev/docs/powers.md)) | Gói theo Agent Plugins (`plugin.json`, `skills/`, `mcp.json`), kích hoạt theo từ khóa để không nạp hàng trăm tool MCP một lúc | Thấp | Chỉ khi sản phẩm cần một đối tác (Stripe, Supabase...) thật sự | Tự tạo power cho dự án 5 ngày: chủ yếu là trang trí (xem mục 3) |
| **MCP** ([trang](https://kiro.dev/docs/mcp.md)) | Kết nối tool và dữ liệu ngoài; cấu hình `.kiro/settings/mcp.json`; có Tool Search nạp tool theo nhu cầu | Trung bình | Cao **nếu** sản phẩm là một MCP server hoặc cần dữ liệu ngoài | MCP stdio ở workspace chạy như tiến trình cục bộ → rủi ro khi người khác clone (xem mục 4c). Tôi không đọc kỹ trang cấu hình MCP |
| **Kiro Crew** ([quick start](https://kiro.dev/docs/crew.md)) | Agent cá nhân mã nguồn mở, chạy cục bộ hoặc từ xa; Gateway cổng 5476; cài bằng ứng dụng desktop, wheel một dòng, source, hoặc Docker; kênh: Slack, Discord, Telegram, Teams, WeChat... | Thấp-trung bình | Chỉ khi sản phẩm là app Crew | Nhiều tính năng gắn phiên bản (Crew 0.10, 0.12.2, 0.13...) |
| ↳ **Task Runner** ([trang](https://kiro.dev/docs/crew/features/task-runner.md)) | Từ spec markdown: tách bước, mỗi bước một session, test, git commit từng bước, reviewer độc lập đọc `git diff HEAD~1`, thử lại tối đa 3 lần/bước, lập kế hoạch lại tối đa 2 lần, cổng `force_approval` chặn cả chế độ YOLO, tối đa 3 run song song, ghi `TASK_PROGRESS.md` | Thấp | Trung bình: tạo lịch sử commit từng bước làm bằng chứng. **Có thể tốn credits nhiều** | Mỗi bước có thể tạo nhiều session (thử lại, review). Dữ liệu run ở `~/.kiro/crew/tasks/` |
| ↳ **Bots, Cron** | Bot có hội thoại, bộ nhớ và workspace riêng, theo dõi mục tiêu dài hạn; Cron có múi giờ, jitter, timeout từng job | Thấp | Chỉ khi sản phẩm là tác tử chạy định kỳ | **Crewmates/bots cần bật Feature Previews** (Crew 0.10.0+) |
| ↳ **Apps** ([apps](https://kiro.dev/docs/crew/apps.md), [build](https://kiro.dev/docs/crew/apps/build-first-app.md), [publishing](https://kiro.dev/docs/crew/apps/publishing.md)) | Gói `app.json` đóng góp agent, skill, MCP server, cron, trang UI trong dashboard, side-panel, backend. Cài local qua `POST /api/apps/install`; từ git URL (Crew 0.13.0+); `kirocrew app dev` để hot-reload | Thấp | **Cao nếu** nhắm giải Best Kiro Crew App và sản phẩm khớp dạng này | Đăng lên App Store là mở PR vào repo Crew; app bên thứ ba **mặc định tắt**, người dùng phải cấp quyền. Cần commit sẵn bundle `ui/dist/index.mjs` |
| ↳ **Agent backends** ([trang](https://kiro.dev/docs/crew/features/agent-backends.md)) | Chọn harness cho session Crew: Kiro CLI (mặc định), Claude Code, Codex, OpenCode, Pi, goose, DeepSeek... Ngoài Kiro CLI đều ghi **Experimental** | Không đổi giữa chừng | Không cần | Rủi ro bỏ qua audit của Crew với tool đã duyệt sẵn trong Claude Code |
| **Cloud sessions / Web / Mobile** ([trang](https://kiro.dev/docs/cloud-sessions.md)) | Session chạy trong sandbox đám mây, tối đa 10 đồng thời, chạm lại được từ IDE/CLI/Web/Mobile; yêu cầu gói Pro trở lên và GitHub/GitLab đã kết nối | Thấp | Thấp-trung bình (chạy nền khi tôi tắt máy) | **Kiro Web không có trên gói Free.** Tôi chưa biết 4.000 credits thưởng có tính là gói trả phí không (CHƯA RÕ) |
| **ACP** ([trang](https://kiro.dev/docs/acp.md)) | Giao thức giữa client (editor, ứng dụng, tích hợp tự viết) và harness Kiro; `kiro-cli acp`; khác MCP (MCP nối harness với tool ngoài) | Có thể cho coordinator điều khiển Kiro có cấu trúc hơn headless (SUY LUẬN) | Không cần | ACP V3 mặc định; cờ V2 (`--agent`, `--model`, `--trust-tools`...) giữ phiên ở V2 |
| **Headless** ([trang](https://kiro.dev/docs/cli/headless.md), [harness](https://kiro.dev/docs/cli/agent-harness.md)) | `kiro-cli chat --v3 --no-interactive "..."`; đăng nhập đã lưu được ưu tiên hơn `KIRO_API_KEY`; `--trust-tools` hoặc `--trust-all-tools` vì không có người duyệt | **Cao**: đây là cách tôi và agent khác được gọi | Trung bình (script test, review tự động) | **Chạy headless cục bộ mặc định là V2**, trừ vài ngoại lệ; luôn ghi `--v3` rõ. API key chỉ cho Pro/Pro+/Pro Max/Power |
| **`/goal`** ([trang](https://kiro.dev/docs/cli/chat/goal.md)) | Vòng lặp tự trị với kiểm chứng; mặc định 5 vòng, `--max N` | Thấp | Trung bình: refactor, sửa lỗi có tiêu chí "test xanh" | Tiêu chí mơ hồ làm lặp lâu hơn → tốn credits |
| **Memory, checkpoints/rewind, Kiroignore, compaction** | Có trong mục lục tài liệu; tôi chưa đọc nội dung các trang này | CHƯA RÕ | CHƯA RÕ | Không đánh giá |

---

## 3. Không nhồi tính năng: cái gì tạo giá trị thật, cái gì chỉ để trang trí

Các tính năng Kiro chỉ đáng dùng khi chúng làm một trong bốn việc: quyết định tốt hơn, an toàn được cưỡng chế, bằng chứng tái lập được, hoặc phối hợp giữa agent. Còn lại là trang trí.

### 3.1 Có giá trị thật

1. **Requirements EARS + Analyze Requirements trước design** (quyết định tốt hơn). Một lần phân tích vài phút bắt mâu thuẫn trước khi tốn credits viết code. Để lại tệp `requirements.md` có lịch sử sửa. Giữ số tiêu chí nhỏ (khoảng 10–15) và chỉ phủ phần demo cần.
2. **Spec → test có truy vết** (bằng chứng tái lập). Mỗi tiêu chí trỏ tới một test; chạy được ngay trong repo. Một bài dự thi 2026 báo "criteria 47 | proven 47" bằng harness ánh xạ ([bài này](https://dev.to/richard_chua_a60c48a2ea11/i-built-an-ai-courtroom-where-four-monsters-argue-with-each-other-built-with-kiro-for-the-4h59), tự khai). Cách làm tương tự rẻ và dễ kiểm chứng nhưng chỉ đáng làm cho lõi logic.
3. **Permissions + hook PreToolUse chặn** (an toàn cưỡng chế). Ghi chỉ trong thư mục dự án, chặn lệnh phá hủy. Khác với steering là chỉ nhắc nhở, đây là thứ chặn thật.
4. **Hook ghi sự kiện tool** (bằng chứng). Nhật ký append-only những gì agent thực sự chạm vào, để kiểm bằng artifact thay vì lời kể của agent. Bản tóm tắt AWS 1/11 nhấn mạnh đúng điểm này ("Check the artifact, not the agent's account of it"), đó là quan điểm của người viết bản tin, không phải tiêu chí chấm.
5. **Agent reviewer chỉ đọc, phiên riêng** (phối hợp và kiểm tra độc lập). Đọc `git diff` thực, không đọc báo cáo tự đánh giá của agent viết code. Task Runner của Crew làm đúng cơ chế này; có thể làm tương đương bằng custom agent thường mà không cần Crew.
6. **Steering về kỷ luật bằng chứng**: không khẳng định tính năng chưa kiểm, không thay test để xanh. Chi phí gần bằng 0.
7. **Property-based test cho lõi xác định** nếu có lõi như vậy. Ví dụ từ bài dự thi: một bài báo PBT bắt được điểm số thay đổi theo thứ tự đầu vào ([NecroKit, qua AWS](https://builder.aws.com/content/3LWfIgHmjUGOCCYX7sZXC0DJSn6/kiro-weekly-reading-list-1st-november-2026)). Chỉ là ví dụ, không phải đảm bảo.

### 3.2 Chỉ là trang trí (trừ khi sản phẩm thực sự cần)

- **Powers tự tạo** cho dự án 5 ngày. Bạn phải bảo trì thêm `plugin.json`, kích hoạt theo từ khóa, mà không ai chấm.
- **Crew Bots/Crewmates** (cần bật Feature Previews) cho dự án xây trong 5 ngày: thêm một lớp cần demo mà không đổi sản phẩm.
- **Nhiều MCP server không liên quan sản phẩm** chỉ để "tăng phạm vi bề mặt Kiro". Mỗi MCP stdio là một tiến trình chạy trên máy người clone repo.
- **Workflow 10 bước, nhiều agent đóng vai** (nhà đầu tư, zombie, giáo sư...) mà đầu ra không đổi quyết định nào. Tốn credits nhân với số session.
- **ACP, cloud sessions, multi-instance, voice, Mobile** nếu không phục vụ yêu cầu nào của sản phẩm.
- **Hook định dạng code khi lưu**: hợp lệ nhưng chẳng chứng minh được gì về vai trò của Kiro.
- **Dựng lại spec sau khi code xong để trông gọn.** Một bài Crew tự khai: "The .kiro/specs requirements, design and tasks were reconstructed afterwards from the pull-request history" và "I did not use hooks, powers or Kiro's spec workflow" ([Ghost Foreman](https://dev.to/sw_d22bda9c33c1dd3f0e/ghost-foreman-your-agents-work-you-have-a-life-built-with-kiro-for-kiroween-2026-35p0)). Việc công khai là trung thực, nhưng giám khảo có thể không coi đó là dùng Kiro sâu (SUY LUẬN, chưa biết phản ứng thật).

### 3.3 Mâu thuẫn cần xử lý có chủ đích

Giám khảo Dustin Ellis muốn thấy phạm vi nhiều bề mặt Kiro; giám khảo Sergio Rodriguez Inclan thích giải pháp đơn giản. Cách thận trọng: **dùng ít bề mặt nhưng mỗi bề mặt có artifact kiểm chứng được.** Mức tối thiểu đề xuất cho bài này: **specs + steering + hooks** (ba thứ giám khảo thứ nhất nêu đích danh) + **đúng một** trong {custom agent reviewer, MCP server của chính sản phẩm, Crew app} và chỉ khi sản phẩm cần. Đây là SUY LUẬN, không phải quy tắc chấm.

---

## 4. Kế hoạch cụ thể

Mốc thời gian (giờ Việt Nam): hôm nay 29/11; xin credits trước 02/12 03:00; nộp trước 05/12 05:00. Tôi đề xuất **đóng băng mã lúc 12:00 ngày 04/12 và nộp trước 24:00 ngày 04/12** để còn đệm cho video và lỗi Devpost (SUY LUẬN).

### 4a. Giai đoạn nghiên cứu (hôm nay đến khi chốt ý tưởng)

1. **Chốt luật bằng trình duyệt** (mục 1.3). Đây là việc chặn nhiều nhất vì tôi không tải được Devpost.
2. **Kiểm tra gói và quyền hôm nay**, vì ba tính năng phụ thuộc: kiểm `kiro-cli whoami`, vào https://app.kiro.dev xem mục **API Keys** và Kiro Web có mở không. Đó là cách duy nhất để biết 4.000 credits thưởng có mở các tính năng Pro+ không (CHƯA RÕ). Hành động trả phí (nâng cấp gói) là quyết định của người dùng; tài liệu thanh toán ghi từ 1/11/2026 lần nâng cấp đầu từ Free được miễn phí phần còn lại của tháng và có thêm 500 credits thử nghiệm, nhưng hạ gói có hiệu lực tháng sau ([billing](https://kiro.dev/docs/billing.md)). Tôi **không** khuyến nghị tự nâng cấp.
3. **Smoke test headless một lần** (coordinator chạy, tôi không có shell): `kiro-cli chat --v3 --no-interactive --trust-tools=read_file,grep_search "liệt kê tệp trong RUN/k0"`; xác nhận đang V3 qua dòng chào "Welcome to Kiro CLI V3", và xác nhận bị từ chối khi yêu cầu ghi ngoài phạm vi.
4. **Phân vai Kiro trong nghiên cứu**: chỉ dùng Kiro cho (a) câu hỏi về chính Kiro (sub-agent introspect), (b) bước **đối chiếu độc lập**: một phiên mới, mô hình rẻ, đọc báo cáo của agent khác và trích từng khẳng định kèm URL để kiểm tra có nguồn hay không. Không dùng Kiro thay vai các agent khác.
5. **Cổng "Kiro-fit" cho từng ứng viên ý tưởng** (SUY LUẬN, 5 câu trả lời Có/Không + một câu): (i) có lõi logic xác định để làm property test; (ii) demo 3 phút có chạy end-to-end không cần cấu hình; (iii) có phần nào hợp custom agent/MCP/Crew **thật sự**; (iv) có ràng buộc an toàn đáng cưỡng chế bằng permissions/hook (ví dụ chỉ đọc dữ liệu người dùng); (v) Kiro có thể làm lộ ra điều bất ngờ nào cần ghi lại. Ý tưởng không trả lời được (ii) thì không qua. Không thêm tính năng Kiro để cứu một ý tưởng đã trượt cổng khác (đúng với `AGENTS.md` của workspace).
6. **Kiểm trùng thư viện dự án 2026** và ý tưởng Resurrection tương tự bằng trình duyệt (Devpost chặn công cụ). Đã thấy các dự án 2026 cho thấy cách tiếp cận cạnh tranh: Signal Box (Resurrection + Best Startup + Best Demo, hồi sinh khóa liên động đường sắt 1856 làm tháp điều khiển cho agent AI, [Devpost](https://devpost.com/software/kiroween-signal-box)) và Zonked (Resurrection, "Kiro Crew companion", [Devpost](https://devpost.com/software/zonked), chỉ thấy đoạn trích tìm kiếm). Chúng là dữ liệu từ bên thứ ba chưa kiểm chứng.

### 4b. Giai đoạn build (30/11 → 04/12)

| Ngày | Việc | Bằng chứng giữ lại |
|---|---|---|
| 30/11 | Tạo **repo mới công khai**, giấy phép nguồn mở (OSI). Chưa có mã trước 30/10 hay nếu có phải khai. Tạo `.kiro/steering/{product,tech,structure}.md` + một tệp steering "kỷ luật bằng chứng". Viết `requirements.md` (EARS, 10–15 tiêu chí) → chạy Analyze Requirements → `design.md` → `tasks.md`. Commit **trước** khi viết mã | Lịch sử git cho thấy spec có trước mã; các câu hỏi Analyze Requirements đã giải |
| 30/11 | Đo chi phí: ghi số credits trước/sau một lần chạy spec đại diện, để ngoại suy ngân sách | Ảnh chụp bộ đếm credits |
| 01–03/12 | Thực thi `tasks.md` bằng Kiro (`/spec run`). Bật hook: (1) chạy test khi agent dừng; (2) ghi sự kiện PostToolUse; (3) PreToolUse chặn ghi ngoài repo. **Tự kiểm tra từng hook một lần và ghi lại bằng chứng nó chạy.** Tùy chọn một agent reviewer chỉ đọc chạy trên `git diff` | Log hook; commit nhỏ theo tác vụ |
| 03/12 | Quay demo < 3 phút, trọng tâm sản phẩm; 15–20 giây cho cảnh "spec → tác vụ → hook chạy". Hoàn thiện README | Video, README |
| 04/12 | Đóng băng 12:00 VN. Viết `KIRO_USAGE.md`, blog công khai (giải bonus), điền Devpost, **nộp trước 24:00** | Bài nộp |

**Chọn mô hình để tiết kiệm credits** (ĐÃ XÁC MINH hệ số từ [available models](https://kiro.dev/docs/models/available-models.md), 29/11):

| Mô hình | Hệ số credits | Ghi chú |
|---|---|---|
| Claude Haiku 5.5 | 0,06x (≤100K token; 0,3x nếu vượt) | Cho việc cơ học: trích xuất, đối chiếu nguồn, test đơn giản |
| Qwen3 Coder Next | 0,05x | Open-weight, Experimental |
| GPT-5.6 Luna | 0,6x (≤272K) | |
| **Claude Sonnet 5.5** (tôi) | 1,3x | Mô hình mặc định cho việc có phạm vi rõ; nhanh hơn 30% theo Anthropic |
| Claude Opus 5.5 | 2,0x | Design, review kiến trúc |
| GPT-5.6 Terra / Sol | 2,2x / 4,4x | |
| Claude Fable 5.1 | 6x | Chỉ cho việc thật sự khó |
| Fable 5.2, GPT 6 Luna, GPT 6.2 Astra | 6x, 0,2x, 7,2x | Preview/Experimental, dành cho Enterprise và **loại khỏi bồi thường đầu ra**; tránh |

Hệ số là tỉ lệ tương đối, **không đổi trực tiếp ra số tác vụ**. Tài liệu nói credits tính theo phân số mỗi yêu cầu. Số liệu duy nhất tôi có về chi phí tuyệt đối là một báo cáo tự khai: một dự án nhỏ dùng 43,13 credits tổng cộng trên gói Free, mô hình không rõ ([VCR Party Host qua AWS](https://builder.aws.com/content/3LWfIgHmjUGOCCYX7sZXC0DJSn6/kiro-weekly-reading-list-1st-november-2026)). Không dựa vào con số đó.

### 4c. Bằng chứng nộp bài để giám khảo kiểm chứng vai trò của Kiro

Đưa vào repo (SUY LUẬN về cái giám khảo xem, trừ yêu cầu `/.kiro` ở gốc là XÁC MINH GIÁN TIẾP):

1. `/.kiro/` ở gốc, commit đầy đủ: `specs/`, `steering/`, `hooks/`, `agents/` (nếu có). Không commit token, dữ liệu cá nhân, `~/.kiro` riêng.
2. `KIRO_USAGE.md` với bảng: tính năng → đường dẫn artifact → quyết định nó đã thay đổi. Chỉ ghi tính năng **thật sự dùng**, và ghi rõ phần soạn ngoài Kiro (tiền lệ trung thực: [Seance Relay Chat](https://builder.aws.com/content/3LWfIgHmjUGOCCYX7sZXC0DJSn6/kiro-weekly-reading-list-1st-november-2026) nêu rõ steering, specs, hooks soạn ngoài Kiro và một hook chưa từng thấy chạy).
3. `.kiro/evidence/` chứa nhật ký hook (JSONL), **đã lọc dữ liệu nhạy cảm** (prompt có thể chứa thông tin riêng). Phác thảo hook ghi log, **CHƯA KIỂM THỬ**, tên trường STDIN chưa xác minh: `{"version":"v1","hooks":[{"name":"evidence-log","trigger":"PostToolUse","matcher":"*","action":{"type":"command","command":"cat >> .kiro/evidence/tool-events.jsonl"}}]}`.
4. Một ví dụ cụ thể về "điều bất ngờ do Kiro tạo ra": ghi lại **chỉ khi thật sự xảy ra** (câu hỏi Analyze Requirements bắt mâu thuẫn, phản ví dụ PBT sau khi co, kiểm thử hook chặn). Giám khảo thứ nhất coi đó là điểm cộng theo ý kiến cá nhân. Không dàn dựng.
5. Lịch sử commit cho thấy spec trước mã. Ảnh chụp bộ đếm credits ở vài mốc.
6. Video: nêu vấn đề, demo chạy, 15–20 giây cho cảnh Kiro. Trình bày đúng thiết bị đích.
7. **An toàn khi giám khảo clone repo:** hook ở `.kiro/` và MCP stdio ở workspace chạy lệnh trên máy người clone sau bước "Trust this workspace?" ([Vitor Hansen qua AWS](https://builder.aws.com/content/3LWfIgHmjUGOCCYX7sZXC0DJSn6/kiro-weekly-reading-list-1st-november-2026)). Giữ hook vô hại (không mạng, không xóa), liệt kê chúng trong README, tránh MCP stdio không cần thiết.

### 4d. Rủi ro

| Rủi ro | Chi tiết | Nhãn |
|---|---|---|
| Đốt credits | Hệ số 0,05x đến 7,2x. Sub-agent, Workflows, Task Runner nhân số session: Task Runner cho phép tối đa 3 lần thử lại và 2 lần lập kế hoạch lại, mỗi bước có thêm một phiên reviewer ([task-runner](https://kiro.dev/docs/crew/features/task-runner.md)), nên một bước hỏng có thể tốn nhiều session (SUY LUẬN). GPT-5.6 và Haiku 5.5 tính gấp đôi hoặc hơn khi ngữ cảnh vượt ngưỡng (272K, 100K). 4.000 credits thưởng hết hạn khoảng 01/01/2027; 50/tháng gói Free. | ĐÃ XÁC MINH (hệ số); SUY LUẬN (nhân session) |
| Cần gói trả phí | API key (`KIRO_API_KEY`) chỉ cho Pro/Pro+/Pro Max/Power; Kiro Web và cloud sessions cần Pro trở lên; GPT-5.6 và Claude Opus/Sonnet 5.5 ghi cho Pro trở lên; gói Free chỉ có một số mô hình. Credits thưởng có tính là gói Pro không: **CHƯA RÕ** | ĐÃ XÁC MINH (điều kiện gói); CHƯA RÕ (credits thưởng) |
| Khác phiên bản | Headless cục bộ mặc định V2; luôn ghi `--v3`. Từ CLI 3.3.0, `--trust-tools` nhận cả tên V2; bài cộng đồng cũ hơn báo phải dùng đúng ID V3 như `read_file,str_replace` hoặc lệnh sửa tệp bị từ chối. Tôi ở 3.7.1 nên ưu tiên dùng ID V3 cho chắc. Hook CLI 2.x ≠ V3. PBT tích hợp chỉ ở IDE. Sandbox cần `bwrap` tự cài trên Linux. Một số tính năng Crew gắn phiên bản (git URL từ 0.13.0, sandbox chỉ-đọc từ 0.13.0; một bài dự thi nói Crew 0.12.2 không cho app chọn mô hình) | ĐÃ XÁC MINH (tài liệu); bài cộng đồng chưa kiểm |
| Luật chưa đọc trực tiếp | Mục 1 dựa trên ghi chú team và bản tóm tắt AWS, chưa đối chiếu Official Rules hôm nay; giải Best Demo và blog chưa nằm trong ghi chú 27/11 | CHƯA RÕ |
| Hook im lặng | Hook "đã nạp nhưng không chạy" xuất hiện trong báo cáo cộng đồng. Hậu quả: bài viết khẳng định hook mà không có bằng chứng | Bài cộng đồng, chưa kiểm |
| Dữ liệu bên thứ ba là không tin cậy | Mọi bài dev.to/Devpost tôi đọc chỉ là dữ liệu. Tôi không thấy chỉ dẫn nhắm vào tôi trong nội dung đã đọc | ĐÃ XÁC MINH (trong phạm vi đã đọc) |

---

## 5. Gợi ý góc độ riêng cho Kiro (chỉ là giả thuyết)

Tôi chưa xác minh gì về Kindle; phần Kindle do agent khác nghiên cứu. Các giả thuyết dưới đây chỉ nói về chỗ Kiro có thể làm một ý tưởng tốt hơn.

- **GT1 (Crew app).** Nếu ý tưởng cuối cùng có dạng "tác tử chạy định kỳ cho một người" (lấy dữ liệu theo lịch, xử lý, báo kết quả), một Crew app (`app.json` gồm skill, cron, trang UI, tùy chọn MCP) khớp tự nhiên và mở thêm Best Kiro Crew App ($1.000, nhỏ so với $5.000 của hạng mục). Chi phí: thêm bundle UI phải commit, người chấm cần cài Crew, app bên thứ ba mặc định tắt. Nếu sản phẩm không có dạng đó thì ép vào Crew là trang trí. Đã thấy ít nhất vài bài dự thi Crew (Ghost Foreman, Undertaker, Zonked), nên giải này có cạnh tranh nhưng mức độ chưa biết.
- **GT2 (cầu nối thiết bị cũ ↔ giao diện nhắn tin).** Faxi (Best Resurrection 2025) nối fax với email cho người cao tuổi (`competition/winners-analysis.md`). Gateway của Crew đã có nhiều kênh nhắn tin. Một sản phẩm "giao diện cũ ↔ agent hiện đại" có thể dùng Crew làm xương sống. Không có bằng chứng rằng mẫu này thắng lần nữa, và phải tránh bản sao Faxi. Mức giả thuyết thuần túy.
- **GT3 (kỷ luật bằng chứng làm sản phẩm).** Bản tin AWS và nhiều bài dự thi đang nhấn mạnh "kiểm artifact, không tin lời kể của agent". Một sản phẩm có đầu ra tự chứng minh được (nguồn, phép tính, test) hợp với cả tiêu chí Technological Implementation lẫn phát hiện "bất ngờ". Nhưng Signal Box đã chiếm một biến thể (an toàn cho agent bằng khóa liên động), nên cần kiểm trùng.
- **GT4 (Best Startup Project).** Giải $10.000 cần mô hình kinh doanh rõ; Signal Box tự khai đã nhắm nó cùng Resurrection. Chỉ cân nhắc nếu ý tưởng có người dùng trả tiền hợp lý và mọi thành viên không bắt buộc là sinh viên.
- **Best Ghost of Kiroween Past** ($2.000) dành cho người đăng ký 2025. Cần hỏi từng thành viên có đăng ký 2025 không. CHƯA RÕ.

---

## failures

- **Devpost bị chặn.** `web_fetch` trả HTTP 403 cho `https://kiroween.devpost.com/rules`, `/` , `/details/credit-info` và `https://devpost.com/software/zonked`, `.../specterspec-kiroween-auditor`. Hệ quả: không có trích dẫn nguyên văn từ Official Rules hôm nay. Chỉ có hai đoạn tiếng Anh nguyên văn từ trang chủ (qua đoạn trích tìm kiếm) và từ AWS Builder Center; phần còn lại tiếng Việt lấy từ ghi chú team.
- **Công cụ tìm kiếm trả về đoạn trích Devpost nhưng không có điều khoản nào về tiêu chí Best Kiro Crew App, Best Startup 2026, hay cách chấm Kiro.** Không có câu trả lời cho các điểm này, đã đánh dấu CHƯA RÕ.
- **Bản sao tài liệu Kiro của coordinator không tìm được theo tên đoán** (`kiro-docs/billing.md`, `specs.md` báo ENOENT). Tôi tải tài liệu từ kiro.dev trực tiếp (29/11); có thể khác bản coordinator đã lưu nếu tài liệu đổi.
- **`llms.txt` đọc hai lần** (lần đầu bị cắt ở giới hạn 30.000 ký tự, đọc tiếp từ dòng 208), nên mục lục đầy đủ.
- **Phần lớn trang tài liệu chỉ đọc đoạn đầu (8.192 ký tự)**: specs, steering, hooks, hook types, subagents, headless, permissions, sandbox, workflows, cloud sessions, custom agent config, skills, Crew apps, Crew security. Đọc đủ: billing, available models, agent harness, authentication (phần API key), task runner, agent backends, publishing, build-first-app, powers, goal, Crew quick start, Crew bots, correctness, analyze-requirements, ACP. Chưa đọc: MCP (cấu hình, usage, bảo mật), memory, compaction, checkpoints, kiroignore, Crew cron/memory/knowledge/workflows, Crew apps manifest và SDK, `custom-agents/creating`, `hooks/actions`, `hooks/best-practices`.
- **Không có shell** nên không chạy `kiro-cli`, không đọc được cấu hình agent của chính tôi, không biết số credits còn lại. Việc "giới hạn ghi trong RUN/k0" được cưỡng chế bằng permissions là suy luận từ đề bài.
- **Không đo được chi phí credits thực tế.** Hệ số là từ tài liệu; số tác vụ ngoại suy được chưa có.
- **Không xác minh được** liệu 4.000 credits thưởng có mở API key, Kiro Web, cloud sessions hay không.
- **Chưa thử** bất kỳ cấu hình hook, agent, permissions nào. Mã mẫu hook ở mục 4c là phác thảo chưa chạy.
- **Chưa kiểm tra phía Kindle**, vì ngoài phạm vi của k0.
