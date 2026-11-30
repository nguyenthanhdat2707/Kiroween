# Multi-Agent Debate: Pipeline hồi sinh phần mềm đa chiến lược — Báo cáo cuối

Run `2026-11-26-multi-agent-debate`, 26–27/11/2026. Coordinator: Orca (Claude Code). Đọc khoảng 10 phút.

**Trạng thái:** 4/4 round xong. **Đang dừng tại Human Decision Gate.** Chưa xây sản phẩm, chưa commit.
Hạn nộp: **05/12/2026 05:00 giờ Việt Nam** (còn khoảng 7,9 ngày). Hạn xin Kiro credits: **02/12/2026 03:00**.

---

## 1. Kết luận ngắn

- **Giả thuyết của anh/chị (pipeline đa chiến lược K3a | K3b | K1 có AI router): NO-GO.** Cả 4 agent, 2 họ Gemini + Claude + GPT, kết luận độc lập ở R1 và giữ nguyên qua R4.
  - Lý do chính có bằng chứng thực nghiệm:
    - K1 đã bị bác ở E1.
    - Mọi lỗi thật khi đưa app PHP thứ hai lên Wasm là plumbing tất định (V1).
    - Quyết định "giá trị cốt lõi" không tự động hóa được (V1 bước 9, V4).
- **Agent tự chủ (D): NO-GO**, cả 4 agent.
- **Hướng được ưu tiên: CONDITIONAL GO cho một biến thể hẹp, tất định**, mỗi agent đặt tên khác nhau:
  - A, B: **E1+** (value-first).
  - C: **X = E1+ tinh gọn**.
  - D: **RW**, workbench theo recipe.
  - Phần lõi giống nhau:
    - Synergy là hiện vật chính.
    - Operator khai báo giá trị.
    - Cổng tất định.
    - Không có AI trong runtime.
    - Gói E2.
- **Biên hơn baseline K3a + E2 nhỏ và chưa có thực nghiệm chứng minh.** Điểm trung bình: E1+ 3,53, baseline 3,23. Riêng E1+ có độ lệch giữa các agent tới 0,96 điểm.
- **Cổng chung trước mọi thứ:** chưa ai kiểm khôi phục độc lập gói Synergy E2 (2–3 giờ). Nếu trượt, **cả baseline** cũng chưa được gọi là "gói tự phục hồi".

> Đồng thuận giữa các agent **không** phải bằng chứng. Cả 4 đọc cùng bộ brief cũ (vốn đã đề xuất "K3 với Synergy"), nên mức đồng thuận bị thổi phồng.

## 2. Bảng xếp hạng (R4, thang 0–5, rubric của anh/chị)

| Phương án | A (Neon) | B (Hydrogen) | C (Sonnet) | D (Sol) | **TB** | Lệch |
|---|---|---|---|---|---|---|
| **E1+** value-first | 3,74 | 3,96 | 3,41 | 3,01 | **3,53** | 0,96 |
| RW recipe workbench | 3,29 | 3,36 | 3,33 | 3,30 | 3,32 | 0,07 |
| E1 fidelity ladder | 3,40 | 3,60 | 3,36 | 2,89 | 3,31 | 0,71 |
| **A baseline K3a + E2** | 3,23 | 3,26 | 3,30 | 3,14 | **3,23** | 0,16 |
| B đa chiến lược, tất định | 2,48 | 2,63 | 2,53 | 2,48 | 2,53 | 0,15 |
| **C giả thuyết (đa chiến lược + AI)** | 2,33 | 2,33 | 2,20 | 2,34 | **2,30** | 0,14 |
| D agent tự chủ | 1,44 | 1,44 | 1,48 | 1,58 | 1,48 | 0,14 |
| X (riêng C: E1+ tinh gọn) | — | — | **3,65** | — | — | — |

- Phương án ưa thích:
  - A, B: E1+.
  - C: X, tức E1+ tinh gọn.
  - D: RW.
- Nhận xét:
  - Nhóm dưới (B, C, D) **ổn định**, lệch ≤ 0,15.
  - Nhóm trên **không ổn định**. Thứ tự E1+ > RW ≈ E1 > A chỉ đúng với A, B, C. Với D thì RW > A > E1+ > E1.
- Điểm "Giá trị thực sự của AI" (5%) không đổi thứ hạng. Mọi agent đều báo cả điểm loại trừ AI. Ở R4, cả 4 hạ điểm AI xuống 0–1 cho phương án ưa thích.

## 3. Kết luận từng agent (R4)

| Agent                              | C     | Ưu tiên                            | Điều kiện / điều làm đổi ý                                                                                                                         |
| ---------------------------------- | ----- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A** Gemini 4 Neon High (API)     | NO-GO | E1+ CONDITIONAL GO, 3,74 vs A 3,23 | Restore E2 Synergy trượt, hoặc người dùng thật bác cổng giá trị → về A + V2.gz                                                                     |
| **B** Gemini 4 Hydrogen High (Pro) | NO-GO | E1+ CONDITIONAL GO, 3,96 vs A 3,26 | Restore trượt, hoặc operator thấy K3a không hơn zip/Datasette → về X hoặc A                                                                        |
| **C** Claude Sonnet 5.5 High       | NO-GO | X CONDITIONAL GO, 3,65 vs A 3,30   | (1) restore ≥ 9/10 oracle; (2) tải từ host thật trên laptop 8 GB không OOM; (3) đủ NOTICE, không có GPL trong lớp PHP. (1) hoặc (2) trượt → ship A |
| **D** GPT-6.1 Sol Medium           | NO-GO | RW CONDITIONAL GO, 3,30 vs A 3,14  | Phép thử operator/end-user (4–6 giờ) cho thấy K3b trực tiếp giữ giá trị → E1+; chỉ cần trang Synergy → A                                           |

Thay đổi quan điểm qua các round, có ghi lý do trong `agent-*/r2-position.json` và `r4-final.md`:
- **C:** rút đề xuất nhúng shim MySQL-on-SQLite, vì FSF xác nhận OSL-3.0 không tương thích GPL-2.0. Rút "thang tụt K3a→K3b tự động". Sửa cách diễn giải RAM.
- **B:** hạ "AI patcher" từ 4/5 xuống 1/5.
- **D:** tự sửa phản biện D-C6 thành "đúng một phần".
- **A:** chuyển từ A-E1 sang E1+.

## 4. Claim đã kiểm chứng ở R3

| Claim                                                        | Kết quả                          | Loại        | Bằng chứng                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------ | -------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Công thức Synergy tổng quát hóa sang app PHP+MySQL thứ hai   | **Ủng hộ ở n = 2, có điều kiện** | THỰC NGHIỆM | V1 trên Kant TSI: mysql2sqlite dùng lại nguyên, 9/9 bảng. Harness E5 **trượt 6/6** cho tới khi sửa 2 chỗ SAPI (`chdir`, `output_buffering`). App: 1 config + 1 polyfill PHP 8. Oracle SQL 6/6, live 4/6 (2 do dump ≠ live, Coordinator kiểm lại #5). 26 MB, 0,4 s |
| AI cần cho bước vá/chẩn đoán                                 | **Không có bằng chứng**          | THỰC NGHIỆM | Mọi bản sửa V1 là plumbing tất định, lộ ra từ thông báo lỗi. Chưa có ablation AI vs không AI                                                                                                                                                                      |
| DB 211 MB vượt giới hạn GitHub, cần LFS hoặc tập con (C-C14) | **Bác phần "cần LFS/tập con"**   | THỰC NGHIỆM | V2: gzip, giải nén trong trình duyệt. V2.gz 71,4 MB, 9/10 oracle khóa, không chậm. Biến thể này **thêm sau khi xem kết quả**, đã khai báo                                                                                                                         |
| Nén giải quyết vấn đề nặng (A-C18)                           | **Bác**                          | THỰC NGHIỆM | RSS Chromium ≥ 1.342 MB ở mọi biến thể; nén giảm byte, không giảm RAM                                                                                                                                                                                             |
| Giấy phép phân phối được                                     | **CHƯA RÕ**                      | Kiểm tệp    | App MIT. CodeIgniter 168/168 tệp OSL-3.0, nhưng thiếu văn bản OSL. php-wasm GPL-2.0+. Dữ liệu CC-BY-4.0                                                                                                                                                           |
| K3b làm đổi mục tiêu bảo tồn (D-C6)                          | **Đúng một phần**                | DESK        | Đổi mục tiêu khi giá trị là hành vi app. Không đổi khi giá trị vốn là truy cập dữ liệu. 3/4 agent "partly", A "correct"                                                                                                                                           |
| E1+ quyết định khác E1                                       | **Có, ở 5/18 ca**                | DESK        | V4: false-success E1 = 2 (Derrida, Synergy), E1+ = 0. E1+ tốn công ở 12 ca vô vọng nếu không đặt cổng cứng trước. Blinding yếu: cùng model lập hồ sơ và áp chính sách cách nhau 7 s; B vốn ủng hộ E1+                                                             |
| Wayback làm oracle đối chứng gốc cho Synergy                 | **Chưa kiểm**                    | —           | Capture tồn tại (CDX), chưa ai mở nội dung; Internet Archive chập chờn                                                                                                                                                                                            |
| Có người dùng cần sản phẩm (H0)                              | **Chưa có bằng chứng**           | —           | Không round nào có dữ liệu người dùng                                                                                                                                                                                                                             |

## 5. Đồng thuận và bất đồng còn lại

**Đồng thuận** (lưu ý: không phải bằng chứng):
- Cắt K1.
- NO-GO cho C và D.
- Giá trị cốt lõi do người khai báo trước khi chọn K3a hay K3b.
- AI không viết rồi tự chấm oracle.
- Không có AI trong runtime MVP.
- Cổng cứng (retired, quyền, kích thước) chạy trước hồ sơ giá trị.
- Không nhúng shim GPL vào lớp app.
- Kiểm restore E2 Synergy là cổng đầu tiên.

**Bất đồng chưa giải quyết:**
1. **Có nên xây nhánh K3b_direct (Datasette Lite) trong MVP?**
   - A, B: có, dùng AUTOTYP làm ca minh họa.
   - C: chỉ hiển thị như một quyết định, không triển khai.
   - D: cắt, ghi "ngoài phạm vi recipe".
2. **E1+ có đáng xây hơn RW/A không?** D (D-C50): kết quả V4 "false success 2→0" là desk do cùng một model đặt hồ sơ, không có operator, nên chưa chứng minh.
3. **Giá trị AI.** C giữ gần 0; A, B còn cho AI nháp vai trò phụ. Chưa có ablation.
4. **RW khóa vào n = 1?** A, B phản đối D, viện V1. D giữ Kant chỉ làm hiệu chuẩn.

## 6. Ưu, nhược và tính khả thi (tổng hợp, SUY LUẬN)

|                  | Baseline A (K3a + E2)                                 | E1+ / X / RW (biến thể hẹp)                                                                 | C (giả thuyết)                                                          |
| ---------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Ưu               | Đã chạy được (E5, V2.gz); phạm vi nhỏ nhất            | Thêm câu chuyện "biết từ chối trung thực" và Fidelity Card; có Kant làm bằng chứng tái dùng | Câu chuyện lớn nhất                                                     |
| Nhược            | Ít tái sử dụng; neo Resurrection ở mức "dịch vụ chết" | Biên hơn A chưa có thực nghiệm; tăng UI/gate; rủi ro trễ                                    | 3 engine trong 8 ngày; K1 đã bị bác; AI router không có giá trị đo được |
| Khả thi kỹ thuật | Cao (đã đo), chỉ chờ restore và tải thật              | Cao cho phần Synergy; nhánh K3b và triage là công việc mới                                  | Thấp                                                                    |
| Giá trị sản phẩm | Chưa có người dùng (H0)                               | Như A, cộng giá trị cho operator, chưa kiểm                                                 | Chưa có                                                                 |

## 7. Kiến trúc MVP đề xuất (phần giao của 4 agent)

```text
Intake + SHA-256  (tất định)
  → Cổng cứng: retired? quyền SPDX? kích thước sau gzip? shell / dịch vụ ngoài / PHP 8 API?  (tất định)
      → vi phạm: REFUSE hoặc REQUEST_MISSING_ARTIFACTS (kèm lý do)
  → Khai báo giá trị cốt lõi: 2–5 tác vụ + tổn thất chấp nhận  (NGƯỜI ký)
  → K3a: mysql2sqlite + tái tạo VIEW + kiểm số dòng; php-wasm 7.4 + plumbing chuẩn
         (chdir, output_buffering=4096, polyfill PHP 8, spawn handler báo lỗi ngay, giải nén gzip)
         [K3b_direct: còn bất đồng — xem §5.1]
  → Oracle khóa trước: SQL-derived ± live/archival, tách drift  (tất định chạy, NGƯỜI duyệt kỳ vọng)
  → Fidelity Card: preserved / changed / lost / untested, baseline_absent  (tất định + chú giải có duyệt)
  → Gói BagIt E2: runtime GPL tách khỏi app OSL/MIT; NOTICE đủ văn bản; kiểm restore độc lập
AI: chỉ lúc build (Kiro specs / steering / hooks). Không gọi model trong sản phẩm.
```

- **Strategy trong MVP:** K3a cho Synergy, bắt buộc. E2, bắt buộc. Kant để hiệu chuẩn tái dùng, tùy chọn. K3b_direct chưa thống nhất. K1: không.
- **Cắt:**
  - K1 / Ruffle.
  - AI router, AI chấm oracle, discovery tự động.
  - Shim MySQL-on-SQLite.
  - Pyodide.
  - Upload công khai.
  - Tập con lossy, vì không còn cần nhờ V2.gz.
- **Kế hoạch:** 4 bản lịch nằm trong `agent-*/r4-final.md` §4. Điểm chung:
  - Ngày 1–2: gói Synergy V2.gz + NOTICE + **restore độc lập (kill gate)**.
  - Giữa kỳ: Kiro specs và hooks, gate CLI, Fidelity Card, UI 3 bước.
  - Trước **02/12 03:00**: xin Kiro credits.
  - Khoảng 02/12: đo tải qua mạng thật trên laptop thường.
  - 03–04/12: video < 3 phút, bài viết Kiro, nộp sớm.

## 8. Rủi ro và giả thuyết còn mở

1. Gói Synergy E2 chưa từng được khôi phục độc lập.
2. Tải 71 MB và RAM ≥ 1,3 GB trên máy và mạng thật: CHƯA RÕ. Loopback 3 s không phải trải nghiệm thật.
3. Giấy phép OSL-3.0 + GPL-2.0 khi phân phối chung: CHƯA RÕ. Thiếu văn bản OSL trong gói.
4. Không có ground truth từ runtime gốc của Synergy: oracle E5 và V2 dùng chính DB đã chuyển đổi. Wayback chưa kiểm.
5. n = 2 không chứng minh với framework khác, extension C, app ghi dữ liệu, DB lớn, hay một app thật sự đã ngừng (Kant còn sống).
6. H0: chưa có ai cần hoặc trả tiền.
7. Neo chủ đề Resurrection ở mức "dịch vụ đã chết", không phải "runtime đã chết" (từ brief trước, vẫn đúng).

## 9. Thí nghiệm tiếp theo (nhỏ nhất, theo mức ảnh hưởng)

| # | Thí nghiệm | Giờ | Kết quả đổi điều gì |
|---|---|---|---|
| N1 | Đóng gói Synergy V2.gz + NOTICE; agent khác họ khôi phục offline, ≥ 9/10 oracle | 2–3 | Trượt → không được gắn nhãn E2 cho cả A lẫn E1+; sửa trước UI |
| N2 | Tải từ host công khai thật trên laptop 8 GB: thời gian, OOM | 1–2 | Trượt → giảm phạm vi về A, cân nhắc demo tập con có ghi rõ |
| N3 | Operator/nhà nghiên cứu chọn giữa đầu ra K3a và K3b của Synergy, 2–3 tác vụ khóa trước | 4–6 (chưa tính tuyển người) | Phân xử E1+ vs RW vs A; là bằng chứng người dùng đầu tiên (H0). **Cần anh/chị duyệt liên hệ người ngoài** |
| N4 | Wayback differential ≥ 20 trang gene Synergy | 2–3 | Có baseline gốc thật cho Fidelity Card |
| N5 | Ablation AI vs checklist trên ca mới (held-out) | 4–6 | Chỉ khi muốn đưa AI vào sản phẩm |

## 10. Quyết định cần anh/chị đưa ra

| # | Quyết định | Lựa chọn |
|---|---|---|
| G1 | Hướng MVP | **A** baseline K3a + E2 / **E1+ tinh gọn** (X của C) / **E1+ đầy đủ** có K3b_direct (A, B) / **RW** (D) / dừng |
| G2 | Nhánh K3b_direct trong MVP | Xây (AUTOTYP) / chỉ hiển thị quyết định / cắt |
| G3 | Chạy N1 (và N2) trước khi bắt đầu xây | Có (đề xuất) / không |
| G4 | N3 cần liên hệ người ngoài | Duyệt / không |
| G5 | Commit kết quả run này | Anh/chị tự commit (Coordinator không commit) |

**Đề xuất của Coordinator (SUY LUẬN):**
- G3: chạy N1 ngay. Đó là cổng chung của mọi phương án và rẻ nhất.
- G1: chọn **E1+ tinh gọn**, tức baseline A cộng cổng triage tất định và Fidelity Card, không triển khai K3b. Lý do:
  - phần nào cũng có thực nghiệm hỗ trợ;
  - ít công việc mới nhất ngoài baseline;
  - lùi về A không mất gì.
- Không nên gọi sản phẩm là "AI-powered resurrection": không có bằng chứng AI tạo giá trị trong runtime.

## 11. Thực thi, chi phí và sự cố (tóm tắt; chi tiết trong `coordinator/execution-log.md`)

- **Giới hạn:**
  - 4 round.
  - **17 worker task**, tức 16 + 1 task thêm được anh/chị duyệt cho A tiếp quản V1.
  - ≤ 4 worker đồng thời.
  - Không sub-agent, không ép đồng thuận, không Docker, không liên hệ tác giả, không triển khai, không commit.
- **Token** (đo từ transcript; agy 1.5.18 đã có số liệu):

| Agent | Output | Input (không cache) | Cache read |
|---|---|---|---|
| A (Neon) | 141.772 | 3.786.719 | 12.527.117 |
| B (Hydrogen) | 138.031 | 1.352.949 | 11.575.101 |
| C (Sonnet) | 144.739 | 250 | 35.931.476 (+ 930.490 cache write) |
| D (Sol) | 60.370 (reasoning 10.260) | 733.574 | 22.639.360 |

Chi phí tiền: Claude và Gemini Pro tính theo gói thuê bao, Codex theo quota. Tuyến API key của A tính phí theo token, nhưng CLI không hiển thị số tiền: **CHƯA RÕ**.

- **Sự cố và sai lệch:**
  - Orca không khởi chạy được Antigravity qua `--agent` ("native account changed"). Đã chạy qua terminal; 1 task bị tính là thất bại.
  - D hết quota Codex giữa V1. **Không** nhận đề nghị đổi sang gpt-6-luna. A tiếp quản theo pre-registration đã khóa của D.
  - **Bối cảnh R2 của A khác 3 agent kia:** anh/chị gõ trực tiếp vào terminal A lúc 23:17, kèm khung "E1 là ứng viên mạnh hiện tại".
  - Hai lệnh của A chờ 14,5 và 10,4 phút để anh/chị duyệt trong agy.
  - Orca khởi động lại qua đêm, mất mọi terminal worker. R4 chạy trong phiên resume.
  - Lần resume đầu của C dùng `claude` trần, có nguy cơ tính phí API key. Đã đóng trước khi làm việc và chạy lại qua `claude-pro.sh`.
  - Codex mời tự cập nhật bằng `curl … | eval`. Đã chọn Skip.
  - Vi phạm nhỏ, đã ghi: D đọc 3 tệp skill trong `~/.codex` ở R1; C ghi 1 trang tải về vào scratchpad riêng.
- **An ninh:**
  - Worker chạy không sandbox (rủi ro anh/chị đã chấp nhận). Mọi thực thi mã tải về ở R3 đều qua `run-isolated.sh`, đã kiểm trước khi chạy: không mạng, không HOME, CapEff 0.
  - Monitor tiến trình: 7 cờ, đều vô hại.
  - Kiểm toán sau run:
    - Không tệp nào ngoài thư mục run bị đổi.
    - `git status` giống lúc đầu.
    - Cấu hình host chỉ khác `~/.claude/.credentials.json` (làm mới token) và hash liệt kê `~/.ssh` + `~/.claude/hooks`, nhưng không tệp nào mới hơn lúc khởi chạy.

## 12. Nguồn

| Loại | Đường dẫn |
|---|---|
| Kế hoạch, nhật ký, sổ claim | `coordinator/plan.md`, `coordinator/execution-log.md`, `coordinator/r1-ledger.md`, `coordinator/r3-proposal.md`, `coordinator/r3-evidence.md` |
| Prompt | `prompts/` (common-rules, r1–r4, R3 V1/V2/V4, V1 takeover) |
| Kết quả agent | `agent-{a,b,c,d}/r1-*`, `r2-*`, `r3-*`, `r4-*` |
| Kiểm toán | `coordinator/audit/` (snapshot trước/sau, exec monitor) |
| Yêu cầu gốc | `human/request.md` |
