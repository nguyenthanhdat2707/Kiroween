# Main technology requirement: Kiro usage (Devpost field)

English text is for pasting into Devpost. The Vietnamese translation follows. All numbers come from files in this repository (see the evidence line at the end).

## English (paste this)

```
Unbound was built with Kiro CLI (kiro-cli 3.7.1, headless, Claude Sonnet 5.5 for hard work and Claude Haiku 5.5 for reviews) as its specification, review and test backbone. Every item below ran and left files in the repository.

1. SPEC MODE (.kiro/specs/vocal-joystick, .kiro/specs/demo-video)
What it does here: Kiro spec mode (requirements-first workflow) wrote the EARS requirements, a design with numbered correctness properties tagged "Validates: R..", and the task plan.
How we used it: 10 spec-mode runs (the draft and first revision, then 8 logged in runs.jsonl). The first draft had 12 requirements, 38 properties, 12 tasks. After a Kiro review and a debate it grew to 45 properties and 14 tasks. When our own live test showed voice-only steering made our throat hoarse in about five minutes, spec mode was re-run three times on 30 Nov to pivot the design to head, eye and voice control. The spec now has 25 requirements, 59 correctness properties and 22 tasks (requirements 77 KB, design 96 KB, tasks 52 KB). A second spec holds the requirements for the demo video.
Value: we could change direction several times in the first two days and keep every requirement traceable to a test.

2. STEERING (.kiro/steering, 5 files)
product.md, tech.md and structure.md load always; evidence.md loads automatically; privacy.md loads only when files under apps/ or packages/ are touched.
Problem solved: several agents worked at once and each needed the same rules. structure.md is an ownership matrix (implementers never edit tests; the test builder never edits src). privacy.md says audio and camera data never leave the browser. evidence.md says every number must cite a source and "done" means the gate ran.
Value: tests, not the author, certify the code, and the numbers in this submission cite files.

3. CUSTOM AGENTS (.kiro/agents, 33 JSON files; at least 20 have recorded runs)
Each agent sets a model, a prompt, a tool list, includeMcpJson: false and permission rules. They deny reading credential paths (~/.ssh, ~/.aws, ~/.kiro, .env files, keys), allow writes only to the folders the agent owns, and allow only listed shell commands.
- vj-test-builder: the only agent allowed to write tests. 36 of our 56 recorded headless Kiro runs.
- vj-spec-review, vj-arch-review, vj-code-review: read-only reviewers that return block / concern / nit findings as JSON.
- vj-debate-a11y and vj-debate-judge (debate seats), vj-product-a11y and vj-product-judge (product critique), vj-h4-builder (throw-away bench we used for live tests), vj-research-verify, and evidence-auditor-k2 with two sub-agents on different models.
Value: a reviewer could not change code, the test builder could not touch src, and no agent could read secrets.

4. HOOKS (.kiro/hooks, 3 files)
SessionStart and Stop append one record per session to docs/evidence/kiro-ledger.jsonl. SubagentStop runs fast tests after a Kiro sub-agent finishes. PostFileSave runs a TypeScript check after Kiro edits a .ts file.
We probed 14 candidate trigger names on the CLI; 7 fire, and we use four of them.
Evidence: the ledger holds 423 events (143 SessionStart, 243 Stop, 37 SubagentStop) across 153 sessions from 29 Nov to 4 Dec. The typecheck hook is configured but leaves no log, so we cannot show it firing.
Value: an audit trail of Kiro use that this write-up can cite.

5. PROPERTY-BASED TESTING
Kiro spec mode derives correctness properties from the requirements; in a first spike it produced 20 from a scratch spec in the CLI. For Unbound, the test builder turned them into fast-check tests with fixed seeds (for example 20261129). 85 test files use fast-check, 54 test files carry "Validates: R.." tags, and 29 distinct property numbers are cited in tests.
Value: requirement-to-test traceability. Not used: Kiro's built-in tasks.meta.json property-test result tracking, which we only saw in the spike.

6. KIRO CODE REVIEW IN OUR QUALITY GATE (scripts/gate.sh)
The gate checks that changed files stay inside the task's Owns list, that paired tests exist, typecheck, tests and a browser run, then calls kiro-cli with the vj-code-review agent. Verdicts are in docs/evidence/gates (36 files) and docs/evidence/reviews (9 reviews: 5 block, 4 pass).
Real catches:
- Task 4.2 review blocked a bug the tests missed: the fusion factory never received the mouth profile, so every "ah" would be rejected as "no mouth". The tests covered only the inner function. We fixed it and added a factory-level test.
- Spec reviews blocked three drafts. Among the findings: thresholds with no source, requirements that could pass on a proxy, tasks calling functions the design never defined, two contradictory Fitts-law formulas, and a test-only hook leaking into the Day-2 slice.
- The architecture review blocked our architecture document twice (9 findings, then 15), including a frame type with no receipt timestamp that would have hidden most DSP processing time.
- A cheap Haiku reviewer was enough: in the spike it found real defects in a design at a small fraction of Sonnet's cost.

NOT USED: MCP servers and Powers (our agents set includeMcpJson: false and the workspace has no MCP config), and the Kiro IDE (everything ran on the CLI).

LIMITS: of 36 gate runs only 1 ended READY; later features shipped through live testing, typecheck and unit tests. Spec mode missed our size target every time (120 to 144 KB against 90 KB). In the last two days the Telegram sender, Excalidraw export and voice command were written in a Kiro CLI session, with vj-test-builder writing their tests.

Evidence: .kiro/ (agents, hooks, specs, steering), docs/evidence/ (runs.jsonl, kiro-ledger.jsonl, gates, reviews), docs/spec-debate/, docs/submission/KIRO-USAGE.md.
```

## Tiếng Việt (bản dịch)

```
Unbound được xây dựng bằng Kiro CLI (kiro-cli 3.7.1, chạy không giao diện, Claude Sonnet 5.5 cho việc khó và Claude Haiku 5.5 cho review) làm xương sống cho đặc tả, review và kiểm thử. Mọi mục dưới đây đều đã chạy thật và để lại file trong repo.

1. SPEC MODE (.kiro/specs/vocal-joystick, .kiro/specs/demo-video)
Làm gì: Kiro spec mode (quy trình requirements-first) viết yêu cầu theo EARS, bản thiết kế với các thuộc tính đúng đắn có đánh số và gắn thẻ "Validates: R..", và kế hoạch task.
Cách dùng: 10 lần chạy spec mode (bản nháp và lần sửa đầu, cộng 8 lần ghi trong runs.jsonl). Bản nháp đầu có 12 yêu cầu, 38 thuộc tính, 12 task. Sau review của Kiro và buổi debate, bản này lên 45 thuộc tính và 14 task. Khi test thật của chúng tôi cho thấy lái bằng giọng nói làm khàn cổ sau khoảng 5 phút, spec mode được chạy lại ba lần trong ngày 30/11 để đổi thiết kế sang điều khiển bằng đầu, mắt và giọng. Spec hiện có 25 yêu cầu, 59 thuộc tính đúng đắn và 22 task (yêu cầu 77 KB, thiết kế 96 KB, task 52 KB). Một spec thứ hai chứa yêu cầu cho video demo.
Giá trị: đổi hướng nhiều lần trong hai ngày đầu mà vẫn truy được từng yêu cầu tới test.

2. STEERING (.kiro/steering, 5 file)
product.md, tech.md và structure.md luôn được nạp; evidence.md được nạp tự động; privacy.md chỉ nạp khi chạm vào file trong apps/ hoặc packages/.
Vấn đề giải quyết: nhiều agent chạy cùng lúc và cần chung một bộ luật. structure.md là bảng phân quyền (người viết code không sửa test; agent test không sửa src). privacy.md quy định âm thanh và camera không rời trình duyệt. evidence.md quy định mọi con số phải trích nguồn và "xong" nghĩa là gate đã chạy.
Giá trị: test chứ không phải tác giả mới xác nhận code, và các con số trong bài nộp đều trích dẫn file.

3. CUSTOM AGENT (.kiro/agents, 33 file JSON; ít nhất 20 có lần chạy được ghi lại)
Mỗi agent khai báo model, prompt, danh sách công cụ, includeMcpJson: false và quy tắc quyền. Chúng cấm đọc đường dẫn chứa thông tin xác thực (~/.ssh, ~/.aws, ~/.kiro, file .env, khóa), chỉ cho ghi vào thư mục agent đó sở hữu, và chỉ cho chạy các lệnh shell trong danh sách.
- vj-test-builder: agent duy nhất được phép viết test. 36 trong 56 lần chạy Kiro không giao diện được ghi lại.
- vj-spec-review, vj-arch-review, vj-code-review: reviewer chỉ đọc, trả về phát hiện block / concern / nit dạng JSON.
- vj-debate-a11y và vj-debate-judge (ghế debate), vj-product-a11y và vj-product-judge (phản biện sản phẩm), vj-h4-builder (bench dùng một lần cho test thật), vj-research-verify, và evidence-auditor-k2 cùng hai sub-agent chạy trên model khác nhau.
Giá trị: reviewer không sửa được code, agent test không chạm được src, và không agent nào đọc được bí mật.

4. HOOK (.kiro/hooks, 3 file)
SessionStart và Stop ghi một bản ghi cho mỗi phiên vào docs/evidence/kiro-ledger.jsonl. SubagentStop chạy test nhanh sau khi một sub-agent của Kiro kết thúc. PostFileSave chạy kiểm tra TypeScript sau khi Kiro sửa file .ts.
Chúng tôi đã thử 14 tên trigger trên CLI; 7 tên chạy được và chúng tôi dùng bốn tên.
Bằng chứng: ledger có 423 sự kiện (143 SessionStart, 243 Stop, 37 SubagentStop) trong 153 phiên, từ 29/11 đến 4/12. Hook typecheck đã cấu hình nhưng không để lại log, nên chúng tôi không chứng minh được nó đã chạy.
Giá trị: một dấu vết kiểm toán việc dùng Kiro mà bài này trích dẫn được.

5. KIỂM THỬ DỰA TRÊN THUỘC TÍNH (PBT)
Kiro spec mode suy ra thuộc tính đúng đắn từ yêu cầu; ở lần thử đầu nó tạo 20 thuộc tính từ một spec thử trên CLI. Với Unbound, agent test chuyển chúng thành test fast-check với seed cố định (ví dụ 20261129). 85 file test dùng fast-check, 54 file test có thẻ "Validates: R..", và 29 số thuộc tính khác nhau được trích trong test.
Giá trị: truy vết từ yêu cầu đến test. Không dùng: tính năng ghi kết quả property test trong tasks.meta.json của Kiro, chúng tôi chỉ thấy nó ở lần thử đầu.

6. REVIEW CỦA KIRO TRONG GATE CHẤT LƯỢNG (scripts/gate.sh)
Gate kiểm tra file thay đổi nằm trong danh sách Owns của task, có test đi kèm, typecheck, test và chạy trình duyệt, rồi gọi kiro-cli với agent vj-code-review. Kết luận nằm ở docs/evidence/gates (36 file) và docs/evidence/reviews (9 bản review: 5 block, 4 pass).
Những lần bắt lỗi thật:
- Review task 4.2 chặn một lỗi mà test bỏ sót: nhà máy fusion không nhận hồ sơ miệng, nên mọi tiếng "ah" bị từ chối với lý do "không có miệng". Test chỉ phủ hàm bên trong. Chúng tôi đã sửa và thêm test cấp nhà máy.
- Review spec chặn ba bản nháp. Trong các phát hiện có: ngưỡng không có nguồn, yêu cầu có thể đạt bằng phép đo gián tiếp, task gọi hàm mà thiết kế chưa định nghĩa, hai công thức Fitts mâu thuẫn, và một hook chỉ dành cho test lọt vào lát Day-2.
- Review kiến trúc chặn tài liệu kiến trúc hai lần (9 phát hiện, rồi 15), trong đó có kiểu frame thiếu mốc thời gian nhận, sẽ che phần lớn thời gian xử lý DSP.
- Reviewer Haiku rẻ là đủ: ở lần thử đầu nó tìm ra lỗi thật trong một bản thiết kế với chi phí chỉ bằng một phần nhỏ của Sonnet.

KHÔNG DÙNG: MCP server và Powers (agent đặt includeMcpJson: false và workspace không có cấu hình MCP), và Kiro IDE (mọi thứ chạy trên CLI).

GIỚI HẠN: trong 36 lần chạy gate chỉ 1 lần READY; các tính năng sau đó đi qua test thật, typecheck và unit test. Spec mode luôn vượt mục tiêu dung lượng (120 đến 144 KB so với 90 KB). Hai ngày cuối, bộ gửi Telegram, xuất Excalidraw và lệnh giọng nói được viết trong một phiên Kiro CLI, còn vj-test-builder viết test cho chúng.

Bằng chứng: .kiro/ (agents, hooks, specs, steering), docs/evidence/ (runs.jsonl, kiro-ledger.jsonl, gates, reviews), docs/spec-debate/, docs/submission/KIRO-USAGE.md.
```
