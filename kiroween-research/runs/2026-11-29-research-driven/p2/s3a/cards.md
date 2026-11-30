# P2 S3 — cards của s3a

Người viết: s3a (Claude Sonnet 5.5, Orca worker). Ngày truy cập mọi nguồn: 2026-11-29. Viết bằng tiếng Việt; claim ID `S3A-C<k>`.
Nguồn GitHub đều lấy qua GitHub REST API (`stargazers_count`, `pushed_at`, `archived`, `license`) ngày 2026-11-29.

## Tóm tắt verdict

| # | Item | Verdict | Lý do chính |
|---|---|---|---|
| 1 | P1:W1-O2 Web Whyline | **CONDITIONAL** | Khoảng trống thật (không có Whyline cho web đang duy trì), nhưng phải thắng "agent + chrome-devtools-mcp" trên chính 5 bug demo |
| 2 | P1:K1-O2 Debugger Canvas / Code Bubbles (+K3-017 Pip) | **WEAK** | Code Bubbles **không chết** (commit 2026-11-20); Haystack đã làm canvas IDE; Pip bị Tracetest phủ |
| 3 | D3-064 OpenCFU | **WEAK** | OpenCFU vẫn có bản 4.0.0 (2020), push 2023; WeCFU (browser, 2026) đã chiếm chỗ; Resurrection yếu |
| 4 | D3-060 Taverna → CWL | **WEAK** (gần DEAD cho demo) | Chuyển cấu trúc được, nhưng workflow chủ yếu gọi SOAP service đã chết → chuyển xong vẫn không chạy; beneficiary chưa thấy |
| 5 | P1:K1-O1 CoScripter | **WEAK** | Nhiều extension 2026 đã ghi thao tác thành bước "plain English" có thể sửa và phát lại |
| 6 | D3-043 IRAF (+D3-063 QIIME 1, D3-055 RasMol) | **DEAD** | IRAF không chết (v2.18.2, 2026-09-09); RasMol script đã chạy trong Jmol/JSmol; QIIME 1 đã có đường chuyển chính thức |

Xếp hạng: chỉ Web Whyline đáng đi tiếp, và chỉ sau một bài test rẻ (xem card 1).

---

## 1. P1:W1-O2 · Web Whyline — "Vì sao click này không làm UI đổi?"

- **Research:** Ko & Myers, CHI 2004 (Alice Whyline); Ko & Myers, ICSE 2008; Ko, CHI 2009 (Java Whyline). Maturity nghiên cứu M2–M3 (3 nguyên mẫu, mã Java Whyline mở 2016). Số liệu chính do w1 đã mở PDF (tôi **không** mở lại PDF trong vòng này, nên nhãn là ĐÃ XÁC MINH bởi w1, tôi chỉ đối chiếu nguồn trỏ đúng file): CHI 2004 n=9 (4 vs 5), nhanh hơn 7,8 lần, hoàn thành nhiều hơn 40% tác vụ; ICSE 2008/CHI 2009 n=20 (10 Whyline vs 10 Eclipse) trên ArgoUML 150k LOC, Task 1 hoàn thành 10/10 vs 3/10, nhanh gấp 2. (S3A-C1, nguồn: `runs/.../w1/findings.md` → https://faculty.washington.edu/ajko/papers/Ko2008JavaWhyline.pdf)
  - Replication: không tìm thấy replication độc lập trên cùng giao thức. Có các hậu duệ: Lively Whyline (bản JavaScript, đồ án seminar Lively Kernel RE2018, https://lively-kernel.org/lively4/lively4-seminars/RE2018/project_3/README.md — SN, chưa mở repo), DeloreanJS (back-in-time debugger JS, PeerJ CS 2023, https://peerj.com/articles/cs-1238 — SN). Không có failed replication tìm thấy. n nhỏ (9 và 20) → **TRANH CÃI** về độ lớn hiệu ứng ngoài lab. (S3A-C2)
- **Problem & beneficiaries:** lập trình viên frontend / người học web gặp lỗi tương tác "câm" (bấm không có gì xảy ra). Bằng chứng first-person năm 2025–2026 cho đúng nỗi đau "why didn't my click handler fire": **không tìm thấy trong vòng này** (không đủ thời gian quét Stack Overflow/Reddit; chỉ có bằng chứng gián tiếp là đây là loại câu hỏi phổ biến — SUY LUẬN). (S3A-C3)
- **Practice status:** M1. Java Whyline: `amyjko/whyline` 82 stars, push cuối 2016-05-05, MIT (ĐÃ XÁC MINH qua API). Trang CMU nói bản Java "unmaintained" (SN). Không có Whyline cho web đang duy trì (tìm Google + GitHub qua web search; "không thấy" ≠ "không có"). Replay.io không chết nhưng đã chuyển hướng sang Replay MCP / autonomous QA cho coding agent (https://www.replay.io/blog, https://blog.replay.io/a-new-direction — SN, chưa mở bài). (S3A-C4)
- **Why the gap exists:** (a) chi phí ghi vết — Java Whyline chậm 1,7–15,3 lần, log 137,6 MB cho 5,6 s chạy (w1 đã xác minh từ Table 1); (b) câu hỏi bám tên biến, không bám ý định người dùng (Ko 2009 p.1577); (c) Replay — công ty gần nhất về hạ tầng — tự nói time-travel debugging "khó làm sản phẩm, khó tạo khác biệt" và quay sang agent (SN). Lý do là **INF + BIZ**, không phải hiệu ứng âm tính. (S3A-C5, SUY LUẬN có căn cứ)
- **What changed:** phạm vi nhỏ (một tab, một app demo) cho phép instrument bằng Babel/Proxy với overhead chấp nhận được; LLM dịch lát cắt nhân quả thành câu tự nhiên — giải đúng giới hạn (b). (GIẢ THUYẾT về overhead)
- **Resurrection fit:** trung thực — hồi sinh một nguyên mẫu HCI đã đo được, có mã gốc bỏ hoang từ 2016. 4/5.
- **4-day PoC:** app React mẫu với 5 bug tương tác cài sẵn (overlay `pointer-events`, `stopPropagation` ở cha, guard sai, stale closure, promise nuốt lỗi). Overlay: click vào phần tử → menu "Why did / Why didn't" → chuỗi hit-test → dispatch → nhánh rẽ sai → state diff. Câu trả lời nhân quả tất định, LLM chỉ đặt lời. **Tiêu chí giả được:** ≥4/5 bug chỉ đúng dòng/nhánh gây lỗi trong ≤3 click, overhead ≤2× trên kịch bản demo; và **so với baseline**: cùng 5 bug đưa cho Claude Code/Kiro + `chrome-devtools-mcp` với mô tả triệu chứng — nếu agent cũng định vị đúng ≥4/5 trong thời gian tương đương thì khác biệt chỉ còn là UI. Video: click nút "Lưu" không chạy → hỏi "Why didn't" → mũi tên tới `stopPropagation` ở div cha.
- **Strongest alternative:** coding agent đọc code + `chrome-devtools-mcp`; Chrome DevTools Event Listener Breakpoints; React DevTools "why did this render"; Replay MCP. Với app nhỏ của demo, agent có thể đọc toàn bộ code và trả lời đúng → đe dọa lớn nhất.
- **Same-contest rivals:** tìm "Kiroween" + debugger (Devpost, dev.to qua web search): Nightmare Debugger (dev.to, phát hiện dead code), AI Exorcist Debugger (devpost.com/software/exorcist-debugger, dán file cho AI debug) — đều 2025, không phải Whyline/nhân quả. Không thấy entry 2026 tương tự (chưa quét gallery 2026 đầy đủ). (S3A-C6)
- **Licence/legal:** Java Whyline MIT (ĐÃ XÁC MINH); xây lại từ bài báo, không cần mã gốc. Không có claim y tế/quy định.
- **Evidence against:** Ko 2009 Table 1: trung vị số câu "why didn't" người dùng thực sự bấm = 0 (w1 xác minh) → chính dạng câu hỏi làm nên tên dự án ít được dùng. App demo nhỏ làm lợi thế của Whyline (codebase lớn 150k LOC) biến mất. Overhead instrument trên app React thật chưa đo.
- **Unverified assumptions:** agent + DevTools MCP không giải được 5 bug nhanh như vậy; overhead ≤2×; giám khảo phân biệt được "tất định" với "LLM đoán".
- **Scores 1–5:**
  - Value 3 — nỗi đau có thật nhưng agent đang gặm dần.
  - Gap 4 — không có Whyline web đang duy trì.
  - Feasibility 3 — instrument event pipeline + slice trong 4 ngày là sát.
  - Kiroween fit 4 — nguyên mẫu nghiên cứu bỏ hoang, rõ ràng.
  - Research credibility 4 — hiệu ứng lớn, nhưng n=9/20, chưa replication độc lập.
  - Reproducibility 3 — chỉ tái hiện được trên bug cài sẵn.
  - Differentiation 3 — phụ thuộc kết quả so với agent.
  - Beneficiary evidence 2 — chưa có first-person 2026.
  - Demo strength 5 — "hỏi app vì sao" rất dễ hiểu trong 3 phút.
- **Verdict: CONDITIONAL.** Điều kiện: trên 5 bug demo, Whyline phải thắng (đúng hơn hoặc ít bước hơn rõ rệt) so với coding agent + `chrome-devtools-mcp`. **Test rẻ nhất (≈1 giờ):** viết 5 bug, đưa cho agent với mô tả triệu chứng, đếm số bug agent tìm đúng ở lần đầu; nếu agent ≥4/5 thì đổi pitch sang "giải thích tất định có bằng chứng" hoặc bỏ.

---

## 2. P1:K1-O2 · Debugger Canvas / Code Bubbles (gộp K3-017 Pip)

Gộp vì cả hai là "công cụ hiểu hành vi chương trình đã có số liệu nhưng không vào IDE/observability chính". Gộp làm card yếu hơn chứ không mạnh hơn.

- **Research:**
  - Bragdon et al., Code Bubbles, CHI 2010 (OpenAlex 202 cites theo k1); Debugger Canvas, ICSE 2012. Abstract không có hiệu ứng thời gian; đánh giá định tính 23 lập trình viên (k1, SN — PDF chưa mở). Không có replication. M3.
  - Reynolds et al., *Pip: Detecting the Unexpected in Distributed Systems*, NSDI 2006: áp dụng cho FAB, SplitStream, Bullet, RanSub, "We found 18 bugs and fixed most of them" (ĐÃ XÁC MINH, Section 5 + Table 2, https://www.usenix.org/legacy/event/nsdi06/tech/full_papers/reynolds/reynolds_html/index.html). Không có baseline so sánh (không đối chứng với công cụ khác). Test-of-Time NSDI '16 (theo K3, chưa mở lại). (S3A-C7)
- **Is it dead?** **Không.** `StevenReiss/bubbles` (Code Bubbles IDE): push 2026-11-20, commit 2026-11-16/18/20 ("Add debugging to find slow cause on multiple line indent edits") — ĐÃ XÁC MINH qua API. Tác giả gốc vẫn duy trì. Chỉ Debugger Canvas (VS 2010 DevLabs) là chết. (S3A-C8) → G1 "dead thing" chỉ đúng một nửa.
- **Problem & beneficiaries:** dev phải nhảy file khi theo call stack. First-person 2026: không tìm thấy (search chỉ ra HN "Show HN: Haystack" 2024 với thảo luận nhiệt tình — https://hn.svelte.dev/item/41068719, SN). Pip: kỹ sư hệ phân tán muốn khẳng định "hành vi kỳ vọng" trên trace.
- **Practice status:** Canvas IDE: Haystack Editor (YC, infinite canvas, 1.290 stars, PolyForm Strict / NOASSERTION, **push cuối 2025-02-17** — có vẻ đã chững, ĐÃ XÁC MINH qua API). Pip-style: **Tracetest** (kubeshop/tracetest, 1.329 stars, release v1.7.1 2024-10-10, push 2025-06-03; tutorial 2026-02 từ OneUptime vẫn dùng — SN) làm đúng việc "assert trên span OpenTelemetry". (S3A-C9)
- **Why the gap exists:** Debugger Canvas gắn VS Ultimate 2010 (BIZ/nền tảng). Code Bubbles thì vẫn sống nhưng là IDE Java riêng, ít người dùng (39 stars) → thị trường không kéo, không phải thiếu hạ tầng (SUY LUẬN). Haystack — một startup YC làm đúng ý tưởng — dường như đã chững sau ~1 năm: bằng chứng **chống** nhu cầu (SUY LUẬN, cần kiểm tra thông báo chính thức).
- **What changed:** canvas web rẻ; LLM có thể chọn "working set". Nhưng Haystack đã thử đúng combo canvas + AI copilot.
- **Resurrection fit:** yếu — Code Bubbles đang được duy trì; Pip có hậu duệ (Tracetest). 2/5.
- **4-day PoC:** canvas web đọc trace JSON (stack, biến) và xếp bubble; tiêu chí: người xem chỉ ra hàm làm giá trị thành null mà không mở >1 file. Dễ bị chấm là mock vì không gắn debugger thật.
- **Strongest alternative:** VS Code debugger + agent; Haystack (canvas); Code Bubbles chính nó; Tracetest cho Pip.
- **Same-contest rivals:** không thấy entry Kiroween về canvas debugger (web search "Kiroween debugger" chỉ ra 2 debugger AI ở card 1).
- **Licence/legal:** Code Bubbles repo không có license trong API (`license: None`) → không được dùng mã; Haystack PolyForm Strict (không dùng được); k1 ghi rủi ro bằng sáng chế Microsoft (chưa đọc claims). Tracetest: NOASSERTION trong API (README nói open source — CHƯA RÕ giấy phép cụ thể).
- **Evidence against:** không có hiệu ứng định lượng cho canvas; tác giả gốc còn duy trì; startup làm đúng việc đã chững; Pip bị Tracetest phủ.
- **Unverified assumptions:** Haystack thật sự ngừng (mới chỉ thấy push cuối 2025-02).
- **Scores 1–5:** Value 2 (không có số lợi ích) · Gap 2 (Code Bubbles sống, Haystack/Tracetest có) · Feasibility 3 · Kiroween fit 2 (không thật chết) · Research credibility 2 (canvas) / 4 (Pip) · Reproducibility 2 · Differentiation 2 · Beneficiary evidence 1 · Demo strength 3.
- **Verdict: WEAK.** Lý do chính: thứ "đã chết" không chết (Code Bubbles commit 2026-11-20) và các phiên bản thương mại/OSS gần nhất (Haystack, Tracetest) đã làm phần lõi.

---

## 3. D3-064 · OpenCFU — đếm khuẩn lạc trong trình duyệt

- **Research:** Geissmann, *OpenCFU…*, PLoS ONE 2013, DOI 10.1371/journal.pone.0054072 (arXiv 1210.5502). ĐÃ XÁC MINH (bản ar5iv HTML, phần Results): 19 đĩa *S. aureus* 10–1000 khuẩn lạc, 7 người đếm làm tham chiếu (trung vị); NICE và ImageJ macro lệch có hệ thống (độ dốc −34,56%, p=4,52·10⁻⁵ và −10,15%), OpenCFU không lệch đáng kể (2,58%, p=0,169); với bọt khí, NICE/IJM đếm nhầm theo số bọt (R²=0,66/0,65), OpenCFU R²=0,00; thời gian ảnh 1,6×1,6 kpx: 0,69 s vs 1,22 s vs 3,0 s. Baseline = NICE và macro Cai et al. M3–M4. Replication độc lập: không tìm thấy trong vòng này (có nhiều bài so sánh counter khác dẫn OpenCFU — SN, chưa mở). (S3A-C10)
- **Is it dead?** **Không hẳn.** `qgeissmann/OpenCFU`: 90 stars, GPL-3.0, release 4.0.0 ngày 2020-11-09, push cuối 2023-06-07, không archived (ĐÃ XÁC MINH). Mô tả D3 "abandoned 2013 SourceForge" là **sai**. Khó cài là thật: issue #27 "It took me a long time to get OpenCFU installed… OpenCV version" (TRẢI NGHIỆM NGƯỜI DÙNG, https://www.github.com/qgeissmann/OpenCFU/issues/27, ngày CHƯA RÕ — SN từ search snippet); gist ghi "OpenCFU doesn't compile on OS.X without some changes to the makefile" (SN). (S3A-C11)
- **Problem & beneficiaries:** phòng lab vi sinh/giảng dạy đếm CFU bằng tay. First-person 2025–2026 về nhu cầu: chỉ có hai trải nghiệm cài đặt ở trên; không thấy bài Reddit/forum 2026 (tìm qua web search, không quét r/labrats).
- **Practice status:** M4–M5 ở cả ngành: **WeCFU** — "browser-based CFU counter", review detection, export CSV, demo Hugging Face, backend FastAPI (WeStrainGroup/WeCFU, push 2026-11-13, 1 star — ĐÃ XÁC MINH qua API, mô tả SN); app thương mại (Promega Colony Counter app, Synbiosis — chưa mở); nhiều repo Python/Android (Colonizer, CFUCounter). Điện thoại có camera + app sẵn. (S3A-C12)
- **Why the gap exists:** thật ra không có gap lớn: đếm khuẩn lạc là bài toán đã bị nhiều tool hấp thụ (AB). Phần còn lại "chạy hoàn toàn client-side, không cài" là UX nhỏ.
- **What changed:** OpenCV.js/WASM cho phép port thuật toán OpenCFU (threshold đa mức + lọc hình tròn) vào trình duyệt.
- **Resurrection fit:** 2/5 — "port C++ GPL sang WASM" là thật nhưng OpenCFU chưa chết, và kết quả trông giống mọi counter khác.
- **4-day PoC:** trang tĩnh OpenCV.js: chụp/tải ảnh đĩa → đếm → sửa tay → CSV. Tiêu chí: trên ảnh đĩa công khai (cần tìm dataset có nhãn — chưa xác minh tồn tại với licence mở; AGAR dataset là ứng viên, CHƯA RÕ licence), sai số trung vị ≤5% so với nhãn và kháng bọt khí như bài gốc. Video: chụp đĩa bằng điện thoại → số đếm trong 1 s.
- **Strongest alternative:** WeCFU (browser), app điện thoại thương mại, chính OpenCFU 4.0.0.
- **Same-contest rivals:** web search "Kiroween" + colony: không ra kết quả (2025/2026).
- **Licence/legal:** OpenCFU GPL-3.0 → port phải GPL-3.0 (được, nhưng phải công bố mã). Kết quả đếm dùng cho QC dược/thực phẩm có thể chạm GMP/ISO 7218 validation → chỉ được demo "giáo dục/nghiên cứu", không claim thay đếm có kiểm định. Không phải thiết bị y tế (SUY LUẬN).
- **Evidence against:** tiền đề "đã chết" sai; WeCFU 2026 làm gần đúng việc; giá trị đổi mới thấp với giám khảo; cần dataset có nhãn mới đo được.
- **Unverified assumptions:** có dataset ảnh đĩa có nhãn với licence mở; OpenCV.js đủ nhanh trên điện thoại.
- **Scores 1–5:** Value 3 · Gap 1 · Feasibility 5 · Kiroween fit 2 · Research credibility 4 (số rõ, n=19, chưa replication) · Reproducibility 4 · Differentiation 1 · Beneficiary evidence 2 · Demo strength 3.
- **Verdict: WEAK.** Lý do: không có khoảng trống — OpenCFU vẫn phát hành 2020 và counter trên trình duyệt (WeCFU) đã có.

---

## 4. D3-060 · Taverna → CWL/Nextflow

- **Research:** Wolstencroft et al., NAR 2013, DOI 10.1093/nar/gkt328 (OpenAlex 826 cites; Europe PMC 195, PMC3692062). Abstract (ĐÃ XÁC MINH qua Europe PMC REST): "several thousand different tools", workflow chia sẻ trên myExperiment. Đây là bài công cụ, không có hiệu ứng định lượng. Bản PDF Cardiff trả về HTML, không mở được. Liên quan trực tiếp: Zhao et al., *Why workflows break — Understanding and combating decay in Taverna workflows*, IEEE eScience 2012, DOI 10.1109/escience.2012.6404482 (125 cites, ĐÃ XÁC MINH metadata qua OpenAlex). Con số decay: slide tác giả "91% failure" cho workflow 2007–2009, nguồn thứ cấp "as much as 80% failed" — **TRANH CÃI/SN**, chưa mở PDF. (S3A-C13)
- **Is it dead?** **Có.** Incubator: "The Taverna podling retired on 2020-02-20" (https://incubator.apache.org/projects/taverna.html — SN qua search); eScience Lab thông báo 2020-03-12 cộng đồng bỏ phiếu rút (https://esciencelab.org.uk/announcements/2020/03/12/taverna-retirement/ — SN). `apache/incubator-taverna-engine` archived=true, Apache-2.0 (ĐÃ XÁC MINH). myexperiment.org/workflows trả HTTP 403 cho curl (không kết luận được là chết; có thể chặn bot). Kế nhiệm thực tế: Galaxy, Nextflow, Snakemake, CWL — làm cùng việc tốt hơn. (S3A-C14)
- **Problem & beneficiaries:** ai cần chạy lại workflow Taverna cũ (tái lập nghiên cứu)? Một bài arXiv 2404.00420 phân tích 2.910 workflow Taverna trên myExperiment đến 12/2021 (SN) — dùng như **dataset**, không phải người cần chạy lại. First-person "tôi cần chạy lại t2flow": **không tìm thấy** (web search; chưa quét Biostars/Galaxy help).
- **Practice status:** converter t2flow→CWL **không tồn tại**: TAVERNA-881 "save as CWL" vẫn To Do; `tavlang` chỉ xuất wfbundle/json/robundle/structure; chiều ngược (CWL→Taverna) có module `taverna-scufl2-cwl` (SN từ JIRA/googlesource). M0 cho đúng việc.
- **Why the gap exists:** (1) giá trị chuyển đổi thấp vì phần lớn processor là SOAP/WSDL/BioMoby service bên thứ ba đã tắt — chính bài Zhao 2012 nói "volatile third-party resources" là nguyên nhân chính (SN); chuyển cấu trúc sang CWL không làm service sống lại. (2) Cộng đồng đã sang Galaxy/Nextflow từ trước 2020. → Gap tồn tại vì **không ai cần** (SE/BIZ), không vì thiếu công nghệ. (S3A-C15, SUY LUẬN có căn cứ)
- **What changed:** LLM có thể đọc XML t2flow và đề xuất tool hiện đại thay thế từng service (ví dụ BLAST SOAP → bioconda blast). Đây là phần duy nhất có thể mới.
- **Resurrection fit:** honest về "chết" (4/5), nhưng sản phẩm là converter → giám khảo khó thấy.
- **4-day PoC:** parser t2flow (XML) → đồ thị → CWL skeleton; LLM ánh xạ service chết sang tool bioconda; chạy được 1 workflow nhỏ bằng `cwltool`. Tiêu chí: trong 20 workflow ngẫu nhiên từ myExperiment (nếu tải được — 403 là rủi ro), ≥X% ra CWL hợp lệ (`cwltool --validate`) và ≥1 chạy ra kết quả sinh học tương đương. Video: graph Taverna cũ → graph mới → kết quả chạy.
- **Strongest alternative:** viết lại tay workflow trong Galaxy/Nextflow; nf-core pipelines có sẵn cho phần lớn phân tích omics phổ biến.
- **Same-contest rivals:** Kiroween 2025 có nhiều entry "legacy code → modern" (CodeArchaeologist, PunchRevive — https://devpost.com/software/codearchaeologist, https://devpost.com/software/punchrevive, SN) → khung "converter hồi sinh" không mới với giám khảo.
- **Licence/legal:** mã Taverna Apache-2.0 (dùng được); workflow trên myExperiment licence từng cái (thường CC-BY-SA, CHƯA RÕ); không có claim y tế.
- **Evidence against:** service chết; không thấy người cần; myExperiment chặn curl; demo khó làm hấp dẫn.
- **Unverified assumptions:** tải được hàng loạt t2flow; tồn tại workflow chỉ dùng tool local/beanshell để chạy lại được.
- **Scores 1–5:** Value 1 · Gap 3 · Feasibility 3 · Kiroween fit 3 · Research credibility 3 · Reproducibility 2 · Differentiation 2 · Beneficiary evidence 1 · Demo strength 2.
- **Verdict: WEAK** (gần DEAD). Lý do: chuyển đổi cấu trúc không cứu được workflow vì các web service nó gọi đã chết, và không thấy ai cần chạy lại.

---

## 5. P1:K1-O1 · CoScripter — hướng dẫn web vừa đọc vừa chạy

- **Research:** Leshed et al., CHI 2008, DOI 10.1145/1357054.1357323; triển khai >10 tháng tại IBM, >50 nhân viên tự dùng (k1, từ abstract — SN; PDF chưa mở). Không có effect size, không có nhóm đối chứng. Replication: các hậu duệ học thuật (Koala, ActionShot) cùng nhóm IBM — không phải replication độc lập. M3.
- **Is it dead?** Có: `jeffnichols-ibm/coscripter-extension` 19 stars, push cuối 2013-10-04, NOASSERTION (ĐÃ XÁC MINH); Firefox XUL đã bị loại bỏ (Firefox 57, 2017 — kiến thức chung, SN). Nhưng **chức năng** đã có người kế nhiệm.
- **Problem & beneficiaries:** nhân viên làm form lặp lại, cần chia sẻ how-to. First-person 2026: không tìm (k1 cũng không có).
- **Practice status:** M4–M5. Search Chrome Web Store/AMO (2026-11-29, mô tả của vendor — SN): **EasyAgent** (Firefox) lưu thao tác thành bước "in plain English, like 'Type into email' or 'Click Save'" và phát lại theo từng dòng bảng tính; **Browser Autopilot** (Chrome) có step editor sửa/sắp xếp/phát lại; Testsigma/BugBuster/Screenmate Recorder biến thao tác thành "human-readable test steps"; Automa (k1: 21.731 stars); Power Automate Desktop. (S3A-C16) → đúng "artifact kép" mà k1 nói là khoảng trống còn lại đã có sản phẩm làm.
- **Why the gap exists:** đã không còn gap (AB). CoScripter chết theo nền tảng XUL; ý tưởng sống tiếp trong recorder + LLM agents.
- **What changed:** LLM sinh câu từ thao tác — nhưng chính các extension trên đã dùng điều đó.
- **Resurrection fit:** 3/5 — chết thật, nhưng hồi sinh ra một thứ trông giống hàng chục extension hiện có.
- **4-day PoC:** như k1: ghi → câu sửa được → phát lại trên site biến thể. Tiêu chí: script sửa một dòng chạy được trên phiên bản form đổi layout. Không đủ khác EasyAgent.
- **Strongest alternative:** EasyAgent / Browser Autopilot / Automa / Power Automate; browser agents (computer-use) chạy thẳng từ câu tự nhiên.
- **Same-contest rivals:** không tìm riêng; khung "web automation + AI" rất đông ngoài contest.
- **Licence/legal:** repo NOASSERTION → không dùng mã. Script chứa đăng nhập = rủi ro bảo mật; PoC không lưu credential.
- **Evidence against:** sản phẩm hiện có làm đúng cơ chế; nghiên cứu không có số đo lợi ích; người dùng 2026 có thể dùng agent thay vì script.
- **Unverified assumptions:** mô tả của các extension là đúng (chưa cài thử — quy tắc cấm cài).
- **Scores 1–5:** Value 3 · Gap 1 · Feasibility 4 · Kiroween fit 3 · Research credibility 2 · Reproducibility 3 · Differentiation 1 · Beneficiary evidence 1 · Demo strength 3.
- **Verdict: WEAK.** Lý do: "câu chữ vừa đọc vừa chạy" đã có trong nhiều extension 2026 (EasyAgent, Browser Autopilot, Testsigma recorder).

---

## 6. D3-043 · IRAF → Python/WASM (gộp D3-063 QIIME 1 và D3-055 RasMol)

Gộp vì cùng dạng "dịch script/định dạng của công cụ khoa học cũ sang hệ sinh thái mới". Cả ba đều bị kiểm tra G1 ("có thật chết không") đánh trượt.

- **Research:** Tody, *The IRAF Data Reduction and Analysis System*, Proc. SPIE 1986, DOI 10.1117/12.968154; Caporaso et al., QIIME, Nat. Methods 2010; Sayle & Milner-White, RasMol, TIBS 1995. Đây là bài công cụ, không có hiệu ứng để replicate. M4–M5 lúc đỉnh.
- **Is it dead?**
  - **IRAF: KHÔNG.** `iraf-community/iraf` release **v2.18.2 ngày 2026-09-09**, push 2026-09-25, 182 stars; `iraf-community/pyraf` push 2026-10-06 (ĐÃ XÁC MINH qua API). NOIRLab tự phát hành IRAF v2.18 (2024) để duy trì pipeline Gemini (https://iraf.noirlab.edu/ — SN). Mô tả D3 "retired by NOAO in 2013" không tìm được nguồn: NOAO release lớn cuối là 2.16 (3/2012) theo Wikipedia (SN). Cộng đồng tự khuyên "không bắt đầu dự án mới bằng IRAF" (iraf-community.github.io — SN). (S3A-C17)
  - **QIIME 1: có**, ngừng hỗ trợ từ 1/2018, `biocore/qiime` archived=true, GPL-2.0 (ĐÃ XÁC MINH); nhưng QIIME 2 nhận BIOM table trực tiếp và có tài liệu chuyển đổi (SN). (S3A-C18)
  - **RasMol: gần chết** (rasmol/rasmol push 2018-10-24, 2 stars — ĐÃ XÁC MINH; release 2.7.5 năm 2009, Debian vẫn đóng gói 2.7.6.0 — SN), **nhưng** Jmol/JSmol (HTML5) hiểu "essentially all of the Rasmol/Chime commands" (trang ĐH Wisconsin–Eau Claire, chương "RasMol/Chime Scripts" của Jmol User Guide — SN), Jmol 16.x vẫn phát hành 2025–2026 (SN). Trang dạy học cũ có thể chuyển sang JSmol bằng thay thẻ nhúng. (S3A-C19)
- **Problem & beneficiaries:** nhà thiên văn còn script CL cũ; lab vi sinh còn dữ liệu QIIME 1; giáo viên có trang Chime cũ. First-person 2025: một thread physicsforums "IRAF 2025?" (https://www.physicsforums.com/threads/iraf-2025.1080203 — SN, chưa mở). Không thấy nhu cầu cấp thiết chưa được đáp ứng.
- **Practice status:** IRAF M4 (community + PyRAF có khả năng "translate CL scripts into Python scripts", pyraf.readthedocs.io — SN; STScI 2018 đã gỡ phụ thuộc IRAF và viết lại công cụ sang Astropy); QIIME 2 M5; Jmol/JSmol M4.
- **Why the gap exists:** không có gap — kế nhiệm đã làm (AB). Phần dịch tự động CL→Astropy thuần là phần nhỏ; người dùng còn lại tiếp tục dùng IRAF vẫn chạy.
- **What changed:** LLM dịch code (Argonne 2025 nghiên cứu Fortran→C++, arXiv 2410.24119 — SN). Áp dụng cho CL→Astropy là khả thi nhưng là "AI code migration" chung chung.
- **Resurrection fit:** IRAF 1/5 (không chết), QIIME 1 3/5, RasMol 2/5 (đã được JSmol hồi sinh).
- **4-day PoC (nếu cố):** dịch 10 script CL mẫu (imcombine/ccdproc) sang Astropy/ccdproc, so FITS output theo từng pixel với IRAF thật. Tiêu chí: ≥8/10 cho kết quả trong sai số float. Đòi cài IRAF để có ground truth → nặng.
- **Strongest alternative:** IRAF community 2.18.2 + PyRAF; ccdproc/photutils; QIIME 2 import; JSmol.
- **Same-contest rivals:** Kiroween 2025 có nhiều "legacy code → modern" (CodeArchaeologist, PunchRevive — SN). Không thấy entry về IRAF/QIIME/RasMol.
- **Licence/legal:** IRAF NOASSERTION trong API (license gốc MIT-like của NOAO — CHƯA RÕ); QIIME GPL-2.0; RasMol GPL/RASLIC (SN). Không có claim y tế.
- **Evidence against:** tiền đề chết sai cho IRAF; RasMol đã có JSmol; QIIME đã có đường chuyển chính thức; converter khó demo.
- **Unverified assumptions:** còn nhóm đáng kể không thể chuyển được.
- **Scores 1–5:** Value 2 · Gap 1 · Feasibility 3 · Kiroween fit 1 · Research credibility 3 (bài công cụ, cites cao) · Reproducibility 2 · Differentiation 1 · Beneficiary evidence 1 · Demo strength 2.
- **Verdict: DEAD.** Lý do: IRAF vẫn phát hành (v2.18.2, 2026-09-09) và RasMol/QIIME 1 đã có kế nhiệm làm đúng việc dịch/hiển thị.

---

## Nơi đã tìm (cho kiểm tra 3 và 5)
- Web search (standard) các truy vấn: "Kiroween hackathon Devpost resurrection debugger OR workflow OR colony OR IRAF"; Taverna CWL converter; browser colony counter; Jmol RasMol scripts; Haystack canvas; Tracetest status; Replay.io status; QIIME 1 retired; OpenCFU install problems; IRAF retirement; plain-English web recorder extensions; Whyline JavaScript; IRAF CL→Python; Pip NSDI.
- GitHub REST API cho 16 repo (liệt kê trong card).
- Europe PMC REST (Taverna abstract), OpenAlex API (Zhao 2012), ar5iv (OpenCFU), USENIX HTML (Pip).
- **Không** quét: Reddit (r/labrats, r/webdev, r/bioinformatics), Biostars, Devpost gallery Kiroween 2026 đầy đủ. Beneficiary evidence vì vậy yếu ở mọi card.

## failures
- PDF Taverna (orca.cardiff.ac.uk) trả về HTML thay vì PDF → không đọc toàn văn; dùng abstract Europe PMC.
- Không mở PDF Zhao 2012 (IEEE paywall) → số 80%/91% decay chỉ SN, ghi TRANH CÃI.
- myexperiment.org/workflows trả 403 cho curl.
- rasmol.org không trả nội dung qua curl (timeout/rỗng).
- `attic.apache.org/projects/taverna.html` 404 (Taverna là podling, ở trang Incubator).
- Không mở lại PDF Whyline/Code Bubbles/CoScripter; số liệu dẫn từ w1/k1 được gắn nhãn tương ứng.
- Không quét forum (Reddit/Biostars) vì time box 45 phút.
- Không gặp chỉ thị đáng ngờ trong nội dung tải về.
