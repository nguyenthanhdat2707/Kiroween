# Báo cáo kiểm soát Build Day 2 & Ghi chú để viết lại `AGENTS.md`

> Thời điểm ghi nhận: `2026-11-30 17:55 +07:00` · Nhánh hiện tại: `feat/day2-interaction` (HEAD `4ccee8f`, 103 file dirty trong working tree).

---

## 1. Trạng thái hiện tại: Có agent nào đang chạy ngầm không?

**Không có worker nào đang chủ động sửa code vào lúc này.** Trạng thái thực tế trên máy (kiểm tra qua `orca worktree ps`, `orca agent list`, `orca terminal read`):

| Tab / Session trong worktree `Kiroqeen` | Tool / Model | Trạng thái lúc 17:53 | Ghi chú kiểm soát |
|---|---|---|---|
| `Ghostbrush sub-tasks 9.1, 10.3` (`term_72f40b42...`) | Claude (`claude-sonnet-5.5`) | **Đứng yên (Usage limit)** | Đã làm xong phần code/test chính, đang kẹt ở `gate`. **Tự chạy lại lúc 19:30** nếu không hủy. |
| `Vocal-joystick tasks 12.1 and 12.2` (`term_fda2fa5c...`) | Claude (`claude-sonnet-5.5`) | **Đứng yên (Usage limit)** | Mới đọc prompt tiếp quản từ Codex thì hết quota. **Tự chạy lại lúc 19:30** nếu không hủy. |
| `Terminal 3` (`term_05017672...`) | Kiro CLI (`auto`) | **Idle** (chờ nhập) | Đang chờ ở dấu nhắc lệnh `›`. |
| Session Coordinator gốc (`run_4d0bf9cef011`) | Claude Code | **Đã đóng** | Không còn trong `orca agent list`; lịch sử task/inbox nằm trong Orca run `run_4d0bf9cef011`. |

### Lệnh lấy lại quyền kiểm soát ngay

Nếu anh **không muốn** 2 tab Claude tự chạy tiếp lúc 19:30 (hoặc muốn dừng sạch trước khi sửa `AGENTS.md`), bấm `Esc` trong 2 tab đó hoặc chạy:

```bash
orca orchestration worker-stop --run run_4d0bf9cef011 --dispatch ctx_75d9cf2b5391
orca orchestration worker-stop --run run_4d0bf9cef011 --dispatch ctx_8624002a67cf
```

Các lệnh đọc lại trạng thái điều phối trong Orca:

```bash
orca orchestration run-list
orca orchestration task-list --run run_4d0bf9cef011
orca orchestration worker-list --run run_4d0bf9cef011
orca orchestration inbox --run run_4d0bf9cef011 --limit 20
```

---

## 2. Hướng đi hiện tại của các agent vs hướng anh muốn

### Đã khớp về mặt thiết kế
Tài liệu [docs/spec-debate/DESIGN-sound-enrollment.md](../spec-debate/DESIGN-sound-enrollment.md) và Block 21 trong [.kiro/specs/vocal-joystick/tasks.md](../../.kiro/specs/vocal-joystick/tasks.md) **đã chuyển khỏi cơ chế chỉ dùng nguyên âm (`ah`/`ee`/`oo`)**:
- **Con trỏ bằng đầu (`Head_Pointer`):** giữ nguyên tuyệt đối (absolute mapping + One Euro + leash + máy trạng thái Clutch `Held`/`Reanchor`/`Rest` để khóa/mở khóa không bị giật).
- **Lệnh giọng nói bằng từ tự chọn (đa ngôn ngữ):**
  - Người dùng tự gõ từ cho 3 lệnh (`PLACE`, `CLUTCH`, `CANCEL`), ví dụ `"chọn"`, `"khóa"`, `"xóa"` hoặc `"select"`, `"lock"`, `"undo"`.
  - **Học & kiểm tra tính nhất quán (Enrollment):** thu 5 lần nói (`ENROLL_TAKES = 5`, độ dài `120–700 ms`), trích xuất chuỗi MFCC `c1–c12` (chuẩn hóa trung bình phổ từng lần — CMN), so khớp chuỗi bằng **DTW (Dynamic Time Warping, Sakoe–Chiba band 20%)** trong `packages/vj-dsp/src/{dtw,enrollment,templateMatcher}.ts`.
  - Nếu lần nói mới khác các lần trước → báo `inconsistent-take`, bắt nói lại (tối đa 3 lần thử lại, không đạt thì đổi từ khác).
  - Sau 3 lệnh → chạy `checkDistinctness` (chặn nếu 2 từ quá giống nhau) → vào vòng **Verification** (9 prompt, đạt khi ≥ 8/9 đúng và 0 nhầm lệnh) trước khi mở Voice Studio.
  - Đường Gaussian cũ chỉ còn làm fallback cho Profile schema v2.

### Đánh giá kỹ thuật thẳng thắn (điểm mạnh & điểm yếu thật)
1. **Điểm hợp lý:** Kết hợp Head tracking cho vị trí con trỏ + DTW trên chuỗi MFCC cho 3 từ lệnh ngắn vừa giải quyết vấn đề mỏi họng khi giữ nguyên âm (quan sát ở H1), vừa **không phụ thuộc ngôn ngữ**, chạy offline hoàn toàn (<1 ms, không cần model STT nặng hay gọi API).
2. **Khoảng trống triển khai hiện tại:**
   - Mới có tầng lõi DSP (`21.1`, `21.4`). Phần Web UI / Enrollment runner / Verification / nối pipeline (`21.2`, `21.3`, `21.5`, và `11.3`) **chưa được viết** (`apps/web/src/calibration/{enroll,verify,mouth,voiceRest}.ts`, `apps/web/src/ui/enroll.ts`, `apps/web/src/core/inputMode.ts` hiện chưa tồn tại).
3. **3 rủi ro kỹ thuật cần biết:**
   - **Test Enrollment hiện đang fail 4/59 tests** khi chạy `npx vitest run packages/vj-dsp/test/{dtw,enrollment,templateMatcher}.test.ts`:
     - Nguyên nhân trực tiếp trong output: `CONSTANTS.enroll.CONSIST_ABS = 0.8`, trong khi test mô phỏng các lần nói thực tế của cùng một từ cho khoảng cách DTW `~8.0` mỗi frame (`expected 0.8 to be greater than 8.00068...`). Nói cách khác, ngưỡng khởi tạo `0.8` nhỏ hơn ~10 lần so với độ biến thiên của fixture test.
   - **MFCC `c1–c12` bỏ qua cao độ (F0 / thanh điệu):** Với tiếng Việt, 2 từ chỉ khác dấu thanh (ví dụ `"chọn"` vs `"chơn"`, `"khóa"` vs `"khoa"`) có thể có khoảng cách MFCC gần nhau hơn kỳ vọng. UI nên gợi ý user chọn **từ đơn 1 âm tiết có phụ âm đầu/cuối khác hẳn nhau** (ví dụ `"chọn"`, `"khóa"`, `"hủy"`).
   - **Giới hạn `700 ms` và khoảng nghỉ giữa âm tiết:** DTW + segmenter (`END_CONFIRM_HOPS = 6` = 60 ms im lặng) hợp với **từ đơn 1 âm tiết**. Nếu user nói cụm 2 từ có ngắt hơi ở giữa (ví dụ `"bỏ chọn"`), segmenter có thể cắt làm 2 burst riêng.
   - **Chưa có dữ liệu giọng thật cho DTW:** toàn bộ ngưỡng `enroll` mới là giá trị giả định, chưa calibrate bằng micro thật của owner.

---

## 3. Toàn bộ danh sách các agent đã chạy ở làn sóng Day 2 (`run_4d0bf9cef011`)

> Lưu ý về con số "11 agent":
> - Ở **buổi trưa** (`run_6757633113be` & `run_62413843fb94`), coordinator từng gọi **đúng 11 agent nghiên cứu** (3 Claude + 2 agy Pro + 4 Kiro + 2 Codex) — đã xong.
> - Ở **làn sóng Build Day 2** trong `run_4d0bf9cef011` (~16:26–17:02), coordinator gọi **13 task/agent** dưới đây (cộng thêm 1 task `Conflict guard` khẩn cấp để cấm đụng vào `constants.ts` / `index.ts`):

| # | Task | Agent / Model | Prompt để đọc lại | Nhiệm vụ & Trạng thái ghi nhận trong Orca |
|---|---|---|---|---|
| 1 | `10.1, 11.1` | Codex | [spec-vision2.txt](prompts/spec-vision2.txt) | Viết máy trạng thái Clutch (`vj-vision/src/clutch.ts`) + bộ phân loại khẩu hình (`vj-vision/src/mouth.ts`). Đã viết code; `gate` fail (`NOT_READY`) → Orca ghi `failed`. Có proposal mở: [proposal-11.1.md](../spec-debate/proposal-11.1.md). |
| 2 | `10.2, 11.2` | Codex | [spec-fusion2.txt](prompts/spec-fusion2.txt) | Viết fusion cho `CLUTCH`/`CANCEL` (`vj-fusion/src/fusion.ts`) + Voice-Rest jaw detector (`vj-fusion/src/jaw.ts`). Đã viết code, gửi `worker_done` (64 fusion tests pass), nhưng `gate` fail → Orca ghi `failed`. |
| 3 | `12.1, 12.2` | Codex | [spec-dsp2.txt](prompts/spec-dsp2.txt) | Viết rain-proof voiced-run segmentation, noise floor ring, relative SFM (`vj-dsp/src/{gates,command,noiseFloor,calibration}.ts`), bỏ `SFM_VETO`. Dừng lỗi giữa chừng (hết quota Codex) → `blocked`. Có proposal mở: [proposal-12.1.md](../spec-debate/proposal-12.1.md). |
| 4 | `9.1, 10.3` | Claude (`sonnet-5.5`) | [spec-webcore2.txt](prompts/spec-webcore2.txt) | Viết history 2-stack (`draw/model/history.ts`) + command table & routing (`core/commandTable.ts`, `core/history.ts`, `core/session.ts`). Gate `10.3` đã pass typecheck, unit test (169 tests) và review (0 block); fail `scope` & `browser_harness`. **Đang pause chờ 19:30.** Có proposal mở: [proposal-10.3.md](../spec-debate/proposal-10.3.md). |
| 5 | `10.4, 13.1` | Claude | [spec-webui2.txt](prompts/spec-webui2.txt) | Viết toolbar, overlay, status dock, listen card (`ui/{toolbar,overlay,statusDock,listen}.ts`) + live heard/HUD (`hud/{heard,compute}.ts`). Orca ghi `completed`, nhưng gate `13.1` (`16:35`) vẫn `NOT_READY` (còn lỗi typecheck/scope/browser). |
| 6 | `14.1` | Kiro (`vj-test-builder`) | [kiro-tests-14-1.md](prompts/kiro-tests-14-1.md) | Viết test `history`, `commandTable`, `inputMode`. Orca ghi `completed` (`16:39`). |
| 7 | `14.2` | Kiro (`vj-test-builder`) | [kiro-tests-14-2.md](prompts/kiro-tests-14-2.md) | Viết test `clutch`, `mouth`, `jaw`. Orca ghi `completed` (`16:48`). |
| 8 | `14.3` | Kiro (`vj-test-builder`) | [kiro-tests-14-3.md](prompts/kiro-tests-14-3.md) | Viết test `segment`, `noiseFloor`, `sfm`, `teach`. Orca ghi `completed` (`16:49`). |
| 9 | `14.4` | Kiro (`vj-test-builder`) | [kiro-tests-14-4.md](prompts/kiro-tests-14-4.md) | Viết test `heard`, `hud` và Playwright `clutch.spec.ts`, `listen.spec.ts`. Orca ghi `completed` (`17:02`). |
| 10 | Spec A1 | Kiro (`spec`) | [AMEND-enrollment.md](../spec-debate/AMEND-enrollment.md) | Cập nhật `.kiro/specs/vocal-joystick/{requirements,design,tasks}.md` thêm Block 21 (Sound Enrollment). `completed` (`16:59`). |
| 11 | `21.1` | Codex | [spec-enroll-dsp.txt](prompts/spec-enroll-dsp.txt) | Viết mới `vj-dsp/src/{dtw,enrollment,templateMatcher}.ts`, export trong `index.ts`, thêm `CONSTANTS.enroll` vào `constants.ts`. Đã tạo xong file nhưng dừng lỗi không báo `worker_done` → `blocked`. |
| 12 | `21.4` | Kiro (`vj-test-builder`) | [kiro-tests-enroll.md](prompts/kiro-tests-enroll.md) | Viết test `vj-dsp/test/{dtw,enrollment,templateMatcher}.test.ts` song song với Codex `21.1`. `completed` (`16:52`). Hiện chạy thực tế: **55 pass / 4 fail**. |
| 13 | `12.1, 12.2` (tiếp) | Claude (`sonnet-5.5`) | [spec-dsp2-claude.txt](prompts/spec-dsp2-claude.txt) | Tiếp quản phần dở của Codex #3 (`gates.ts`, `command.ts`, `calibration.ts`, `noiseFloor.ts`, `constants.ts`). **Đang pause chờ 19:30** ngay sau khi bắt đầu. |

*(Toàn bộ log Kiro chi tiết hơn nằm ở [docs/evidence/runs.jsonl](../evidence/runs.jsonl) và [docs/BUILD-ROOM.md](../BUILD-ROOM.md).)*

---

## 4. Tại sao bị mất kiểm soát? (Các điểm cần sửa khi viết lại `AGENTS.md`)

Khi đối chiếu `AGENTS.md` hiện tại với thực tế vận hành ở `run_4d0bf9cef011`, có **6 vấn đề hệ thống** trực tiếp khiến owner khó kiểm soát và **25/25 báo cáo gate đều `NOT_READY`**:

1. **Luật trong `AGENTS.md` bị chính coordinator vi phạm (quá số agent song song):**
   - `AGENTS.md` ghi: *"Run at most 2 headless agents at the same time. Start another only when one has finished. Do not fan out '4 at once'."*
   - Thực tế ở cả Day 1 lẫn Day 2, coordinator đã thả **5–8 agent chạy cùng lúc** trong cùng 1 worktree → sinh xung đột file `constants.ts` / `index.ts` (phải phát sinh task `Conflict guard`), cạn quota Codex/Claude đồng loạt, và owner không theo kịp ai đang sửa gì.

2. **Chạy nhiều agent chung 1 working tree làm hỏng cơ chế `gate.sh` (`scope: fail`):**
   - [scripts/gate.sh](../../scripts/gate.sh) dùng `gate_scope.py` kiểm tra mọi file đang dirty trong git phải nằm trong `Owns:` của 1 sub-task.
   - Khi nhiều agent sửa cùng lúc trong 1 thư mục không commit xen kẽ, **mọi lần chạy `gate.sh` đều fail ở bước `scope`** dù code của task đó đúng. Kết quả là 25/25 gate JSON trong `docs/evidence/gates/` đều là `NOT_READY`, mất tác dụng "definition of done".
   - **Gợi ý cho `AGENTS.md` mới:** Hoặc (a) chỉ chạy **tối đa 1–2 worker tuần tự / khác worktree (`git worktree` hoặc `orca worktree`)**, xong task nào nghiệm thu + commit sạch task đó rồi mới mở wave tiếp; hoặc (b) không thả `impl` và `test-builder` cùng chạm 1 repo dirty cùng lúc.

3. **Viết `impl` và `test-builder` song song trên tính năng chưa chốt scale (`21.1` vs `21.4`):**
   - `21.1` (Codex) viết `CONSIST_ABS = 0.8` trong khi `21.4` (Kiro) tự sinh fixture có DTW distance `~8.0` vì chạy song song trước khi thống nhất ví dụ số liệu (contract calibration).
   - **Gợi ý cho `AGENTS.md` mới:** Khi có thuật toán/ngưỡng mới, bắt buộc chốt **1 fixture mẫu + đơn vị đo + expected distance** trước khi tách `impl` và `test-builder`.

4. **Chưa có bước "Owner Gate" rõ ràng giữa các wave / khi đổi spec:**
   - `AGENTS.md` hiện không ép coordinator **dừng xin duyệt một bảng danh sách ngắn (Ai — Làm file nào — Quota/Model nào — Hết bao lâu)** trước khi mở wave mới, nên khi coordinator đóng hoặc bị rate limit, owner chỉ thấy hàng loạt prompt và file dirty mà không biết điểm dừng.
   - **Gợi ý cho `AGENTS.md` mới:** Quy định rõ **Launch Plan Card** trước mỗi wave (chỉ tối đa N worker, phải ghi rõ điều kiện dừng, không tự động nhảy wave nếu gate của wave trước chưa `READY`, và khi hết quota phải báo owner thay vì tự ý spawn agent khác chắp vá).

5. **Thiếu quy định dọn/đóng worker & tự động phục hồi (auto-resume):**
   - Claude Code khi đụng 5-hour limit tự đặt lịch chạy tiếp (ví dụ 19:30). Nếu `AGENTS.md` không cấm hoặc không quy định cách xử lý rate-limit, worker sẽ tự tỉnh dậy chạy vào working tree đã thay đổi từ trước.
   - **Gợi ý cho `AGENTS.md` mới:** Khi worker chạm rate limit / error → **dừng dispatch (`worker-stop`), không để auto-resume tự ý chạy lại vào repo nếu chưa có lệnh mới của owner.**

6. **Ranh giới giữa mock/synthetic test và test giọng thật (`real mic / real camera`):**
   - Hàng trăm unit/property test pass trên tín hiệu tổng hợp nhưng ngưỡng thực tế (`CONSIST_ABS`, `SFM_REL_MARGIN`, `MOUTH_REJECT_FACTOR`) lại chưa từng qua giọng thật.
   - **Gợi ý cho `AGENTS.md` mới:** Bất kỳ thay đổi DSP/vision nào ảnh hưởng nhận diện phải gắn tag rõ: `[synthetic-only]` vs `[owner-mic-verified]`, và không nâng cấp/đóng spec cho tới khi chạy qua 1 smoke test ngắn bằng giọng thật của owner.
