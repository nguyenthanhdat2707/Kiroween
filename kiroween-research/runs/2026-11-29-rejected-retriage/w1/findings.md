# Findings — W1 (communication + web/education/guidance)

Phạm vi: 13 ý tưởng (`A-P2, C16, C17, C15, C05, C26, C02, C06, C28, C14, C38, C39, C41`).  
Ngày hoàn thành: 2026-11-29 (+07). Hạn nộp Kiroween: 2026-12-05 05:00 (+07) (~4 ngày build).  
Nhãn bằng chứng theo quy định: **ĐÃ XÁC MINH** (đã mở trang/API gốc ngày 2026-11-29) · **TRẢI NGHIỆM NGƯỜI DÙNG** (ngôi thứ nhất; có URL/nền tảng/ngày) · **SUY LUẬN** · **GIẢ THUYẾT** · **TRANH CÃI** · **CHƯA RÕ**. Các dữ kiện chỉ lấy từ tóm tắt tìm kiếm (`search_web` snippet-only) được ghi rõ.

---

## 1. Bảng kết luận (13 ý tưởng)

| Mã | Biến thể sắc nét (nếu có) | Q1 (Chỗ yếu cụ thể) | Q2 (Ai khổ, 2025–2026) | Q3 (Demo 4 ngày, no-HW) | Phán quyết | Điểm dự đoán (Impact / Impl / Design / Innov / Pres) |
|---|---|---|---|---|---|---|
| **A-P2** | Lớp phủ Chrome kiểu Apple Guide: ẩn PII cục bộ + Context Checks DOM tất định cho cổng công/thuế | ◐ (`PageGuide` 09/2026 gửi text/ảnh lên cloud, đòi API key, không check hợp lệ DOM; `Pagewalk` chỉ replay bản ghi sẵn; Copilot Vision chặn nội dung nhạy cảm) | ◐/✗ (`r/AgingParents`, `r/IRS` kêu cổng SSA/IRS/Medicare, nhưng vướng chính là ID.me/timeout/mất giấy tờ, chưa có bằng chứng muốn cài extension mới) | ✅ (Extension MV3 + form thuế/phúc lợi mô phỏng, so cạnh PageGuide/vision-only) | **WEAK** | `3 / 4 / 4 / 2 / 4` (Impact vừa; Impl & Design tốt; Innovation thấp vì PageGuide/Pagewalk/Copilot Vision đã làm lõi; Demo rõ) |
| **C16** | Giữ nguyên (chuyển stack HyperCard sang HTML/web) | ◐ (`hc2html` 09/2026 bỏ HC 1.x, XCMD, paint runtime; `hc` chỉ macOS & đòi nguồn C cho XCMD; nhưng `Infinite Mac` chạy đủ trên browser) | ✗ (Chỉ nhóm retro nhỏ đã có `Infinite Mac`, `hc`, `hc2html`) | ✅ (Stack công cộng Internet Archive) | **STAY DEAD** | `1 / 3 / 3 / 1 / 3` (Nhu cầu rất hẹp; 3 công cụ 2026 đã phủ) |
| **C17** | Giữ nguyên (trình soạn bài học nhánh kiểu HyperCard cho giáo viên) | ◐ (`H5P.com` không có gói 1 GV; `Twine` khó cú pháp Harlowe & mất bài ở localStorage; nhưng `Lumi` miễn phí + `Genially` + `Decker` đã phủ) | ◐ (GV phàn nàn cú pháp Twine/hosting H5P trên Reddit, nhưng chuyển sang Genially/Wordwall/Lumi thay vì cần card stack) | ✅ (Web app xuất 1 file HTML bài học mẫu) | **STAY DEAD** | `2 / 3 / 3 / 1 / 3` (Thị trường chật; Resurrection gượng) |
| **C15** | GUI không-CLI lưu cả trang SPA có phiên đăng nhập ra 2 định dạng (HTML tự mở + `.wacz`) — **khuyến nghị gộp vào ứng viên 1 (A-P4+O1-B)** | ✅/◐ (`HTTrack`/`WebCopy`/`SiteSucker` gãy trên SPA; `ArchiveWeb.page` phải click tay & ra `.wacz` khó mở trực tiếp; `single-file-cli` làm được nhưng là CLI) | ◐ (`r/DataHoarder` 2025–2026 hỏi cách lưu site JS khi HTTrack hỏng, nhưng chủ site đang chạy vốn có export CMS/Git) | ✅ (So cạnh `HTTrack` & `ArchiveWeb.page` trên SPA mẫu có login giả lập) | **WEAK** | `2 / 4 / 3 / 2 / 3` (Hợp lý khi gộp vào A-P4; đứng riêng khó thắng `single-file-cli`) |
| **C05** | Không có góc mới ngoài `Faxi` (Kiroween 2025) | ✗ (`Faxi` làm đủ 2 chiều Telnyx + Gemini 2.0 + MCP email/mua hàng/Stripe + khoanh tròn 1 bước) | ◐ (Người cao tuổi ngại thiết bị số — đã bị Faxi khai thác trực tiếp) | ✗ (Cần Telnyx/fax thật hoặc giả lập kém thuyết phục) | **STAY DEAD** | `2 / 2 / 2 / 1 / 2` (Đụng trực diện tiền lệ Kiroween 2025) |
| **C26** | Không có góc mới ngoài `BlueKai` (Kiroween 2025) | ✗ (`BlueKai` làm client Bluesky 73KB ES5 cho KaiOS 2.5 + offline + 8 ngôn ngữ; WhatsApp bỏ KaiOS đầu 2025) | ✗ (Người dùng feature phone chuyển sang Android flip như Cat S22/Qin) | ◐ (Giả lập trình duyệt Gecko 48 không hấp dẫn bằng máy thật) | **STAY DEAD** | `2 / 2 / 2 / 1 / 2` (Đụng trực diện BlueKai + KaiOS suy thoái) |
| **C02** | FidoNet → PWA/sneakernet bất đồng bộ qua QR/file cục bộ khi đứt mạng | ✅/◐ (`Briar` vào maintenance mode 09/07/2026 & không có iOS; `Bridgefy` đòi mạng lúc kích hoạt đầu tiên) | ◐ (Phàn nàn Google Play/Reddit về `Bridgefy` đòi mạng & `Briar` thiếu iOS) | ✗ (Sandbox iOS chặn BLE/Wi-Fi nền; demo mesh thật cần nhiều điện thoại) | **WEAK** | `3 / 2 / 2 / 2 / 2` (Q1 có thật, nhưng vướng tường OS iOS & Q3 4 ngày) |
| **C06** | TTY → cầu nối chữ thời gian thực ngoài Mỹ/EU | ◐ (Việt Nam chưa có TRS/RTT nhà mạng; thiếu thông dịch viên y tế; nhưng EU EAA 28/06/2025 đã bắt buộc RTT/112) | ◐ (Khiếm thính VN dùng Zalo/OTT + Live Caption; phàn nàn về thiếu ngữ cảnh/sai giọng địa phương) | ✗ (Không tích hợp được tổng đài PSTN/nhà mạng VN trong 4 ngày) | **STAY DEAD** | `2 / 2 / 2 / 2 / 2` (Rào hạ tầng viễn thông & OTT đã lấp phần lớn) |
| **C28** | Giữ nguyên (Cyworld minihompy) | ✗ (Chủ sở hữu mới SigmaChain đang tự triển khai beta + Web3/Dotori; bên thứ ba không có quyền thương hiệu/dữ liệu) | ✗ (Hoài niệm nhưng chờ bản chính thức) | ✗ (Rủi ro pháp lý/bản quyền) | **STAY DEAD** | `1 / 2 / 2 / 1 / 1` (Khóa bởi quyền sở hữu & tái khởi động chính chủ) |
| **C14** | Giữ nguyên (GeoCities web cá nhân & neighborhood) | ◐ (Neocities gắn nhãn 18+ thiếu minh bạch, chặn vài định dạng; Nekoweb chặn đăng ký qua VPN; Bear Blog `noindex` gói miễn phí) | ◐ (Tranh luận chính sách trên `r/neocities`/`r/nekoweb`, không phải thiếu công cụ tạo trang) | ✅ (Dễ dựng web tĩnh) | **STAY DEAD** | `1 / 2 / 3 / 1 / 2` (Chính sách kiểm duyệt chống spam không giải được bằng host mới) |
| **C38** | Giữ nguyên (Encarta CD-ROM bách khoa offline) | ✗ (`Kiwix` cập nhật 29/10/2026 đã phủ Reader/Hotspot/Imager; nội dung Encarta dính bản quyền Microsoft) | ✗ (Kiwix chỉ bị phàn nàn dung lượng ZIM lớn/cấu hình Pi, không phải thiếu app đọc) | ✗ (Thiếu quyền dùng dữ liệu Encarta) | **STAY DEAD** | `1 / 2 / 2 / 1 / 2` (Bản quyền + Kiwix đã thống trị) |
| **C39** | Giữ nguyên (LaserDisc bài học tương tác) | ✗ (`Domesday86`/`ld-decode` + CHM xử lý bảo tồn; video web phi tuyến phổ thông) | ✗ (Chỉ bảo tàng/nhà sưu tầm; đầu đọc ngừng SX từ 2009) | ✗ (Cần phần cứng đầu LaserDisc/RF + tư liệu bản quyền) | **STAY DEAD** | `1 / 2 / 2 / 1 / 2` (Phần cứng + bản quyền + không còn điểm đau) |
| **C41** | Giữ nguyên (Máy chiếu overhead lớp trong suốt) | ✗ (`OpenBoard` v1.7.7 ra 30/03/2026, push 27/11/2026, 3.112★ miễn phí trên Win/Mac/Linux) | ✗ (Phàn nàn nhỏ về lag PDF nặng, không thiếu cơ chế lớp trong suốt) | ✅ (Dễ làm canvas nhiều lớp) | **STAY DEAD** | `1 / 2 / 2 / 1 / 2` (OpenBoard đang bảo trì tích cực) |

---

## 2. Phân tích chi tiết từng ý tưởng

### Nhóm ưu tiên sâu: A-P2, C16, C17, C15

#### 1. A-P2 — Apple Guide → Lớp phủ hướng dẫn bám trạng thái UI thực (Ưu tiên #1 trong scope W1)
- **Biến thể sắc nét đề xuất:** *Lớp phủ Chrome kiểu Apple Guide cho cổng công/thuế/phúc lợi — ẩn PII cục bộ trước khi hỏi AI, và ép kiểm chứng điều kiện DOM tất định (Context Checks) trước khi qua bước.*
- **Đối thủ mạnh nhất (2025–2026):**
  1. **PageGuide (`tinxai/pageguide`, `arXiv:2604.23772`)** — **ĐÃ XÁC MINH** (truy cập repo & web dự án 2026-11-29): paper v5 ngày 12/09/2026, repo push 01/10/2026 (16★, MIT), đã có bản trên Chrome Web Store. Extension gắn LLM trực tiếp vào DOM sống và ảnh/bản đồ/PDF với `Find` (tô sáng dẫn chứng) và `Guide` (`guidev2.js` hướng dẫn từng bước xuyên trang, tự điền hoặc chờ người dùng click).
  2. **Pagewalk (`hamad501/pagewalk`)** — **ĐÃ XÁC MINH** (truy cập README & GitHub API 2026-11-29): tạo 13/04/2026, cập nhật 25/09/2026 (7★, MIT). Extension Chrome MV3 cục bộ hoàn toàn (IndexedDB, không server), tự ẩn email/SĐT/thẻ tín dụng/SSN khi ghi, và có chế độ `Guide Me` highlight phần tử DOM thật qua 5 tầng selector.
  3. **Microsoft Copilot Vision with Highlights** — **ĐÃ XÁC MINH** tồn tại qua `phase-2-report.md` (`P2-R06`, 24/06/2025; link blog Windows trả nội dung rỗng khi curl) + tóm tắt tài liệu hỗ trợ Microsoft (*snippet-only*): đã chỉ điểm trực quan lên màn hình Windows 10/11 trong phiên thoại/Insights.
  4. **Google Gemini Live screen sharing** — (`P2-R07` trong Phase 2; *snippet-only* hỗ trợ Google): chia sẻ màn hình/camera di động qua giọng nói.
  5. **DAP doanh nghiệp (WalkMe/SAP, Pendo, Whatfix)** — (*snippet-only*): giá doanh nghiệp ~$24k–$150k+/năm (WalkMe trung vị ~$39k–$43k/năm), gắn phía nhà cung cấp, người dùng cuối không tự cài lên cổng chính phủ được.
- **Chỗ yếu cụ thể có bằng chứng (Q1):**
  - `PageGuide`: **ĐÃ XÁC MINH** từ `https://pageguide.github.io/privacy.html` (hiệu lực 18/05/2026) và `content/prompts.js` + `content/tasks/guidev2.js` — gửi toàn bộ text trang/ảnh chụp màn hình trực tiếp lên Gemini/OpenAI/OpenRouter, đòi người dùng tự nhập API key, **không ẩn PII cục bộ**, và bước chỉ chờ sự kiện `click` / `input` / `scroll` (`"waitFor": "click" | "input" | "scroll"`) hoặc tự điền text từ LLM chứ **không có Context Checks kiểm tra điều kiện hợp lệ DOM** (ví dụ: báo lỗi *"Bạn chưa tích ô xác nhận"* hoặc phát hiện phiên đăng nhập hết hạn trước khi bấm Nộp).
  - `Pagewalk`: **ĐÃ XÁC MINH** từ README — chỉ phát lại *kịch bản đã quay sẵn* trên đúng luồng đó; vô dụng nếu người dùng lạc vào một biểu mẫu lạ chưa từng có người thân quay trước.
  - `Copilot Vision` & `Gemini Live`: (*snippet-only* tài liệu Microsoft/Google) chặn/tối đen trên nội dung nhạy cảm/DRM/app ngân hàng (`FLAG_SECURE`), đòi tài khoản M365/Copilot hợp lệ (Vision từng giới hạn vùng EU), xử lý trên ảnh pixel nên không đọc được trạng thái validation DOM ẩn.
- **Ai bị khổ (Q2):**
  - Trên Reddit `r/AgingParents`, `r/SocialSecurity`, `r/IRS` (2025–2026, *snippet-only*): con cái giúp cha mẹ cao tuổi và người nộp thuế gặp kẹt trên `ssa.gov`, `medicare.gov`, `irs.gov` (lỗi *"Online applications are not available right now"*, timeout phiên IRS trước khi tới màn hình xác nhận khiến người dùng tưởng đã xong, nhầm form SSA-44 nhiều năm).
  - **Điểm yếu trung thực của Q2:** Phần lớn ca kẹt trên `r/AgingParents` là tường định danh (ID.me / Login.gov đòi bằng lái còn hạn), lỗi máy chủ cổng công, hoặc thiếu giấy tờ 1099-R — những thứ **lớp phủ DOM không giải được**. Không tìm thấy bài ngôi thứ nhất nào trong 2025–2026 phàn nàn rằng họ đã thử `PageGuide` hay `Copilot Vision` và cần thêm Context Checks + ẩn PII. Vậy Q2 chỉ ở mức **GIẢ THUYẾT / SUY LUẬN**.
- **Kế hoạch demo không phần cứng + so cạnh (Q3):**
  - 4 ngày làm được hoàn toàn: Extension Chrome MV3 + trang web mô phỏng cổng thuế/phúc lợi có các bẫy kinh điển (trường SSN nhạy cảm, checkbox bắt buộc ẩn trong tab phụ, session timeout banner).
  - Demo đặt cạnh 2 màn hình: (1) Trợ lý kiểu PageGuide/vision gửi raw DOM/ảnh (hiển thị log dữ liệu SSN bị gửi ra ngoài và bấm "Next" trôi qua khi ô vẫn lỗi validation) vs (2) Clone Apple Guide chặn gửi SSN bằng mask cục bộ (`[SSN_REDACTED]`) + kiểm Context Check DOM trước khi bật nút bước kế tiếp kèm hộp thoại *"Oops!"* đặc trưng của Apple Guide 1994.
- **Nguồn dữ liệu hợp pháp:** Form mẫu tự tạo mô phỏng cấu trúc công khai (W-4/SSA-44 tham chiếu công khai) hoặc tài liệu công khai CC0/public domain.
- **Rủi ro lớn nhất:** Ban giám khảo thấy `PageGuide` (09/2026) và `Pagewalk` (04/2026) đã làm quá sát phần lõi ("DOM highlight guide"), nên Innovation bị chấm thấp (2/5).
- **Phép thử rẻ nhất làm đổi phán quyết:** Cho 3 người không rành công nghệ thử hoàn thành 1 biểu mẫu 8 bước có bẫy validation bằng `PageGuide` (tự cài từ GitHub) so với prototype có Context Check + ẩn PII trong 2 giờ. Nếu PageGuide đã giúp họ qua 8/8 bước mà không cần Context Check → giữ **STAY DEAD**; nếu PageGuide làm họ kẹt ở lỗi validation/lộ PII và người dùng chuộng bản Context Check → cân nhắc **REVIVE** làm phương án dự phòng.

---

#### 2. C16 — HyperCard → Đưa stack HyperCard cũ lên trình duyệt (Ưu tiên #2)
- **Đối thủ mạnh nhất (2025–2026):**
  1. **`stachon/hc2html`** — **ĐÃ XÁC MINH** (truy cập API & README 2026-11-29): tạo và push `2026-09-04` (11★, MIT). Đọc trực tiếp file HyperCard 2.x, giải mã bitmap WOBA sang PNG có alpha channel, đọc resource fork (`ICON`, `ICN#`, `CURS`, `snd ` → WAV), chạy runtime JS HyperTalk và xuất **1 file `.html` tự chạy**. Tác giả thử trên ~250 stack (gồm ~190 stack từ Internet Archive), tỷ lệ cảnh báo câu lệnh `< 0.5%`.
  2. **`cleobuline/hc`** — **ĐÃ XÁC MINH** (truy cập API, `README.md`, `xcmd/MANUEL.md` 2026-11-29): tạo `2026-07-25`, push `2026-11-29` (25★, MIT). App macOS gốc, mở thẳng stack HyperCard 2.x không cần chuyển đổi, tương thích `99.7%` script trên tập thử nghiệm, biên dịch XCMD nguồn C sang WebAssembly.
  3. **`Infinite Mac`** — **ĐÃ XÁC MINH** (`https://infinitemac.org/`, truy cập 2026-11-29): chạy trực tiếp System 1.0 → Mac OS 9 trong mọi trình duyệt qua WebAssembly, kéo-thả disk image/file stack.
  4. **`JohnEarnest/Decker`** (1.681★, push 2026-11-27), **`moltenform/vipercard`**, **`defano/wyldcard`** — các bản viết lại/hậu duệ đang hoạt động.
- **Chỗ yếu cụ thể có bằng chứng (Q1):**
  - `hc2html`: **ĐÃ XÁC MINH** không hỗ trợ HyperCard 1.x (`format < 8`), lệnh vẽ runtime (`choose tool`, `click at`, `drag`), XCMD/XFCN, styled text runs, stack có mật khẩu.
  - `cleobuline/hc`: **ĐÃ XÁC MINH** chỉ chạy macOS, XCMD đòi mã nguồn C để biên dịch lại sang `.wasm` chứ không chạy binary 68k thô.
  - **Nhưng:** `Infinite Mac` (chạy thẳng trên trình duyệt) đã chạy được nguyên bản HyperCard 1.x/2.x + XCMD 68k + công cụ vẽ trên mọi HĐH!
- **Ai bị khổ (Q2):** Không tìm thấy bằng chứng 2025–2026 nào về nhóm người dùng ngoài giới sưu tầm retro (những người đã dùng `Infinite Mac`, `Basilisk II`, `hc2html`, `hc`) bị chặn đến mức cần thêm công cụ web mới. (`archive.org` và `r/VintageApple` bàn cách giữ resource fork bằng `.bin`/`.hqx` trước khi mở — đây là bước đóng gói file chứ không thiếu trình chạy).
- **Demo không phần cứng (Q3):** Có thể dùng stack public domain từ `archive.org/details/hypercardstacks` hoặc `hc2html/tools/make_demo_stack.py`, nhưng giá trị gia tăng so với `hc2html` + `Infinite Mac` quá nhỏ.
- **Rủi ro lớn nhất:** Hai dự án nguồn mở ra ngay nửa cuối 2026 (`hc` 07/2026, `hc2html` 09/2026) đã giải quyết sạch bài toán cốt lõi.
- **Phép thử rẻ nhất:** Tìm 5 stack công cộng HyperCard 1.x hoặc stack dùng XCMD phổ biến bị cả `hc2html` lẫn `Infinite Mac` làm hỏng; nếu không tìm thấy ca thực tế → **STAY DEAD**.

---

#### 3. C17 — HyperCard → Giáo viên tự tạo bài học phân nhánh tương tác (Ưu tiên #3)
- **Đối thủ mạnh nhất (2025–2026):**
  1. **`Lumi Education` (`lumi.education`)** — **ĐÃ XÁC MINH** (`https://lumi.education/en/`, truy cập 2026-11-29): cung cấp **Lumi Desktop Editor** mã nguồn mở miễn phí + **Lumi Cloud**, cho phép tạo nội dung H5P (quiz, kéo-thả, video tương tác) và xuất thẳng **HTML, SCORM, `.h5p`**, chia sẻ link/embed/QR code không cần trường cài Moodle/WordPress. (*Snippet-only*: Lumi Cloud free 15 MB/file, không giới hạn tổng dung lượng; Pro ~€10/tháng).
  2. **`H5P` (`h5p.org` & `h5p.com`)** — **ĐÃ XÁC MINH** (truy cập 2026-11-29): `H5P.org` chỉ cho thử 3 dạng đơn giản; `H5P.com` bắt đầu từ `3 to 10 authors` (*snippet-only*: ~$1.560+/năm), nhưng **Lumi** đã lấp đúng lỗ hổng "giáo viên đơn lẻ không có LMS" này!
  3. **`Twine`** — (*snippet-only* từ hướng dẫn giảng dạy & Reddit): 100% miễn phí, sơ đồ nút trực quan, xuất 1 file HTML; nhưng giáo viên/học sinh vấp cú pháp macro Harlowe (`(if:)`) khi làm biến/điểm và hay mất bài do lưu ở `localStorage` trình duyệt.
  4. **`Genially`** — (*snippet-only*): miễn phí cho giáo dục làm bài phân nhánh/escape room kéo-thả không cần code, nhưng bản miễn phí dính watermark/công khai và khóa tải offline/SCORM.
  5. **`Decker` (`beyondloom.com/decker/`)** — **ĐÃ XÁC MINH** (truy cập 2026-11-29; 1.681★, push 2026-11-27): xuất 1 file `.html` tự chạy có giữ công cụ chỉnh sửa, nhưng logic phức tạp phải dùng ngôn ngữ `Lil` (kiểu APL/Q).
- **Chỗ yếu cụ thể (Q1):** Mỗi công cụ có ma sát nhỏ (`Twine` khó cú pháp biến & lưu `localStorage`; `Genially` watermark/public; `H5P.com` không bán cho 1 GV; `Decker` dùng `Lil`), **nhưng không có một lỗ hổng chung chưa được giải**, vì GV không cần code chọn `Lumi` / `Genially` / `Wordwall`, còn bài phân nhánh thuần chọn `Twine`.
- **Ai bị khổ (Q2):** Phàn nàn trên Reddit (`r/twinegames`, `r/instructionaldesign`) là thật về cú pháp Twine và chi phí H5P.com, nhưng giáo viên đã có lối thoát sẵn (`Lumi`, `Genially`, `Wordwall`). Không có bằng chứng cần một công cụ kiểu HyperCard.
- **Demo không phần cứng (Q3):** Dựng được trong 4 ngày (trình tạo card-branching xuất 1 file HTML), nhưng Innovation (1/5) và Resurrection fit rất yếu.
- **Rủi ro lớn nhất:** Làm lại một phiên bản kém phong phú hơn `Lumi` + `Twine` + `Genially`.
- **Phép thử rẻ nhất:** Hỏi 5 giáo viên phổ thông xem nếu dùng miễn phí `Lumi` (tạo H5P xuất HTML/QR) hoặc `Genially` free, tác vụ bài học nhánh nào họ vẫn không làm được; nếu không có → **STAY DEAD**.

---

#### 4. C15 — Web cũ → Chủ trang / người lưu trữ giữ bản chạy offline toàn trang (Ưu tiên #4)
- **Biến thể sắc nét đề xuất:** *Trình lưu trữ toàn trang SPA/có đăng nhập không cần CLI — chạy từ phiên trình duyệt đang mở, xuất đồng thời thư mục HTML tĩnh mở bằng click đúp và gói `.wacz`.* (**Khuyến nghị: gộp vào ứng viên 1 `A-P4 + O1-B`, không xây độc lập.**)
- **Đối thủ mạnh nhất (2025–2026):**
  1. **`gildas-lormeau/single-file-cli`** — **ĐÃ XÁC MINH** (`README.MD` & API, 1.714★, push `2026-11-29`): dùng Chromium/Firefox headless thực thi JS; đã hỗ trợ `--create-browser-profile` để đăng nhập thủ công trước và `--crawl-links=true --crawl-inner-links-only=true --crawl-max-depth=2 --crawl-save-archive=true` để crawl nhiều trang thành HTML tự chứa và đánh dấu link chưa lưu! Nhược điểm duy nhất: phải chạy bằng **CLI / Docker**.
  2. **`ArchiveWeb.page` (`webrecorder/archiveweb.page`)** — **ĐÃ XÁC MINH** (`README.md` & GitHub issues, truy cập 2026-11-29): dùng Chrome Debugging Protocol (chỉ chạy Chrome/Chromium extension hoặc Electron), lưu vào IndexedDB (dễ phình RAM/storage khi crawl lớn), xuất `.wacz`/`.warc` đòi hỏi ReplayWeb.page để mở lại, **phải bấm tay từng trang**; các issue mở 05–09/2026 ghi nhận lỗi mất cookie hoặc lưu thiếu trang động (`#367`, `#368`, `#372`, `#386`).
  3. **`ArchiveBox`** — **ĐÃ XÁC MINH** (29.117★, push 2026-11-27, 155 open issues): Docker/CLI nặng, hay vướng Cloudflare và phụ thuộc nhiều extractor (*snippet-only* Reddit).
  4. **`HTTrack` / `Cyotek WebCopy` / `SiteSucker`** — (*snippet-only*): tải HTML tĩnh nên vỡ trên SPA (React/Vue/Next) và bị Cloudflare chặn.
- **Chỗ yếu cụ thể (Q1):** Người không rành CLI muốn lưu toàn bộ một microsite/tài liệu JS động hoặc khu vực đã đăng nhập hiện bị kẹt giữa: `HTTrack` (vỡ JS/SPA), `ArchiveWeb.page` (bắt buộc click tay + chỉ ra `.wacz` khó mở cho người bình thường), và `single-file-cli` / `ArchiveBox` (rất mạnh nhưng đòi hỏi CLI/Docker).
- **Ai bị khổ (Q2):** Thread `r/DataHoarder` 2025–2026 (*snippet-only*) cho thấy người dùng hỏi cách mirror site khi `HTTrack` gãy trên JS, nhưng cộng đồng này thường chuyển sang `single-file-cli` hoặc `ArchiveBox`; còn *chủ trang web đang hoạt động* (nhóm gốc của C15) thường có sẵn mã nguồn Git/CMS export (WordPress/Ghost/Substack). Do đó nhu cầu độc lập chỉ mức **◐**.
- **Demo không phần cứng (Q3):** Dựng được trong 4 ngày (Playwright/extension GUI mini-crawler trên một trang SPA mẫu đa trang có trạng thái đăng nhập giả lập, so cạnh `HTTrack` [vỡ trang trắng] và `ArchiveWeb.page` [tốn thao tác tay/ra `.wacz`]).
- **Rủi ro lớn nhất:** Đứng riêng chỉ là "bọc GUI cho `single-file-cli --crawl-links`", trùng vùng với `ArchiveWeb.page`, `Deadlink`, `Echo's of the Dead Web`, và không bằng phạm vi gộp `A-P4 + O1-B` (ứng viên 1).
- **Phép thử rẻ nhất:** Chạy `single-file-cli --crawl-links=true` trên 3 site SPA/tài liệu thật; nếu chạy sạch và chỉ thiếu nút bấm GUI → giữ vai trò phụ trợ cho ứng viên 1, **WEAK** nếu đứng một mình.

---

### Nhóm kiểm tra tiền lệ Kiroween 2025: C05 & C26

#### 5. C05 — Fax → Người cao tuổi dùng dịch vụ số qua giấy
- **Kiểm tra trực tiếp `Faxi` (`https://devpost.com/software/faxi-16iecy`, ĐÃ XÁC MINH 2026-11-29):**
  - **Faxi đã làm toàn bộ luồng đầu-cuối tại Kiroween 2025:** nhận fax thật qua Telnyx webhook → Gemini 2.0 Flash đọc chữ viết tay & dấu khoanh tròn → MCP servers xử lý Email (SES), tìm kiếm Amazon.jp (Playwright), thanh toán (Stripe), hỏi đáp AI → gửi fax phản hồi đã định dạng; mỗi người dùng còn có một email riêng gắn với số fax; xác nhận một bước bằng khoanh tròn trên giấy (*"no additional steps, no accounts, and no digital UI"*).
- **Q1 / Q2 / Q3:** Không còn góc nào không trùng đáng kể; bất kỳ biến thể phần mềm nào không có hạ tầng Telnyx/máy fax đều yếu hơn nguyên mẫu Faxi đã chạy số thật (`+1-302-400-8899` / `+81-50-5050-8899`).
- **Phán quyết:** **STAY DEAD**.

#### 6. C26 — i-mode → Cổng dịch vụ nhẹ trên điện thoại phím
- **Kiểm tra trực tiếp `BlueKai` (`https://devpost.com/software/bluekai-bluesky-on-a-flip-phone`, ĐÃ XÁC MINH 2026-11-29):**
  - **BlueKai đã làm trọn bài toán Kiroween 2025 cho KaiOS 2.5:** viết bằng Preact + Webpack 5 + Babel transpile về ES5 cho **Gecko 48** (RAM 256MB), nén còn **73KB gzipped** (dưới ngân sách 200KB), điều hướng D-pad + softkey theo ngữ cảnh, cache đọc offline, chế độ tiết kiệm dữ liệu (tắt ảnh), hỗ trợ **8 ngôn ngữ gồm RTL tiếng Ả Rập**.
  - **Tình trạng KaiOS 2025–2026 (*snippet-only*):** WhatsApp đã ngừng hỗ trợ KaiOS đầu năm 2025 (chặn cài mới từ 06/2024, ngắt hoàn toàn đầu 2025); cộng đồng dumbphone chuyển sang máy nắp gập chạy Android rút gọn (Cat S22 Flip, Qin).
- **Q1 / Q2 / Q3:** Đụng trực diện BlueKai về kỹ thuật Gecko 48/D-pad, trong khi hệ sinh thái KaiOS đã suy giảm mạnh. Mở rộng sang SMS/USSD dịch vụ công thì trùng với C03 và đụng rào nhà mạng.
- **Phán quyết:** **STAY DEAD**.

---

### Nhóm 7 ý tưởng còn lại: C02, C06, C28, C14, C38, C39, C41

#### 7. C02 — FidoNet → Chuyển tiếp thông báo bất đồng bộ khi mất mạng
- **Đối thủ 2025–2026:**
  - `Briar`: **ĐÃ XÁC MINH** (`https://briarproject.org/news/`, 2026-11-29) — **chính thức chuyển sang maintenance mode ngày 09/07/2026** (chỉ vá bảo mật/lỗi nghiêm trọng), và vẫn **không có app iOS** (chỉ Android + desktop beta 0.6.0).
  - `Bridgefy`: (*snippet-only* Google Play & Reddit) — đòi hỏi kết nối internet lần đầu mở/đăng nhập (`"Cannot connect with our services"`), khiến app vô dụng nếu người dùng tải/cài lại sau khi sự cố mất mạng đã xảy ra; mã nguồn đóng.
  - `Berty` (`berty/berty`, **ĐÃ XÁC MINH** GitHub API & README: 9.373★, push 2026-11-27): hỗ trợ BLE + mDNS không internet, có workflow iOS, nhưng cảnh báo chưa hardened.
  - `Delta Chat` (**ĐÃ XÁC MINH** `https://delta.chat/en/help`): dựa trên email/relay server (để đồng bộ khi một bên offline, không phải mesh thuần ngoài vùng phủ trừ khi cấu hình mạng cục bộ).
- **Q1 / Q2 / Q3:** Chỗ yếu Q1 của `Briar` (chết dần + không có iOS) và `Bridgefy` (đòi internet kích hoạt đầu) là **có thật**, nhưng **Q3 trượt/rất yếu** cho cuộc thi 4 ngày không phần cứng: Apple sandbox chặn BLE/socket chạy nền trên iOS là bức tường kỹ thuật khiến Briar bó tay suốt 9 năm, và không thể demo thuyết phục truyền hop thực tế trên trình duyệt nếu thiếu nhiều điện thoại thật.
- **Phán quyết:** **WEAK** (không đủ khả thi 4 ngày để REVIVE).

#### 8. C06 — TTY → Cầu nối chữ thời gian thực ngoài Mỹ
- **Hiện trạng 2025–2026:** Ngoài FCC RTT của Mỹ, châu Âu đã áp dụng **European Accessibility Act (EAA)** từ ngày **28/06/2025** bắt buộc RTT/Total Conversation trên 112 (*snippet-only* EENA/EDF/EFHOH, dù tiến độ triển khai giữa các nước còn lệch pha tới 2027/2030). Tại Việt Nam, không có TTY/TRS nhà mạng; người khiếm thính dùng OTT (Zalo/Messenger) + Live Captions / các dự án nhận diện VSL, còn điểm đau lớn là thiếu thông dịch viên ngôn ngữ ký hiệu tại bệnh viện (`tuoitre.vn`, *snippet-only*).
- **Q1 / Q2 / Q3:** Không thể nối tổng đài PSTN/nhà mạng Việt Nam trong 4 ngày (trượt Q3), còn ứng dụng chat/caption trên web thì đã có sẵn qua OTT + Live Captions.
- **Phán quyết:** **STAY DEAD**.

#### 9. C28 — Cyworld → Tái lập minihompy
- **Hiện trạng 2025–2026:** (*snippet-only*, trang gốc `mbiz.heraldcorp.com/article/10917926` trả 403): Công ty blockchain **SigmaChain** đã mua thương hiệu/dữ liệu để làm bản beta di động + Web3/Dotori kèm tranh chấp cổ đông. Bên ngoài không có quyền thương hiệu hay dữ liệu người dùng.
- **Phán quyết:** **STAY DEAD**.

#### 10. C14 — GeoCities → Trang cá nhân sáng tạo & neighborhood
- **Hiện trạng 2025–2026:** **ĐÃ XÁC MINH** `https://neocities.org/about` (miễn phí, không quảng cáo/watermark, tải về bất kỳ lúc nào) và `https://docs.bearblog.dev/private-blogs/` + `seo/`. Phàn nàn trên Reddit (*snippet-only*: Neocities gắn nhãn 18+ thiếu minh bạch, giới hạn 1GB free; Nekoweb chặn VPN lúc đăng ký; Bear Blog `noindex` gói miễn phí) đều là chính sách chống spam/chi phí vận hành server, không phải khoảng trống kỹ thuật một dự án hackathon 4 ngày giải được bền vững.
- **Phán quyết:** **STAY DEAD**.

#### 11. C38 — Encarta CD-ROM → Bách khoa toàn thư offline
- **Hiện trạng 2025–2026:** **ĐÃ XÁC MINH** `https://kiwix.org/en/` (cập nhật 29/10/2026) cung cấp đầy đủ Kiwix Reader, Kiwix Hotspot, Catalog, Imager Service. Phàn nàn chỉ là dung lượng file ZIM lớn (Wikipedia đủ ảnh ~100GB) hoặc cấu hình Raspberry Pi; nội dung Encarta còn bản quyền Microsoft.
- **Phán quyết:** **STAY DEAD**.

#### 12. C39 — LaserDisc → Hành trình video phi tuyến trong bảo tàng
- **Hiện trạng 2025–2026:** (*snippet-only*): `Domesday86` / `ld-decode` + CHM đang số hóa tín hiệu RF thô trước khi đĩa hỏng (*laser rot*) và đầu đọc (ngừng sản xuất từ 2009) hỏng hẳn. Đòi phần cứng RF/đầu đọc + bản quyền đĩa, còn phát video tương tác trên web đã bão hòa.
- **Phán quyết:** **STAY DEAD**.

#### 13. C41 — Overhead projector → Lớp trong suốt khi dạy học
- **Hiện trạng 2025–2026:** **ĐÃ XÁC MINH** `https://www.openboard.ch/en/` và GitHub API `OpenBoard-org/OpenBoard` (`3.112`★, `v1.7.7` phát hành `2026-03-30`, push `2026-11-27`, GPLv3) hoạt động miễn phí trên Windows/macOS/Linux. Phàn nàn giáo viên chỉ ở hiệu năng mở PDF rất nặng hoặc nhập file bảng SmartBoard cũ.
- **Phán quyết:** **STAY DEAD**.

---

## 3. Top picks trong phạm vi W1 (tối đa 2 — đều ở mức WEAK dự phòng, không có REVIVE rõ rệt)

Đánh giá thẳng thắn theo đúng dữ liệu: **không có ý tưởng nào trong 13 mã của W1 đạt mức REVIVE đủ mạnh để vượt ứng viên dẫn đầu của run (Ứng viên 1 `A-P4 + O1-B` được làm sắc nét tránh trùng `Necrolink`/`Deadlink`)**. Nếu buộc chọn tối đa 2 phương án khả thi nhất từ scope W1 làm phương án dự phòng:

1. **A-P2 (Biến thể: Lớp phủ Chrome kiểu Apple Guide — ẩn PII cục bộ + Context Checks DOM tất định cho cổng công/thuế)** — **WEAK**
   - *Vì sao đứng #1 trong W1:* Dễ build nhất trong 4 ngày, không cần phần cứng, giá trị demo trực quan rất cao (đặt cạnh lớp phủ chỉ nhìn/gửi raw DOM để chỉ ra 2 lỗi: lộ PII lên cloud và cho qua bước khi field vẫn lỗi validation).
   - *Vì sao vẫn chỉ là WEAK (chưa REVIVE):* `tinxai/pageguide` (09/2026, Chrome Web Store) + `hamad501/pagewalk` (04–09/2026) + `Copilot Vision Highlights` (06/2025) đã phủ 80%+ lõi hướng dẫn trên trang, kéo điểm **Innovation xuống 2/5**, và thiếu bằng chứng Q2 trực tiếp rằng người dùng cuối/caregiver sẽ cài thêm extension thay vì vướng vào khâu định danh ID.me/mất giấy tờ.

2. **C15 (Biến thể: GUI không-CLI lưu toàn trang SPA có đăng nhập ra HTML + `.wacz`)** — **WEAK (nên gộp vào ứng viên 1 `A-P4 + O1-B`)**
   - *Vì sao đứng #2 trong W1:* Giải quyết ma sát có thật giữa `HTTrack` (gãy trên SPA) và `ArchiveWeb.page` (bắt click tay + chỉ ra `.wacz`), build 4 ngày gọn.
   - *Vì sao chỉ nên gộp, không đi riêng:* `gildas-lormeau/single-file-cli` đã có `--crawl-links` + `--create-browser-profile`; đứng một mình rất khó cạnh tranh với hàng loạt bài Kiroween 2025–2026 về web archiving/link rot (`Necrolink`, `Deadlink`, `Echo's of the Dead Web`).

---

## 4. Nhật ký tranh luận (Debate Log) và Thất bại (Failures)

### Debate Log (tóm tắt chi tiết ở `RUN/w1/challenges.md`)
- **← W3 (nhắm `W1-C2`):** Đã kiểm `cleobuline/hc/xcmd/MANUEL.md` (XCMD phải biên dịch lại từ nguồn C sang Wasm, macOS-only), `stachon/hc2html` (giải mã ảnh tĩnh WOBA→PNG nhưng bỏ paint runtime, XCMD, HC 1.x), và `infinitemac.org` (đã chạy System 1.0–OS 9 trên Wasm trình duyệt, mở được nguyên bản XCMD 68k + paint). Kết luận: giữ C16 **STAY DEAD**.
- **→ K4-C4:** Đã mở thành công 2 trang Devpost mà K4 gặp 403 (`deadlink-resurrect-the-dead-web` và `echo-s-of-the-dead-web`), xác nhận cả hai chỉ bắt network fail / HTTP 404 → Wayback, giúp củng cố luận điểm chỉ nhánh **soft-404 / redirect-về-gốc 200 OK** mới không trùng tiền lệ Kiroween.
- **→ W3-C1 & W3-C13:** Đã mở kiểm `https://audio.js.org/modules/denoise/` xác nhận chính tác giả công bố thuật toán dewow không sửa được random tape wow trên giọng nói/nhạc không có pilot tone, và 50Hz hum chỉ giảm nhẹ → xác nhận rủi ro kỹ thuật cực cao cho CS1.
- **→ W2-C10:** Gợi ý đối chứng `RSSNext/Folo` #780 với `Feedly`/`Inoreader` (đã có dedup) trước tiền lệ `Watcher` (Kiroween 2025).
- **Orca checkpoints:** Kiểm tra `orca orchestration check` tại mốc ~20 phút (09:33), ~25 phút (09:36), và trước khi kết thúc — không có thư từ Coordinator.

### Failures & Giới hạn truy cập
- `https://mbiz.heraldcorp.com/article/10917926` (C28): `curl` nhận HTTP **403 Forbidden** (nginx) → phải dựa vào tóm tắt tìm kiếm (*snippet-only*).
- `https://blogs.windows.com/windowsexperience/2025/06/24/...` (A-P2): `curl` trả về rỗng sau lọc HTML (dựa lại vào ghi nhận `P2-R06` đã kiểm trong `phase-2-report.md` và tóm tắt tìm kiếm Microsoft Support).
- `https://lumi.education/en/pricing/` và `/en/lumi-cloud/` (C17): trả **404**; các con số `15 MB` / `€10/tháng` chỉ ở mức *snippet-only*.
- `https://raw.githubusercontent.com/tinxai/pageguide/master/content/api.js`: **404** (đã chuyển cấu trúc sang `content/tasks/guidev2.js`, đã mở kiểm thành công `guidev2.js` và `prompts.js`).
- Không phát hiện nỗ lực prompt injection nào trong các trang đã tải. Không chỉnh sửa bất kỳ tệp nào ngoài `RUN/w1/`.
