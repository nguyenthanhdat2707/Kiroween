# Findings — w1 (Lane L1: Shelved Academic Research Prototypes, 1965–2018)

Ngày hoàn thành: 2026-11-29. Phạm vi khảo sát: các nguyên mẫu nghiên cứu học thuật giai đoạn 1965–2018 có bằng chứng thực nghiệm nhưng bị xếp xó hoặc ngừng phát triển, đối chiếu với trạng thái thực hành và công nghệ 2026.

---

## 1. Bức tranh nghiên cứu (Lane L1)

Khảo sát các dòng nghiên cứu HCI, End-User Programming, Information Visualization, Intelligent Tutoring và Accessibility (CHI, UIST, ASSETS, ICSE, SIGIR, Cognitive Science) giai đoạn 1965–2018 cho thấy **phần lớn ý tưởng từng được xem là "bị lãng quên" thực ra đã được hấp thụ vào sản phẩm 2026** (ví dụ: *Code Bubbles* → Haystack / Code Canvas / `infinite_canvas_vscode`; *Emotive Captions* → Google Expressive Captions trên Android 2024 & YouTube 2025–2026; *Fluid Documents* → Semantic Reader & Paper Plain 2023; *BUGGY* → Eedi Misconceptions Graph; *The Angle Mouse* → SteadyMouse / ShakeFree Mouse; *Spatial Hypertext* → Heptabase / Obsidian Canvas / Miro AI; *Scatter/Gather* → GPTopic / Nomic Atlas). Một số ý tưởng khác chết vì **tự thân thiết kế có lỗi nhận thức/vận động** ngoài phòng lab (như *Speed-Dependent Automatic Zooming* gây overshoot và mất ổn định không gian, hay *Fisheye Menus* làm mục tiêu di chuyển dưới con trỏ).

Cụm nhỏ thực sự còn **khoảng trống Research–Practice rõ rệt** rơi vào các nguyên mẫu từng chứng minh hiệu quả ở mức **M1–M3**, nhưng bị bỏ vì **rào cản hạ tầng thực thi hoặc cá nhân hóa quá đắt đỏ ở thời điểm công bố** — những rào cản mà trình duyệt 2026 (`AudioWorklet`, WebAssembly, Proxy/AST sandbox, Accessibility Tree, `Gamepad API`) kết hợp với mô hình nhẹ / LLM có thể tháo gỡ:
1. **Điều khiển tương tự liên tục bằng giọng không lời** (*Vocal Joystick / VoiceDraw*, 2005–2011): thực hành 2026 mới dừng ở lệnh rời rạc (Talon, Voice Access) hoặc tracking khuôn mặt qua webcam (Project Gameface).
2. **Gỡ lỗi nhân quả phản thực tế "Why didn't..."** (*Whyline / Crystal*, 2004–2009): DevTools 2026 & Replay.io giải quyết time-travel và CSS override, nhưng chưa có truy vết nhân quả đa lớp cho tương tác bị chặn/mất tác dụng.
3. **Tái tổng hợp giao diện theo năng lực vận động đo được** (*SUPPLE / SUPPLE++*, 2007–2010): bị kẹt vì đòi hỏi đặc tả UI trừu tượng từ dev, kể cả hậu duệ `ABD-MT` (2024).
4. **Nhập liệu unistroke ổn định trên cần gạt/gamepad** (*EdgeWrite Joystick*, 2003–2004) và **Điều hướng sơ đồ node-link web kèm âm thanh** (*AudioGraf / PLUMB*, 1996–2005, đã thu hẹp sau khi kiểm tra `umwelt-data/olli`).

---

## 2. Candidate Cards (Xếp hạng từ cao xuống thấp)

### W1-O1 · Vocal Joystick & VoiceDraw (Điều khiển con trỏ & vẽ liên tục bằng âm sắc nguyên âm / cao độ / độ to trong trình duyệt)
- **Research**:
  - Bilmes et al. (2005), *The Vocal Joystick: A Voice-Based Human-Computer Interface for Individuals with Motor Impairments*, HLT/EMNLP 2005, pp. 995–1002 ([PDF](https://aclanthology.org/H05-1125.pdf) — **ĐÃ XÁC MINH**).
  - Harada, Wobbrock, Landay (2007), *VoiceDraw: A Voice-Driven Hands-Free Drawing Application*, ACM ASSETS ’07 ([PDF](https://faculty.washington.edu/wobbrock/pubs/assets-07.03.pdf) — **ĐÃ XÁC MINH**).
  - Harada, Wobbrock, Malkin, Bilmes, Landay (2009), *Longitudinal study of people learning to use continuous voice-based cursor control*, ACM CHI ’09 ([PDF](https://faculty.washington.edu/wobbrock/pubs/chi-09.03.pdf) — **ĐÃ XÁC MINH**).
  - *Maturity*: **M2–M3** (nhiều nghiên cứu định lượng + nghiên cứu dọc + engine C++ v1.0 năm 2011).
  - *Key results* (**ĐÃ XÁC MINH** từ 3 PDF):
    - HLT 2005 (n=7 người bình thường): độ trễ đổi hướng ~60ms; ban đầu chậm hơn chuột 4x–9x.
    - ASSETS 2007 (nghiên cứu thực địa 2 tuần với họa sĩ khuyết tật vận động + triển lãm công cộng n=99): bức tranh tự do hoàn thành trong **3 giờ** so với ước tính **~9 giờ** bằng MS Paint + Dragon Dictate (~3x nhanh hơn); hiệu chỉnh ban đầu chỉ mất **18 giây** (2 giây/nguyên âm).
    - CHI 2009 (nghiên cứu dọc 10 buổi, tổng 99 giờ, n=9 hoàn thành: 5 suy giảm vận động MI, 4 không suy giảm NMI): cuối buổi 10, NMI đạt **1.64 bits/s** (ngang mức expert 1.65 bits/s), MI đạt **1.17 bits/s** (70% NMI; P03 và P04 đạt ngang/vượt chuột cá nhân và tới 75% & 61% touchpad ưa thích; chuột baseline trong nhóm đạt 3.9–6.2 bits/s).
  - *Replication status*: Chưa thấy tái lập độc lập quy mô lớn ngoài nhóm UW (Malkin et al. 2011 *Computer Speech and Language* đóng gói engine v1.0; nhiều công trình trích dẫn như Voice Games 2011).
- **Problem it solves & who benefits**:
  - Người khuyết tật vận động chi trên nặng (liệt tủy cổ, ALS, bại não, RSI nặng) hoặc nghệ sĩ/nhạc sĩ muốn điều khiển **liên tục 2D + biến thiên nét/tham số** mà không dùng tay hay phần cứng đắt tiền (eye-tracker, sip-and-puff). Trong `chi-09.03.pdf` (p.85) dẫn nguồn thứ cấp năm 2009: hơn 250.000 người tổn thương tủy sống tại Mỹ (47% liệt tứ chi, ~70% thất nghiệp); tỷ lệ hiện tại 2026 **CHƯA RÕ**. Nhóm hưởng lợi rõ nhất trong 2026 là người **không dùng được tracking khuôn mặt/đầu** (liệt cơ mặt/cổ, nằm ngửa, thiếu ánh sáng webcam) hoặc muốn **vẽ/sáng tạo nghệ thuật nét mượt** (`VoiceDraw`).
- **Practice status**: **M0–M1 (M3 bị bỏ rơi)** — Không tìm thấy công cụ trình duyệt hay desktop duy trì hoạt động trên GitHub/web cho continuous vowel-formant + pitch cursor/drawing control (đã kiểm tra GitHub, Google Project Gameface, Talon Voice, Voice Access). Các công cụ 2026: **Google Project Gameface** (dùng webcam 478 điểm mốc khuôn mặt, cần cử động đầu/mặt), **Talon Voice** (lệnh giọng rời rạc + tiếng tặc/xì + Tobii eye-tracker phần cứng), **Google Voice Access** (lệnh rời rạc + lưới số). Không công cụ nào cho điều khiển liên tục đa bậc tự do bằng âm sắc nguyên âm + cao độ.
- **Why the gap exists (ĐÃ XÁC MINH trong PDF gốc)**:
  1. Engine gốc viết bằng C++/HMM gắn chặt driver chuột Windows XP và yêu cầu cài đặt thủ công (`H05-1125.pdf`, `assets-07.03.pdf`).
  2. Bộ nguyên âm tiếng Anh cố định (`a`, `ɑ`, `ɨ`) xung đột với phương ngữ người dùng (`chi-09.03.pdf` p.354).
  3. Ánh xạ độ to (loudness) sang tốc độ con trỏ thiếu ổn định theo hướng và gây mệt mỏi thanh quản (`chi-09.03.pdf` p.354–355; `H05-1125.pdf`).
  4. Thiếu vòng phản hồi thị giác tức thời về độ tin cậy nhận diện âm và mức âm lượng (`chi-09.03.pdf` p.355).
- **What changed so it is doable now**:
  - Trình duyệt 2026 có sẵn **WebAudio `AudioWorklet` + WASM/DSP** trích xuất formant F1/F2, MFCC, cao độ (YIN) và năng lượng RMS với độ trễ ~10ms, không cần cài driver OS; quan trọng hơn, **18 giây tự hiệu chỉnh theo âm riêng của người dùng** (cho phép chọn 4–8 âm/tiếng ngân bất kỳ phù hợp giọng & ngôn ngữ bản địa) + **vòng radar phản hồi độ tin cậy trực tiếp** giải quyết trực diện lỗi phương ngữ và mù phản hồi của bản 2009.
- **Resurrection fit**: Rất trung thực (**5/5**) — trực tiếp hồi sinh nghiên cứu trợ năng 2005–2011 đã tắt ngấm thành ứng dụng web không cần cài đặt.
- **4-day PoC**:
  - Dựng **Web VoiceDraw & Analog Voice Studio**: hiệu chỉnh 4/8 âm cá nhân trong ~18 giây -> hiển thị la bàn nguyên âm kèm vòng tự tin -> chế độ **VoiceDraw Canvas** (hướng vẽ theo âm sắc nguyên âm, độ dày nét/màu theo cao độ hoặc tốc độ cố định tránh mỏi giọng, click/undo bằng âm bật ngắn) + tích hợp sẵn bài test chuẩn **Fitts' Law 2D** ngay trong app để đo throughput (bits/s) và độ trễ.
  - *Falsifiable success criterion*: Độ trễ đổi hướng ≤ 80ms; người thử tự hiệu chỉnh trong ≤ 30 giây đạt ≥ 85% độ chính xác phân loại 4 hướng và đạt **≥ 1.0 bits/s** trên bài test Fitts' Law không dùng tay.
- **Strongest existing alternative / competitor**: **Google Project Gameface** (miễn phí, mã nguồn mở, dùng webcam theo dõi đầu/mặt) và **Talon Voice + Tobii Eye Tracker**. Gameface thắng cho người có cử động đầu/cơ mặt ổn định khi duyệt WIMP thông thường, nhưng bất lực với người liệt cơ mặt/cổ, thiếu webcam/ánh sáng, hoặc nhu cầu điều khiển nét vẽ/tham số liên tục biểu cảm (`VoiceDraw`).
- **Evidence against**: Mỏi dây thanh quản và hạn chế dung tích phổi ở một số người dùng nặng (được ghi nhận trực tiếp ở P03 trong `chi-09.03.pdf` p.355: chỉ ngân 1–2 giây mỗi lượt); môi trường ồn làm giảm độ chính xác; với người không liệt mặt, Project Gameface tiện hơn và ít mệt hơn cho tác vụ bấm chuột thông thường.
- **Unverified assumptions**: Độ ổn định của trích xuất formant/MFCC qua micro laptop phổ thông trong phòng có tiếng ồn nền chưa được đo thực nghiệm trong phiên bản WebAudio.
- **Preliminary scores (1–5)**: Value `4` / Gap `5` / Feasibility `5` / Kiroween fit `5` / Research credibility `5` / Reproducibility `4` / Differentiation `4` / Beneficiary evidence `4`.

---

### W1-O2 · Web Whyline (Gỡ lỗi nhân quả phản thực tế "Why didn't click/action X change UI Y?" trên Web)
- **Research**:
  - Ko & Myers (2004), *Designing the Whyline: A Debugging Interface for Asking Questions about Program Behavior*, ACM CHI ’04, pp. 151–158 ([PDF](https://faculty.washington.edu/ajko/papers/Ko2004Whyline.pdf) — **ĐÃ XÁC MINH**).
  - Ko & Myers (2008), *Debugging Reinvented: Asking and Answering Why and Why Not Questions about Program Behavior*, ICSE ’08, pp. 301–310 ([PDF](https://faculty.washington.edu/ajko/papers/Ko2008JavaWhyline.pdf) — **ĐÃ XÁC MINH**).
  - Ko (2009), *Finding Causes of Program Output with the Java Whyline*, ACM CHI ’09, pp. 1569–1578 ([PDF](https://faculty.washington.edu/ajko/papers/Ko2009JavaWhylineUI.pdf) — **ĐÃ XÁC MINH**).
  - Myers, Weitzman, Ko, Chau (2006), *Crystal: Answering why and why not questions in user interfaces*, ACM CHI ’06 (+30% tasks, 20% faster, dẫn trực tiếp trong `Ko2008JavaWhyline.pdf` p.301 — **ĐÃ XÁC MINH qua trích dẫn tác giả**).
  - *Maturity*: **M2–M3** (tái lập qua 3 nguyên mẫu Alice, Java, Crystal; Java Whyline đã mở mã nguồn năm 2016 và làm baseline trong các nghiên cứu như Microbat).
  - *Key results* (**ĐÃ XÁC MINH** từ 3 PDF):
    - CHI 2004 (Alice, n=9: 4 Without, 5 With; 6 kịch bản lỗi giống nhau): nhanh hơn **7.8x** ($F_{1,5}=12.64, p<.02$) và hoàn thành nhiều hơn **40% tác vụ** ($M=3.20$ vs $2.25$, $t(7)=3.0, p<.02$).
    - ICSE 2008 / CHI 2009 (Java ArgoUML 150k LOC, n=20: 10 Whyline vs 10 Eclipse control): Task 1 hoàn thành **10/10 vs 3/10** ($\chi^2=10.6, p<.05$), nhanh hơn **2x** ($t=4.5, p<.05$); Task 2 hoàn thành **4/10 vs 0/10** ($\chi^2=5, p<.05$).
- **Problem it solves & who benefits**:
  - Lập trình viên frontend / học viên học web / kỹ sư QA khi gặp lỗi UI "câm" (*bấm nút không có gì xảy ra, handler không chạy, state không đổi, modal không hiện*). Thay vì đoán mò đặt `console.log` hay breakpoint, họ bấm trực tiếp vào phần tử UI để hỏi *"Why didn't clicking this trigger state/UI update?"*. Quy mô hưởng lợi: hàng triệu web developer (CHƯA RÕ tỷ lệ phần trăm cụ thể thời gian mất cho lỗi tương tác câm so với lỗi khác).
- **Practice status**: **M2 / phân mảnh** — Firefox DevTools đã có **Inactive CSS** giải thích rule CSS vô hiệu; Chrome DevTools có **Styles/Computed**, **Async Stack Tagging**, và **Event Listener Breakpoints** (nhưng chỉ dừng *khi* handler chạy, không giải thích khi click *không* tới handler); React DevTools Profiler trả lời *"Why did this render?"*; **Replay.io** ghi time-travel trace + Replay MCP cho AI agent nhưng không dựng menu câu hỏi phản thực tế *"Why didn't Y happen?"* trên DOM/JS event pipeline.
- **Why the gap exists (ĐÃ XÁC MINH trong PDF gốc)**:
  1. Overhead ghi vết khổng lồ: `Ko2008JavaWhyline.pdf` Table 1 đo slowdown **1.7x–15.3x**, log **137.6 MB** (18.3 triệu events) cho 5.6 giây chạy ArgoUML, thời gian nạp lên tới **46.5 giây**.
  2. Hai giới hạn ngữ nghĩa được `Ko2009JavaWhylineUI.pdf` (p.1577) chỉ rõ: tên câu hỏi bám theo tên biến/hàm trong code thay vì nhận thức người dùng, và Whyline chỉ ra *method nào* gây ra nhưng không giải thích *vì sao* logic đó sai với ý định.
- **What changed so it is doable now**:
  - Phạm vi một tab/sandbox JS+DOM nhỏ hơn rất nhiều so với toàn bộ JVM; trình duyệt 2026 dùng **AST/Proxy instrumentation nhẹ cho event/state** + Web Worker lập chỉ mục nhân quả theo từng click. Ngoài ra, **LLM** giải quyết hai điểm nghẽn ngữ nghĩa năm 2009: dịch tên biến/component sang câu hỏi tự nhiên và giải thích *vì sao* lát cắt nhân quả (causal slice) xác định sẵn vi phạm ý định (tránh LLM đoán mò cả repo).
- **Resurrection fit**: Rất hợp lý (**4.5/5**) — hồi sinh đúng mô hình "Why did / Why didn't" của Whyline + Crystal (2004–2009) cho web hiện đại.
- **4-day PoC**:
  - Một **Web Whyline Playground / Dev Overlay** bọc ứng dụng React/JS mẫu có 5 lỗi tương tác thực tế được cài sẵn (lớp phủ `pointer-events`/`z-index` chặn click, `stopPropagation` ở node cha, điều kiện guard sai trong handler, stale closure/mutation không re-render, promise bị nuốt lỗi). Khi click vào phần tử UI (hoặc bấm "Tôi vừa click nút này mà X không xảy ra"), hệ thống xuất menu câu hỏi *"Why did / Why didn't"* và vẽ chuỗi nhân quả ngược từ hit-test -> DOM dispatch -> branch predicate bị rẽ sai -> state diff.
  - *Falsifiable success criterion*: Overhead runtime ≤ 2x khi ghi vết 5 kịch bản; định vị chính xác điều kiện/nhánh sai của ≥ 4/5 lỗi trong ≤ 3 cú nhấp mà không mở Console hay đặt breakpoint, và đối chiếu thời gian tìm nguyên nhân với nhóm dùng Chrome DevTools chuẩn.
- **Strongest existing alternative / competitor**: **Chrome DevTools** (+ `chrome-devtools-mcp`), **Replay.io** (+ Replay MCP), và **Claude Code / Cursor** đọc code hỏi trực tiếp.
- **Evidence against**:
  1. Trong `Ko2009JavaWhylineUI.pdf` Table 1, số câu hỏi *"why didn't"* trung vị mà người dùng thực sự bấm chỉ là **0** ở Task 1 (0–0) và **0** ở Task 2 (0–2) — tức ngay cả với Whyline, người dùng vẫn gặp khó khi dùng câu hỏi phủ định.
  2. Năm 2026, lập trình viên thường paste symptom + component vào LLM coding agent (kèm `chrome-devtools-mcp`) và nhận đáp án nhanh cho app nhỏ mà không cần cài instrumentation.
- **Unverified assumptions**: Chưa kiểm chứng liệu overhead của JS Proxy/AST instrumentation trên app React thực (>50 components) có giữ được dưới 2x hay không, và liệu deterministic causal slice + LLM có thắng nổi agent + Chrome DevTools MCP về tỷ lệ chẩn đoán đúng lần đầu.
- **Preliminary scores (1–5)**: Value `4` / Gap `4` / Feasibility `4` / Kiroween fit `4` / Research credibility `5` / Reproducibility `4` / Differentiation `3` / Beneficiary evidence `4`.

---

### W1-O3 · SUPPLE++ Client-side Web UI Re-Synthesizer (Tự động tái cấu trúc giao diện web theo năng lực vận động đo được)
- **Research**:
  - Gajos, Wobbrock, Weld (2007), *Automatically generating user interfaces adapted to users' motor and vision capabilities*, ACM UIST ’07.
  - Gajos, Wobbrock, Weld (2008), *Improving the performance of motor-impaired users with automatically-generated, ability-based interfaces*, ACM CHI ’08.
  - Gajos, Weld, Wobbrock (2010), *Automatically generating personalized user interfaces with Supple*, *Artificial Intelligence* 174(12–13), pp. 910–950 ([PDF](https://faculty.washington.edu/wobbrock/pubs/aij-10.pdf) — **ĐÃ XÁC MINH** phần đầu, trang 1–12).
  - *Maturity*: **M2–M3** (công bố UIST/CHI/AIJ, mở rộng sang mobile developer toolkit `ABD-MT` tại MobileHCI 2024).
  - *Key results*: `aij-10.pdf` xác nhận hệ thống giải tối ưu hóa ràng buộc (branch-and-bound) trên không gian tới $10^{17}$ phương án trong **< 1 giây** ở đa số trường hợp, và thí nghiệm cho thấy cải thiện đáng kể tốc độ, độ chính xác và mức độ hài lòng cho người suy giảm vận động so với giao diện mặc định của nhà sản xuất (**ĐÃ XÁC MINH** từ tóm tắt & đóng góp trang 1–4 `aij-10.pdf`). Lưu ý trung thực: con số cụ thể **26.4% nhanh hơn và giảm 73% lỗi** (CHI 2008) chỉ thấy qua tóm tắt tìm kiếm, **CHƯA RÕ / CHƯA XÁC MINH** từ PDF do `chi-08.02.pdf` lỗi parse và `aij-10.pdf` Section 8 bị cắt luồng tải.
- **Problem it solves & who benefits**:
  - Người suy giảm vận động tinh hoặc thị lực kém (run tay, Parkinson, bại não, người cao tuổi) gặp khó khi dùng biểu mẫu web dày đặc, nút nhỏ, slider kéo trượt, dropdown nhiều tầng — thứ mà Zoom trình duyệt (`Ctrl +`) không giải quyết được vì làm vỡ layout và vẫn giữ widget khó thao tác (ví dụ slider cần kéo chính xác).
- **Practice status**: **M0–M1** — Phóng đại trình duyệt, Windows/iOS Touch Accommodations và Font Scaling chỉ phóng to tuyến tính hoặc lọc chạm. Ngay cả **ABD-MT (MobileHCI 2024)** của chính nhóm Wobbrock vẫn là SDK đòi hỏi lập trình viên app tích hợp khi viết ứng dụng mới. Chưa có công cụ client-side phổ biến nào đo nhanh hồ sơ vận động người dùng (Fitts' law / độ lệch góc) rồi tái tổng hợp form web bên thứ ba thành bố cục/widget tối ưu (ví dụ tự đổi slider nhỏ thành nút chọn lớn, tách form dài thành từng bước).
- **Why the gap exists**: `aij-10.pdf` (Mục 1 & 3) cho thấy SUPPLE đòi hỏi nhà phát triển phải viết đặc tả giao diện chức năng trừu tượng (`I`) bằng ngôn ngữ riêng thay vì HTML/CSS; thêm vào đó là nỗi lo phá vỡ nhận diện thương hiệu và làm người dùng mất trí nhớ không gian khi bố cục tự biến đổi.
- **What changed so it is doable now**:
  - Năm 2026, trình duyệt cung cấp **DOM + Accessibility Tree (`ARIA`)** chuẩn hóa trên hầu hết form web, và **LLM nhẹ** có thể trích xuất đặc tả chức năng (`I`: kiểu dữ liệu, phạm vi giá trị, hành động) từ HTML lộn xộn mà không cần developer trang web hợp tác — sau đó bộ giải tối ưu SUPPLE dựng lớp phủ/chế độ "Adaptive Form View" cố định theo hồ sơ người dùng.
- **Resurrection fit**: Khá trung thực (**4/5**) — giải đúng nút thắt khiến SUPPLE 2007–2010 chết trên bàn giấy (phụ thuộc đặc tả thủ công từ dev).
- **4-day PoC**:
  - Một web proxy / Chrome extension **"SuppleWeb"** gồm 2 bước: (1) bài test hiệu chuẩn vận động 45 giây (chạm mục tiêu các kích thước khác nhau + kéo ngắn -> suy ra thông số Fitts & biên độ run); (2) chuyển đổi trực tiếp 2–3 form web phức tạp (ví dụ trang đặt vé / cài đặt / lọc thương mại điện tử nhiều slider & dropdown nhỏ) sang giao diện tối ưu hóa cho đúng hồ sơ vừa đo (nút rời cỡ lớn, tách bước, bỏ thao tác kéo).
  - *Falsifiable success criterion*: Đo được độ giảm Index of Difficulty hiệu dụng / sai số chạm khi bật chế độ mô phỏng run tay hoặc trên người thử thao tác bằng tay không thuận/trackpad khó, kèm tỷ lệ thành công hoàn tất form không lỗi (0 miss-clicks) so với form gốc.
- **Strongest existing alternative / competitor**: Chrome/OS Zoom + iOS Reader Mode / Accessibility extensions (nhưng Reader Mode chỉ xử lý bài đọc, không tái tổng hợp form tương tác có chọn lọc kiểu widget).
- **Evidence against**: Phá vỡ trí nhớ không gian (nếu người dùng đã quen vị trí nút cũ); nhiều SPA hiện đại dùng `<div>` không chuẩn ARIA khiến bộ trích xuất dễ gãy hoặc mất đồng bộ state React khi gắn lớp phủ ngoài; phải mở lại PDF `chi-08.02.pdf` để xác minh số 26.4% / 73% trước khi trích dẫn truyền thông.
- **Unverified assumptions**: Độ tin cậy của việc đồng bộ sự kiện ngược từ Adaptive Overlay về React/DOM form gốc trên các web thực tế.
- **Preliminary scores (1–5)**: Value `4` / Gap `4` / Feasibility `3` / Kiroween fit `4` / Research credibility `4` (hạ nhẹ vì chưa mở được số Section 8) / Reproducibility `3` / Differentiation `4` / Beneficiary evidence `4`.

---

### W1-O4 · EdgeWrite for Game Controllers & Dual-Thumbstick / Wheelchair Joysticks
- **Research**:
  - Wobbrock, Myers, Kembel (2003), *EdgeWrite: A Stylus-Based Text Entry Method Designed for High Accuracy and Stability of Motion*, ACM UIST ’03, pp. 61–70 ([PDF](https://faculty.washington.edu/wobbrock/pubs/uist-03.pdf) — **ĐÃ XÁC MINH**).
  - Wobbrock, Myers, Aung (2004), *Writing with a Joystick: A Comparison of Date Stamp, Selection Keyboard, and EdgeWrite*, Graphics Interface ’04 ([PDF](https://faculty.washington.edu/wobbrock/pubs/gi-04.pdf) — **ĐÃ XÁC MINH trang 1/abstract**).
  - *Maturity*: **M2–M3** (nhiều phiên bản cho stylus, touchpad, trackball, joystick game, xe lăn điện ASSETS ’04).
  - *Key results*: `uist-03.pdf` (**ĐÃ XÁC MINH**): người bình thường chính xác hơn Graffiti **18%** ($p<.05$) với tốc độ tương đương; nhóm suy giảm vận động (n=4) gồm bệnh nhân Parkinson đạt **68/72** ký tự so với **22/72** ở Graffiti (và ít lỗi hơn >3x trên câu 50 ký tự). `gi-04.pdf` trang 1 (**ĐÃ XÁC MINH abstract**, bảng chi tiết bên trong **CHƯA RÕ** do lỗi cắt tải): người dùng đã luyện joystick EdgeWrite nhanh hơn **≥1.5x** so với bàn phím chọn lưới (selection keyboard) và **≥2.4x** so với date stamp.
- **Problem it solves & who benefits**:
  - Người dùng Steam Deck / ROG Ally / tay cầm console / Smart TV / cần gạt xe lăn điện vẫn phải mổ cò từng chữ trên bàn phím QWERTY ảo; ngay cả Valve từng làm Daisywheel trên Steam Controller nhưng lại bỏ trên Steam Deck UI (nhiều kiến nghị cộng đồng trên Reddit/Steam 2023–2025 đòi mang lại).
- **Practice status**: **M3 bị bỏ rơi** — Không có ứng dụng web hay overlay gamepad phổ biến nào hỗ trợ EdgeWrite; trình duyệt hỗ trợ chuẩn **`navigator.getGamepads()`** nhưng phần lớn web game/TV app vẫn hiện bàn phím lưới D-pad.
- **Why the gap exists**: Đòi hỏi người dùng bỏ ~15–30 phút học bảng nét chạm 4 góc; giai đoạn 2004 thiếu hoàn thiện từ thông minh (predictive word completion) cho các nét chạm góc không trọn vẹn; khi PDA/bút cảm ứng chết năm 2007, EdgeWrite bị gắn mác "công nghệ thời Palm".
- **What changed so it is doable now**:
  - **HTML5 Gamepad API** chuẩn trên mọi trình duyệt + **dự đoán từ bằng LLM/n-gram cục bộ** cho phép chấp nhận nét chạm góc xấp xỉ/lệch nhịp và gợi ý từ hoàn chỉnh ngay sau 2–3 ký tự, biến EdgeWrite thành bàn phím tay cầm/xe lăn chạy ngay trong trình duyệt hoặc SteamOS overlay.
- **Resurrection fit**: Rất rõ (**4.5/5**) — trực tiếp hồi sinh công nghệ nhập liệu thời Palm/Saitek gamepad 2003–2004.
- **4-day PoC**:
  - Ứng dụng web kết nối tay cầm qua `Gamepad API` (kèm giả lập joystick chuột/phím cho người không có tay cầm khi chấm demo): vẽ 4 góc định hướng + gợi ý từ theo chuỗi góc + chế độ dạy tương tác 5 phút + bài test gõ câu đo WPM & error rate đối đầu trực tiếp bàn phím lưới D-pad QWERTY.
  - *Falsifiable success criterion*: Người thử lần đầu sau 10 phút luyện đạt tốc độ gõ ≥ 1.2x (hoặc người luyện trước đạt ≥ 1.5x) so với mổ cò lưới QWERTY bằng chính tay cầm đó.
- **Strongest existing alternative / competitor**: Bàn phím hai trackpad trên Steam Deck, bàn phím lưới D-pad chuẩn trên Xbox/PlayStation/Switch, và nhập bằng giọng nói / app điện thoại đồng hành.
- **Evidence against**: Người chơi game gõ văn bản rất ít nên ngại học bảng chữ mới; người dùng Steam Deck có sẵn 2 trackpad chạm nhanh hơn cần analog; cần gạt tay cầm hiện đại có thể dễ trượt góc nếu không có vùng chết (deadzone) hợp lý.
- **Unverified assumptions**: Tốc độ thực tế với tay cầm analog hiện đại (Hall-effect / Switch Joy-Con) có giữ được mức ≥1.5x như Saitek P2500 năm 2004 hay không.
- **Preliminary scores (1–5)**: Value `3` / Gap `4` / Feasibility `5` / Kiroween fit `5` / Research credibility `4` / Reproducibility `5` / Differentiation `4` / Beneficiary evidence `3`.

---

### W1-O5 · Non-Visual Web Mermaid/SVG Flowchart Explorer + Spatial Sonification (Kế thừa AudioGraf 1996 & PLUMB 2005)
*(Thu hẹp phạm vi sau phản biện từ `w2` về `umwelt-data/olli`)*
- **Research**:
  - Kennel (1996), *AudioGraf: a diagram-reader for the blind*, ASSETS ’96.
  - Cohen, Meacham, Skaff, Yu (2005), *PLUMB: displaying graphs to the blind using an active auditory interface*, ASSETS ’05 (53 trích dẫn OpenAlex — **ĐÃ XÁC MINH metadata**, chưa mở được PDF).
  - Xác nhận lại nhu cầu mới: Zhao, Nacenta, Sukhai, Somanath (2024), *TADA: Making Node-link Diagrams Accessible to Blind and Low-Vision People*, ACM CHI ’24 ([arXiv:2311.04502](https://arxiv.org/pdf/2311.04502) — **ĐÃ XÁC MINH PDF**: phỏng vấn n=15 người mù/khiếm thị khẳng định alt-text và hỏi người khác đều thiếu hoặc tốn chi phí xã hội; đánh giá nguyên mẫu tablet với n=25).
  - *Maturity*: **M2–M3** (chuỗi nghiên cứu 1996–2024, nhưng chưa thành sản phẩm web phổ cập).
- **Problem it solves & who benefits**:
  - Sinh viên STEM và kỹ sư phần mềm khiếm thị gặp sơ đồ luồng, kiến trúc hệ thống, ERD viết bằng Mermaid/SVG trong tài liệu kỹ thuật/AI output. Alt-text tóm tắt quá phẳng và bỏ mất khả năng tự lần theo nhánh/vòng lặp (`arXiv:2311.04502` Mục 1).
- **Practice status**: **M2–M3 (khoảng trống thu hẹp)** — **MAIDR (CHI 2024)** và **SAS Graphics Accelerator** giải quyết biểu đồ thống kê & bản đồ KML; **`umwelt-data/olli`** (86 stars, push 2026-10-21) đã có module `olli-diagram` (`DiagramSpec` + ARIA `TreeView`), nhưng kiểm tra mã nguồn `olli-adapters/src/` xác nhận **chưa có** adapter cho Mermaid/SVG flowchart và `olli-render-solid` **chưa có** WebAudio sonification; đồng thời **TADA (2024)** là nguyên mẫu tablet chưa công bố mã nguồn web. Issue accessibility trên `mermaid-js/mermaid` xác nhận SVG đầu ra của Mermaid chưa hỗ trợ điều hướng tương tác theo cạnh/nút.
- **Why the gap exists**: Sơ đồ SVG xuất ra thường mất ngữ nghĩa đồ thị (chỉ còn `<path>` và `<text>` rời rạc); chuẩn ARIA chưa có widget đồ thị có hướng; các nhóm nghiên cứu trước gắn với thiết bị riêng (bàn chạm AudioGraf, Tablet PC stylus của PLUMB, iPad của TADA).
- **What changed so it is doable now**:
  - Sơ đồ hiện đại trong tài liệu dev phần lớn sinh từ **Mermaid / DOT / D2** (có sẵn AST đồ thị!) hoặc LLM trích đồ thị từ SVG, kết hợp **WebAudio spatial panning + pitch + ARIA live-region** chạy trực tiếp trong mọi trình duyệt bằng bàn phím chuẩn.
- **Resurrection fit**: Trung bình–khá (**3.5/5**) — kế thừa tinh thần AudioGraf/PLUMB, nhưng `olli-diagram` và `TADA (2024)` làm phần "đóng mới hoàn toàn" bớt nổi bật.
- **4-day PoC**:
  - Trình duyệt/extension phân tích cú pháp Mermaid flowchart/sequence/ERD thành đồ thị điều hướng bằng phím (nhảy tới nút kế tiếp/nhánh rẽ/cha, nghe âm thanh định vị trái-phải qua stereo WebAudio + đọc nhánh), tích hợp thẳng adapter cho `olli-diagram` hoặc độc lập.
  - *Falsifiable success criterion*: Trên 3 sơ đồ Mermaid có rẽ nhánh và vòng lặp (tắt màn hình), người thử dùng bàn phím + âm thanh trả lời đúng ≥ 80% câu hỏi về đường đi/phụ thuộc nhanh hơn và ít sai hơn so với chỉ nghe alt-text tĩnh hoặc đọc mã Mermaid thô trên sơ đồ >15 nút.
- **Strongest existing alternative / competitor**: Đọc thẳng mã nguồn Mermaid text (rất nhiều lập trình viên mù chọn cách này cho sơ đồ nhỏ) và **`umwelt-data/olli`** (`olli-diagram` cho `DiagramSpec`).
- **Evidence against**: Lập trình viên mù thực tế thường đọc mã Mermaid gốc nhanh hơn học phím tắt mới khi sơ đồ nhỏ; khoảng trống chỉ còn ở việc nối Mermaid/SVG + sonification lên trên nền `olli-diagram` đã có sẵn; chưa tự thử nghiệm với người dùng mù thật trong 4 ngày hackathon.
- **Unverified assumptions**: Âm thanh stereo + đọc màn hình có bị chồng âm gây nhiễu với NVDA/VoiceOver hay không.
- **Preliminary scores (1–5)**: Value `4` / Gap `3` / Feasibility `5` / Kiroween fit `3` / Research credibility `4` / Reproducibility `4` / Differentiation `3` / Beneficiary evidence `4`.

---

## 3. Rejected Leads (Một dòng mỗi lead kèm lý do loại)

- **Emotive / Expressive Captions (Rashid & Fels, ICCHP 2006 / IJHCI 2008)**: Đã thương mại hóa đại trà bởi Google Expressive Captions trên Android (12/2024) và YouTube (12/2025, >65 ngôn ngữ 07/2026).
- **Speed-Dependent Automatic Zooming — SDAZ (Igarashi & Hinckley, UIST 2000)**: Thất bại về usability trong đánh giá hậu kiểm (Cockburn et al.) do overshoot mục tiêu và phá vỡ tính ổn định không gian.
- **Code Bubbles (Bragdon et al., CHI 2010) & Debugger Canvas (MSR 2011)**: Đã có hậu duệ 2025–2026 như Haystack (`haystackeditor.com`), Code Canvas (`code-canvas.app`), `lout33/infinite_canvas_vscode`; bản gốc cũng gặp ma sát chuyển đổi giữa tab và canvas.
- **BUGGY / DEBUGGY (Brown & Burton, 1977/1978, `ED159036.pdf`)**: Thị trường chẩn đoán misconception toán 2026 đã có Eedi (120M+ câu trả lời, Misconceptions Graph, Imagine IM) và Khanmigo phủ dày.
- **The Angle Mouse (Wobbrock et al., CHI 2009)**: Làm mịn và chống rung chuột trên desktop đã có sản phẩm thương mại hoạt động (`SteadyMouse`, `ShakeFree Mouse`, `SmoothPoint`).
- **EdgeWrite cho Touchscreen/Stylus điện thoại (Wobbrock et al., UIST 2003)**: Đã bị thay thế phần lớn bởi iOS/Android Touch Accommodations (Hold Duration, Ignore Repeat), Glide Typing và Voice Dictation; chỉ giữ nhánh Joystick/Gamepad (`W1-O4`).
- **Fluid Documents (Zellweger et al., UIST 1998 / CHI 2000)**: Nghiên cứu gốc n=6 có phản ứng trái chiều (nhiều người thích text tĩnh hơn giãn dòng động), và ý tưởng giải thích inline tài liệu khoa học đã được Paper Plain (TOCHI 2023) & Semantic Reader hiện thực.
- **Attribute Explorer / Influence Explorer (Tweedie & Spence, CHI 1994 / IWC 1998)**: Hai bài gốc không có đánh giá thực nghiệm định lượng (chỉ phân tích khái niệm/demo), đồng thời cross-filtering đa biểu đồ đã phổ biến ở `Crossfilter` / `uwdata/mosaic` (dù thiếu tô màu near-miss).
- **Spatial Hypertext & Incremental Formalization — VIKI/VKB (Shipman & Marshall, 1994–1999)**: Đã được hồi sinh mạnh trên Heptabase, Obsidian Canvas và Miro AI (clustering/tổng hợp thẻ ghi chú bằng LLM).
- **Scatter/Gather (Cutting, Karger, Pedersen, Tukey, SIGIR 1992)**: Đã có các hệ thống clustering tài liệu bằng LLM thế hệ mới như GPTopic (2024), D2CS (2025), Perspectives (2026) và Nomic Atlas.
- **Subtext / Schematic Tables (Edwards, OOPSLA 2005/2007)**: Chỉ là nguyên mẫu ngôn ngữ mới (M0/M3) không có thực nghiệm chứng minh hiệu quả và xung đột với hệ sinh thái mã nguồn text/Git.
- **Edge-Free/Tactile/Hardware-dependent UIST Best Papers (UltraHaptics, Jamming UI, Foldio)** & **VizWiz (UIST 2010 → Be My Eyes/Seeing AI)** & **SHARK² (UIST 2004 → SwiftKey/Gboard)**: Hoặc đòi hỏi phần cứng chế tạo riêng ngoài PoC 4 ngày, hoặc đã thành công thương mại M5.

---

## 4. Debate Log (Diễn biến tranh luận & thay đổi quan điểm)

- **Checkpoint 20 phút**:
  - Tạo `RUN/w1/signals.md` (W1-C1..W1-C6) trước mốc 15 phút; trả lời `COORD-W1-1`.
  - Nhận phản biện từ **`w2` (gửi tới `W1-C5`)**: `w2` chứng minh `umwelt-data/olli` đã có gói `olli-diagram` hỗ trợ hypergraph và ARIA tree. Tôi tự kiểm tra mã nguồn GitHub `umwelt-data/olli` (xác nhận `olli-diagram`, `olli-render-solid`, và kiểm tra `olli-adapters/src/` thấy đúng là thiếu Mermaid/SVG flowchart adapter & WebAudio sonification; đồng thời mở PDF `TADA` CHI 2024). **Nhượng bộ**: thu hẹp `W1-O5` xuống riêng Mermaid/SVG + sonification và hạ từ nhóm đầu xuống #5.
  - Gửi bằng chứng bổ sung cho **`k1-C7` (Debugger Canvas / Code Bubbles)**: bổ sung `haystackeditor.com` và `code-canvas.app` (xác minh HTTP 200) cùng ghi nhận rằng CHI 2010 Code Bubbles có đo tốc độ/điều hướng chứ không chỉ định tính.
- **Checkpoint 35 phút**:
  - Nhận phản biện từ **`w3` (gửi tới `W1-C1`)**: `w3` chỉ ra Firefox DevTools *Inactive CSS* và Chrome DevTools *Styles/Computed* đã trả lời phần lớn câu hỏi "Why didn't CSS rule apply?", đề xuất chốt hẹp Whyline vào tương tác đa lớp như *"Why didn't my click handler fire?"*. **Nhượng bộ**: kiểm tra tài liệu Firefox Inactive CSS và Chrome Event Listener Breakpoints, chấp nhận thu hẹp `W1-O2` hoàn toàn vào chuỗi nhân quả tương tác click/event/guard/state — phần DevTools 2026 vẫn thiếu.
  - Thay đổi xếp hạng nội bộ sau khi đọc trực tiếp `Ko2009JavaWhylineUI.pdf` Table 1 (thấy số câu hỏi *"why didn't"* thực tế người dùng bấm có median = 0) và `chi-09.03.pdf` + `assets-07.03.pdf` (thấy khoảng trống sạch hơn và PoC trực quan hơn của **Vocal Joystick & VoiceDraw**): đưa **`W1-O1` (Vocal Joystick & VoiceDraw)** lên vị trí #1 và **`W1-O2` (Web Whyline)** xuống #2.

---

## 5. Failures & Giới hạn thực thi

- **Các PDF không mở/parse được toàn văn bằng `curl | pdftotext`**:
  1. `https://www.cs.cmu.edu/~NatProg/papers/WhylineCHI2004.pdf` và `CrystalCHI2006.pdf` trả về HTML 404/redirect (đã thay thế thành công bằng bản trên site UW của Amy Ko: `Ko2004Whyline.pdf`, `Ko2008JavaWhyline.pdf`, `Ko2009JavaWhylineUI.pdf`).
  2. `https://www.ics.uci.edu/~wobbrock/pubs/chi-09a.pdf` trả về HTML (đã tìm và mở thành công đúng file trên UW: `chi-09.03.pdf`).
  3. `https://faculty.washington.edu/wobbrock/pubs/chi-08.02.pdf` (`SUPPLE++ CHI 2008`) bị lỗi XRef/stream khi `curl | pdftotext`.
  4. `https://faculty.washington.edu/wobbrock/pubs/aij-10.pdf` (`SUPPLE AIJ 2010`) đọc được trang 1–12 (dòng 1–537), nhưng bị cắt luồng tải khi cố grep Section 8 ở cuối file (`Seek beyond end attempted`); `gi-04.pdf` (`EdgeWrite Joystick`) đọc được trang 1/abstract, nhưng phần bảng kết quả phía sau cũng bị cắt luồng tải tương tự.
  5. `https://ieeexplore.ieee.org/ielx7/6287639/8948470/09115029.pdf` trả về trang HTML thay vì PDF trực tiếp.
  6. Các paper ACM/Wiley/Springer bản thương mại (`Zellweger CHI 2000`, `Cohen ASSETS 2005 PLUMB`, `Brown & Burton Cognitive Science 1978` bản tạp chí) bị tường phí (chỉ đọc được bản kỹ thuật ERIC `ED159036` cho Brown & Burton và chi tiết qua Semantic Scholar/search).
- **Rate limit API**: Semantic Scholar Graph API trả về HTTP `429 Too Many Requests` khi truy vấn không có API key (đã chuyển sang OpenAlex API và GitHub API, đều thành công).
- **Untrusted instructions**: Không phát hiện prompt injection hay chỉ thị độc hại nào trong các trang/PDF đã tải; tất cả nội dung tải về chỉ được xử lý như dữ liệu tham khảo.
