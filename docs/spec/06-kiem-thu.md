# 06 — Kiểm thử và quality gate

| | |
|---|---|
| Trạng thái duyệt | ⏸ Chờ duyệt |
| Spec kỹ thuật | [design.md · Correctness Properties](../../.kiro/specs/vocal-joystick/design.md#correctness-properties) (Property 1–45) · [design.md · Testing Strategy](../../.kiro/specs/vocal-joystick/design.md#testing-strategy) · [design.md · Owner acceptance versus regression gate](../../.kiro/specs/vocal-joystick/design.md#owner-acceptance-versus-regression-gate) · [design.md · Threshold tuning](../../.kiro/specs/vocal-joystick/design.md#threshold-tuning-and-the-derivation-record) · [tasks.md](../../.kiro/specs/vocal-joystick/tasks.md) task 2, 4, 6, 8, 10, 12, 13, 14 · [`scripts/gate.sh`](../../scripts/gate.sh) |
| spec-hash lúc viết | requirements `ae61560c84bd` · design `1f916d3bcca4` · tasks `2cdf26ffc88d` (chép theo `00-README`; chưa tính lại) |
| Quyết định liên quan | D-13 (độ chính xác đo bằng Node), D-14 (thời điểm nhận khung), D-16 (cắt Fitts trước), D-17 (3 lỗi block của review spec), D-18 (mô hình nét), D-22 (chạy H1–H3 trước khi chốt spec) |

> **Phần sẽ đổi sau G4** được đánh dấu **[đổi sau G4]**. Lý do: D-16 (Fitts xuống P1), D-18 (mô hình nét mới) và D-04 ✏️ (tốc độ cố định mặc định) đã duyệt nhưng spec kỹ thuật chưa được sửa theo. Property 19, 27–31 và 39–44 sẽ đổi số hoặc đổi nội dung.

## Một câu

**Mỗi tầng test chứng minh một loại điều khác nhau; không tầng nào thay được bản ghi giọng thật của bạn.**

## 1. Kim tự tháp test

```mermaid
graph TB
    L4["4 · Thử trực tiếp của chủ dự án (H1–H3)<br/>mic thật, laptop demo, giọng bạn"]
    L3["3 · Playwright + mic giả (Chromium)<br/>latency, im lặng, riêng tư, luồng màn hình"]
    L2["2 · Node replay trên file WAV<br/>độ chính xác, tinh chỉnh ngưỡng, verdict"]
    L1["1 · Unit + property test (Vitest + fast-check, Node)<br/>45 property, logic thuần"]
    L4 --- L3 --- L2 --- L1
```

| Tầng | Công cụ | Chứng minh được | Không chứng minh được |
|---|---|---|---|
| 1 · Unit/property | Vitest + fast-check, 100 lần chạy mỗi property, seed cố định `20261129` | Logic thuần đúng với mọi đầu vào được sinh: gate, vận tốc, dwell, nét vẽ, Fitts, lưu Profile | Âm thanh thật, trình duyệt, thời gian thực |
| 2 · Node replay | `evaluateFixture`, `tune.mjs`, `owner-verdict.mjs` | Độ chính xác theo nhãn, tỉ lệ khung bị bỏ, ngưỡng tinh chỉnh — **lặp lại được, không lệch pha** | Latency, mic thật, tải CPU của UI |
| 3 · Playwright mic giả | Chromium `--use-file-for-fake-audio-capture=<wav>`, đọc `window.__vjProbe` | Latency p95, 0 pixel khi im lặng, không có request mạng, mic mở/tắt đúng, PNG xuất ra đúng | Độ chính xác (WAV giả có thể bắt đầu lệch pha hoặc lặp lại — S1); quyền mic bị từ chối thật (mic giả luôn cho phép) |
| 4 · Chủ dự án thử | Spike, bench `docs/experiments/h2h3/`, script `docs/experiments/h1/run-h1.cjs` | Sản phẩm dùng được bằng giọng bạn, trên máy bạn, trong phòng bạn | Không lặp lại tự động; một người, một phòng |

📄 Vì sao độ chính xác không đo trong trình duyệt: trong spike, một lần chạy bị tranh chấp CPU tụt còn 93,8 khung/s và điểm chính xác theo pha tụt còn 70,4%; hai lần chạy lại riêng cho 95,3% và 93,9%. Lỗi nằm ở bộ chấm giả định đồng hồ cố định, không phải ở DSP (`STACK.md` §2, spike `REPORT.md` §3.2). Đây là nội dung D-13.

## 2. Property theo requirement

Mỗi property là một test, gắn nhãn `// Feature: vocal-joystick, Property N`. Task test viết property; task impl viết code. Người viết code không viết test của chính mình.

| Requirement | Property | Kiểm cái gì (lời thường) | Task test |
|---|---|---|---|
| R1 Hiệu chỉnh | 5 | Bộ huấn luyện cho ra mô hình hợp lệ, phương sai không dưới sàn | 4.2 |
| | 6 | Cửa sổ thu kết thúc đúng lúc (20 khung có tiếng hoặc 2,5 s) | 6.1 |
| | 7 | Mỗi âm gắn đúng một hướng | 6.1 |
| | 8, 9, 10 | Lưu rồi đọc Profile ra giống hệt; Profile hỏng bị từ chối; chỉ lưu đúng khoá cho phép | 6.1, 8.2 |
| R2 Tách âm | 11, 12 | Khoảng cách giữa hai âm là một metric, tăng khi hai âm xa nhau | 4.2 |
| | 13, 14 | Tìm đúng cặp gần nhất, cảnh báo đúng; ghi lại một âm thì tính lại cả 6 cặp | 4.2, 6.1 |
| R3 Pipeline | 1, 2, 3 | Cắt khung đúng; chia luồng âm thành mảnh cỡ nào cũng ra cùng kết quả; xử lý theo luồng = xử lý cả file | 4.1 |
| | 4 | Xác suất 4 âm cộng lại bằng 1 | 4.2 |
| | 15 | Phát hiện pipeline bị treo sau 500 ms | 8.1 |
| R4 Gate | 16–20 | Gate hai mức có trễ; gate đóng → vận tốc 0; hướng theo âm thắng; đường tốc độ; im lặng không dịch chuyển. Chi tiết: [thẻ R04](02-yeu-cau/R04-gate-im-lang-va-do-tin-cay.md) | 4.2 |
| R5 Đánh giá | 32, 33 | File nhãn đọc/ghi giống hệt; nhãn sai bị bắt | 6.1 |
| | 34, 35 | Công thức chấm đúng định nghĩa; chấm hai lần ra cùng số | 6.2 |
| | 36 | Bản ghi tinh chỉnh và bản ghi chấm điểm không bao giờ trộn | 6.2 |
| | 37 | Verdict chủ dự án chỉ PASS từ bản ghi `owner`; bản ghi proxy không đổi verdict | 6.2 |
| | 38 | Script ghi âm phát đúng lời nhắc, đúng số đoạn | 2.3 |
| R7 Con trỏ | 21, 22, 23 | Bước di chuyển và chặn ở mép đúng; hover khớp vùng nút; nút không nhỏ hơn 70 px | 10.1 |
| R8 Dwell | 24, 25, 26 | Dwell đủ thời gian mới chọn; chọn đi đúng hành động; chuyển màn hình giữ mic | 10.1 |
| R9 VoiceDraw **[đổi sau G4]** | 27–31 | Chế độ bút và Freeze; bút theo gate; chỉ vẽ khi có dịch chuyển; nét chỉ lưu khi khác 0; Undo/Clear | 10.2 |
| R10 Fitts **[đổi sau G4: P1]** | 39–44 | Kế hoạch trial; kết quả trial; công thức throughput; trường hợp suy biến; tỉ lệ lỗi; tính lặp lại | 6.3 |
| R11 Theme | 45 | Tỉ lệ tương phản đạt AA | 12.1 |

Ngoài property còn có test ví dụ, test biên và smoke test, liệt kê theo mã tiêu chí trong [design.md · Testing Strategy](../../.kiro/specs/vocal-joystick/design.md#testing-strategy). Test parity so `computeMfcc` với `m01_cal.mfcc.json` ở sai số 1e-5.

## 3. Fixture

| Loại | Nguồn | Dùng cho | Nhãn bằng chứng |
|---|---|---|---|
| **Owner** | Bạn ghi ngày 1 bằng Fixture_Recorder (task 2.1): 1 Calibration_Take, Tuning_Take 4 đoạn/âm, Held_Out_Take 4 đoạn/âm, 10 s im lặng số, 10 s tiếng ồn phòng, 1 cặp âm cố ý giống nhau | Tinh chỉnh ngưỡng, verdict R5.6/R5.7, im lặng phòng (R4.7) | ❓ chưa ghi |
| **Proxy** | Sinh từ bộ Hillenbrand (task 2.2) | Chỉ là bằng chứng hồi quy; **không bao giờ** thay bản ghi owner | 📄 spike: 93,6% trên 1.913 khung proxy |
| **Parity** | `m01_cal.wav` + `m01_cal.mfcc.json` | Kiểm bản port TS khớp spike (sai số 1e-5) | ✅ spike: sai lệch 4,2e-6 trên 181 khung |
| **Mic giả** | WAV hiệu chỉnh ghép theo `CALIBRATION_SCHEDULE` từ proxy (task 13.1) | Playwright | 💡 |

**Lưu ý giấy phép.** ❓ Giấy phép phân phối lại của bộ Hillenbrand chưa được xác minh, nhưng task 2.2 hiện **commit** `m01_cal.wav` (bản sao file gốc). `.gitignore` chưa có mục cho `tools/harness/fixtures/`. Đề xuất của review kiến trúc: giữ WAV nguồn và proxy ở máy local; nếu cần fixture parity trong repo thì dùng PCM tự sinh, hệ số MFCC tạo bằng oracle. Bản ghi giọng bạn mặc định chỉ ở local. Cần một D-xx mới.

## 4. Gate theo task và file verdict

```mermaid
flowchart LR
    T["scripts/gate.sh &lt;task&gt;"] --> TC[typecheck]
    TC --> UP[unit + property]
    UP --> BH[Playwright<br/>bỏ qua nếu chưa có e2e]
    BH --> KR[Kiro vj-code-review<br/>trên diff]
    KR --> V{Tất cả bước bắt buộc pass<br/>và review = pass?}
    V -- có --> R[READY]
    V -- không --> N[NOT_READY]
    R & N --> F["docs/evidence/gates/&lt;ts&gt;-&lt;task&gt;.json"]
    KR --> RF["docs/evidence/reviews/&lt;ts&gt;-&lt;task&gt;.json"]
```

- Task chỉ xong khi verdict là `READY`; agent phải báo đường dẫn file verdict.
- File verdict ghi: task, thời gian, `git_head`, cây có bẩn không, từng bước (pass/fail/skipped, số giây), số finding block/concern/nit.
- Log thô ở `docs/evidence/raw/` (bị git-ignore). Không ai sửa tay file trong `docs/evidence/`.

**Gate hiện tại chưa khớp spec** ✅ (đọc `scripts/gate.sh`):

| Spec yêu cầu | `gate.sh` hiện tại |
|---|---|
| Chạy test **ghép cặp** của task, giới hạn trong đường dẫn `Owns:` | Chạy `npm test` và `playwright test` cho toàn repo |
| Task impl chỉ READY khi file test ghép cặp **tồn tại** và pass (R6.7) | Không kiểm tra file test có tồn tại |
| Verdict `READY` / `BLOCKED` | In `READY` / `NOT_READY` |
| Review chỉ trên diff của task | Review `git diff HEAD` (mọi thay đổi chưa commit) hoặc `--base` |

## 5. Owner acceptance và gate hồi quy

Hai đầu ra tách hẳn nhau:

| | Gate theo task | Verdict chủ dự án |
|---|---|---|
| File | `docs/evidence/gates/<ts>-<task>.json` | `docs/evidence/gates/owner-acceptance.json` |
| Giá trị | READY / NOT_READY | PENDING / PASS / FAIL |
| Đầu vào | Code, test, proxy fixture | Chỉ bản ghi `owner` + bản ghi ngưỡng đã chốt |
| Cần dữ liệu của bạn? | Không | Có — không có thì PENDING |
| Chứng minh | Code không hồi quy | R5.6 (≥ 85% khung đúng), R5.7 (≤ 20% khung bị bỏ) trên giọng bạn |

```mermaid
sequenceDiagram
    participant O as Chủ dự án
    participant R as Fixture_Recorder
    participant T as tune.mjs
    participant V as owner-verdict.mjs
    O->>R: ghi bản ghi ngày 1
    R->>T: chỉ Tuning_Take
    T->>T: quét lưới, ghi thresholds.json, CHỐT
    T->>V: ngưỡng đã chốt
    R->>V: Held_Out_Take
    V-->>O: owner-acceptance.json (PASS/FAIL)
```

- Ngưỡng tinh chỉnh **chỉ** trên Tuning_Take và chốt trước khi chấm Held_Out_Take (Property 36 canh luật này).
- Gate nộp bài (R6.9) báo `PENDING` khi `docs/evidence/demo/` chưa có PNG xuất từ VoiceDraw; `READY` không phụ thuộc verdict chủ dự án. Bài viết nộp chỉ được ghi R5.6/R5.7 khi verdict là PASS.
- Chưa có bản ghi owner thì các mục sau **chưa được coi là đã đạt**: R5.6, R5.7, R2.5, R2.6, R4.8, nửa "tiếng ồn phòng" của R4.7.

## 6. Thử trực tiếp H1–H3 **[đổi sau G4]**

D-22 🔒: chạy H1–H3 trước khi chốt spec. Kết quả quyết định tham số và mô hình nét.

| # | Giả thuyết | Đạt khi | Trạng thái |
|---|---|---|---|
| H1 | Mic thật hoạt động | ≥ 85% khung đúng âm; ≤ 20% khung bị bỏ; p95 ≤ 100 ms; 10 s im lặng không dịch chuyển | ❓ Lần chạy gần nhất kết thúc lỗi: `H1_ERROR … Target page, context or browser has been closed` (`docs/experiments/h1/h1.status`). Chưa có số đo |
| H2 | Dừng và di chuyển an toàn | 5/5 lần bấm có chủ đích; 0 bấm nhầm khi lướt; 0 mực thừa; Undo xoá đúng 1 nét | ❓ bench đã dựng, chưa thử bằng giọng |
| H3 | Tốc độ cố định tốt hơn tốc độ theo độ to | Lệch điểm đầu/cuối ≤ 20 px, ít lần sửa hơn, không chậm hơn, đỡ mệt hơn | ❓ như H2 |

Nguồn: [`docs/interaction-research/BAO-CAO.md` §6](../interaction-research/BAO-CAO.md). H1 là cổng của cả sản phẩm: trượt H1 thì mọi thiết kế phía sau phải xem lại.

## 7. Vai trò của Kiro trong kiểm thử

| Việc | Agent / cơ chế | Bằng chứng |
|---|---|---|
| Sinh property từ tiêu chí chấp nhận | Kiro spec mode (`vj-spec`) — 45 property, mỗi cái mang `Validates: Requirements x.y` | `design.md` |
| Viết test | `vj-test-builder` — chỉ sửa đường dẫn [test] | `tasks.md` task [test] |
| Review diff mỗi task | `vj-code-review`, chạy trong `gate.sh` | `docs/evidence/reviews/*.json` |
| Review spec | `vj-spec-review` | `docs/spec-debate/review0.json`, `review1.json` |
| Ghi sổ phiên | Hook `SessionStart`, `Stop`, `SubagentStop` | `docs/evidence/kiro-ledger.jsonl` |
| Lịch sử task và kết quả property | Kiro native | `.kiro/specs/*/tasks.meta.json` — ❓ chưa tồn tại (nit của review1) |

## 8. Lỗ hổng đã biết

| # | Lỗ hổng | Nguồn | Hậu quả | Hướng xử lý |
|---|---|---|---|---|
| G1 | `RawFrame` không có thời điểm nhận khung; `processingMs` bỏ sót thời gian DSP → latency bị **báo thấp** | review kiến trúc (block) | R3.8 có thể "đạt" sai | D-14 |
| G2 | Task 1 không có test ghép cặp → không bao giờ READY theo R6.7 | review1 (block) | Gate tắc ở task đầu | D-17 |
| G3 | Task 13 đo latency cần bản ghi owner chưa có | review1 (block) | Gate 13 không xác định | D-17: proxy cho hồi quy, owner báo PENDING |
| G4 | Công thức Fitts R10.4 khác design | review1 (block) | Oracle độc lập và code chấm khác số | D-17; giảm ưu tiên vì D-16 đưa Fitts xuống P1 |
| G5 | Spec đòi đo timing tuần tự, không tải CPU khác; `tasks.md` wave 4 chạy 10 task song song | review kiến trúc (concern) | Latency đo sai khi các agent chạy cùng lúc | Review đề xuất bọc bước `browser_harness` trong khoá toàn máy (`flock`), ghi vào AGENTS.md rằng timing chỉ chạy qua gate (`03-kien-truc.md`: đưa vào G4) |
| G6 | Review chạy trên `git diff HEAD` của cả cây làm việc, nhiều agent dùng chung một cây | 💡 suy ra từ `gate.sh` | Review của task này thấy cả thay đổi của task khác | Gate theo phạm vi `Owns:` (mục 4) |
| G7 | Node 26 trên Vercel, workspace install, Vite build chưa từng chạy thử | `STACK.md` §2 (UNKNOWN), review kiến trúc (concern) | Demo công khai không build được | Smoke test ở task 1; phương án dự phòng: upload bản build sẵn (cần coordinator đồng ý) |
| G8 | Probe `?probe=1` có thể lọt vào bản public | review kiến trúc (concern) | Lộ dữ liệu debug theo khung | Xác nhận chế độ build trước khi chọn |
| G9 | Giấy phép fixture parity | mục 3 | Có thể vi phạm giấy phép khi commit | D-xx mới |
| G10 | Phòng ồn (R4.7) chưa có file | Assumption 5 | Chỉ có nửa im lặng số | Ghi ngày 1 |
| G11 | `tasks.meta.json` chưa có | review1 (nit) | Thiếu một mắt trong chuỗi bằng chứng | Chạy task bằng Kiro để sinh file |

## Quyết định cần bạn duyệt

- **D-13** Độ chính xác đo bằng Node — ⏸
- **D-14** Thêm thời điểm nhận khung vào `RawFrame` — ⏸
- **D-17** Sửa 3 lỗi block của review spec — ⏸
- **D-xx mới (đề xuất)** Fixture parity không commit file Hillenbrand
- **D-xx mới (đề xuất)** Sửa `gate.sh` cho khớp spec: chạy theo phạm vi task, kiểm test ghép cặp, `flock` cho bước trình duyệt

## Ý kiến chủ dự án

> _(ghi phản biện / sửa đổi ở đây)_
