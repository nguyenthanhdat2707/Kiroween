# Cơ chế & Solution các phương án hồi sinh di sản số (K1, K2, K3) {#kiroween-solutions}

Sau 5 phép thử kỹ thuật E1–E5, **K3a (chạy backend gốc Synergy trên `php-wasm` + SQLite, kết hợp đóng gói tự phục hồi BagIt kiểu E2)** là phương án duy nhất còn lợi thế kỹ thuật rõ rệt để xây MVP.

- **K1 (PhET Flash + Ruffle)** kích hoạt falsifier ở E1 (`27/27` mô phỏng tải được; `19` đã có HTML5, `8/8` sim chưa có HTML5 đầy đủ đạt `3/3` task trong Ruffle), mất luận điểm "cứu chức năng đã mất" và vướng mâu thuẫn giấy phép PhET.
- **K2 (Timeline WACZ)** bị loại từ Stage 3 vì vướng bản quyền site thương mại, thiếu bằng chứng nhu cầu "đi dạo bảo tàng", và phần mạnh nhất trùng lặp với K1.
- **K3a (Synergy trên `php-wasm` 7.4)** chạy được chính backend CodeIgniter gốc không cần server (`9/10` oracle ở `3/3` lần chạy, chỉ sửa `8` hunk mã và `2` cấu hình), nhưng gói demo nặng (`227,3 MB` tải về, `1,72 GB` RSS Chrome) và neo Resurrection nằm ở "dịch vụ đã chết".
- **Cơ chế E2 (BagIt 1.0 + sandbox `bwrap` không mạng)** đã được kiểm chứng độc lập bởi model khác họ (`3/3` sim, `9/9` task), có thể tái sử dụng trực tiếp để đóng gói K3a.

@answer scope="Run 2026-11-26-mission-heritage-resurrection & 2026-11-26-technical-validation · Dữ liệu thực đo trên 5 phép thử E1–E5"
@meta locale=en style=editorial
@source brief_tech title="Technical Validation Brief (2026-11-26)" path=runs/2026-11-26-technical-validation/human/technical-validation-brief.md
@source brief_prod title="Product Decision Brief (Stage 3)" path=runs/2026-11-26-mission-heritage-resurrection/human/product-decision-brief.md
@source w1_e1 title="W1 E1 Report: PhET Inventory & Ruffle" path=runs/2026-11-26-technical-validation/w1/report.md
@source w2_e3 title="W2 E3 Report: K3 Candidate Search" path=runs/2026-11-26-technical-validation/w2/report.md
@source w3_e4 title="W3 E4 Report: Wasm Runtime Feasibility" path=runs/2026-11-26-technical-validation/w3/report.md
@source w3_e5 title="W3 E5 Report: Synergy on php-wasm" path=runs/2026-11-26-technical-validation/w3/e5/report.md
@source w4_e2 title="W4 E2 Report: Independent BagIt Restore" path=runs/2026-11-26-technical-validation/w4/report.md
@source exec_log title="Coordinator Execution Log & Sandbox Audit" path=runs/2026-11-26-technical-validation/coordinator/execution-log.md

## So sánh cơ chế và kết quả 3 phương án của các agent {#options-comparison}

Ba phương án K1, K2, K3 đều chia sẻ một nguyên tắc thiết kế chung do 3 agent Stage 1–2 thống nhất: **không chạy server ứng dụng sống** và **không cạnh tranh ở tầng lưu trữ thô** với Internet Archive, Flashpoint hay Software Heritage. Điểm khác biệt nằm ở runtime phía trình duyệt và phần giá trị giám tuyển cộng thêm.

| Tiêu chí | K1 · Phòng đọc Flash (PhET) | K2 · Dòng thời gian WACZ | K3 · Hậu kỳ không máy chủ (Synergy) |
| --- | --- | --- | --- |
| Cơ chế chạy lại | Ruffle Wasm (`.swf` bất biến) cạnh bản HTML5 | ReplayWeb.page đọc file WACZ nhiều mốc | `php-wasm` 7.4 chạy CodeIgniter gốc + SQLite {good:K3a đột phá} |
| Tầng dữ liệu / gói | BagIt 1.0 + `manifest-sha256.txt` + Ruffle pin | Nhiều capture WACZ trên origin cô lập | Dump MySQL `151,1 MB` convert sang SQLite `211 MB` |
| Trạng thái kiểm chứng | E1 kích hoạt falsifier (`27/27` chạy sẵn); E2 đạt `9/9` {bad:Mất khác biệt lõi} | Dừng ở Stage 3 (chưa kiểm thử kỹ thuật) {bad:Loại sớm} | E3 (`2/17` đạt), E4 (`pass`), E5 (`9/10` oracle, `3/3` lần) {good:Khả thi} |
| Giấy phép dữ liệu & mã | Mâu thuẫn: trang licensing ghi `CC BY 3.0`, API ghi `CC BY-NC 4.0` + `GPL 2.0` {caution:Rủi ro pháp lý} | Vướng bản quyền khi chụp site thương mại {bad:Hạn chế} | Mã MIT + dữ liệu `CC-BY-4.0` trên Zenodo {good:Sạch nhất} |
| Khối lượng tải & RAM | Ruffle + 27 SWF chỉ `9,35 MB` (rất nhẹ) {good:Nhẹ} | Phụ thuộc dung lượng từng capture WACZ | `227,3 MB` tải về; `641,7 MB` JS heap; `1,72 GB` RSS Chrome {caution:Demo nặng} |
| Neo chủ đề Resurrection | Mạnh: Flash Player EOL (2020) ở trung tâm | Yếu nếu là HTML thường; mạnh khi có Flash | Trung bình: dịch vụ hết grant (2014–2020), chạy trên PHP 7.4 {caution:Neo yếu hơn Flash} |
| Tổn thất chức năng | Chỉ sai khác font (`Unknown device font`) và cắt chữ nhẹ | Đồng bộ theo mốc, không đồng bộ từng click | Mất tính năng Python 2.7 + MEME (motif search, upload, export) |

@callout id=k3a-vs-k3b level=note title="Phân biệt K3a (chọn) và K3b (không đủ mới)"
| K3a chạy **chính mã nguồn ứng dụng gốc** (controller, model, view CodeIgniter của Synergy) trên `php-wasm` nên giữ được logic nghiệp vụ, giao diện và session gốc. K3b chỉ nạp dữ liệu SQLite vào **Datasette Lite** (`Pyodide`); E4 chứng minh K3b chạy được với DB `10–100 MB`, nhưng đây chỉ là dùng công cụ xem bảng sẵn có chứ không hồi sinh web app gốc. |

## Kiến trúc tổng thể: Client-Side Zero-Server & Bảo toàn độc lập {#architecture-overview}

Toàn bộ giải pháp tách biệt rạch ròi giữa **lớp lưu trữ tĩnh / gói bàn giao** và **lớp thực thi phía trình duyệt**, đồng thời tách **trường kiểm chứng tất định** (hash, phiên bản engine, oracle) khỏi **lớp chú giải do AI soạn**.

@architecture id=solution-arch title="Kiến trúc 3 phương án hồi sinh không máy chủ"
| storage | Kho lưu trữ tĩnh (BagIt / Object Store + CORS) | database |
| k1_sim | K1: SWF gốc + Ruffle 0.8.0 (Wasm) | frontend |
| k2_wacz | K2: WACZ + ReplayWeb.page (origin riêng) | frontend |
| k3_php | K3a: php-wasm 7.4 + CodeIgniter gốc | backend |
| k3_db | K3a: Synergy SQLite 211 MB (VFS trình duyệt) | database |
| card | Thẻ độ trung thực (Hash / Oracle / AI có duyệt) | security |
| storage > k1_sim | tải SWF + Ruffle | |
| storage > k2_wacz | tải WACZ | |
| storage > k3_php | tải app 1,9 MB + wasm 13,7 MB | |
| storage > k3_db | nạp DB 211 MB | |
| k3_php > k3_db | truy vấn sqlite3 + regexp() | |
| k1_sim > card | xuất log stub & font | dashed |
| k3_php > card | xuất 8 hunk vá & tính năng mất | dashed |

@steps id=arch-steps
| s1 | Kho lưu trữ tĩnh | Chỉ phục vụ tệp tĩnh qua CORS hoặc phát hành gói BagIt offline; bỏ hoàn toàn server PHP/MySQL sống và gánh nặng vá bảo mật (`£2.000/năm` SLA ở KDL). | solution-arch | storage |
| s2 | K1: SWF gốc + Ruffle 0.8.0 | Chạy SWF phía client với `allowNetworking: "none"`, đặt cạnh bản HTML5 kế nhiệm. Đạt `27/27` ở E1 nên không còn khoảng trống kỹ thuật để "cứu". | solution-arch | k1_sim |
| s3 | K2: WACZ + ReplayWeb.page | Chụp tối thiểu 2 mốc thời gian, phát trong origin tách biệt để tránh `X-Frame-Options`. Dừng ở Stage 3 vì trùng K1 và thiếu nhu cầu. | solution-arch | k2_wacz |
| s4 | K3a: php-wasm 7.4 + CodeIgniter | Chạy trực tiếp `index.php`, router, controller, view và `ci_sessions` của Synergy trong WebAssembly thay cho máy chủ Apache/PHP 5 gốc. | solution-arch | k3_php |
| s5 | K3a: Synergy SQLite 211 MB | Chuyển đổi từ MariaDB dump (`151,1 MB`), giữ nguyên `16` bảng (`~3,31M` dòng) và `4` VIEW. Là nguyên nhân chính khiến tổng tải đạt `227,3 MB`. | solution-arch | k3_db |
| s6 | Thẻ độ trung thực | Tách dữ liệu đo được bằng code (SHA-256, `8` hunk sửa mã, danh sách tính năng mất) khỏi phần giải thích của AI. | solution-arch | card |

## Cơ chế chuyển đổi K3a: Đưa Synergy (PHP 5 + MySQL) vào trình duyệt {#k3-mechanism}

Worker W3 đã chứng minh không cần viết lại ứng dụng: chỉ cần chuyển tầng dữ liệu sang SQLite, xử lý các điểm không tương thích giữa MySQL/Linux shell và `php-wasm` SQLite VFS, giữ nguyên toàn bộ tầng hiển thị Cytoscape/DataTables gốc.

@workflow id=k3-pipeline title="Pipeline hồi sinh Synergy (K3a) trong E5"
| lane prep | Chuẩn bị DB |
| lane patch | Vá 8 hunk code |
| lane runtime | Chạy Wasm |
| dump | Dump 151 MB | database | prep |
| conv | mysql2sqlite + 4 VIEW | backend | prep |
| hunk1 | Thay git describe | security | patch |
| hunk2 | Thêm REGEXP & COUNT | backend | patch |
| run | php-wasm 7.4 | frontend | runtime |
| dump > conv | 3,31M dòng | |
| conv > hunk1 | 211 MB | security |
| hunk1 > hunk2 | hết treo | |
| hunk2 > run | 8 hunk | emphasis |

@steps id=k3-steps
| k1 | Dump 151 MB | Xuất `synergy_db_20201214.sql.gz` (`40,8 MB` nén, `151,1 MB` SQL) chứa `16` bảng InnoDB/MyISAM và `4` VIEW dùng `REGEXP`. | k3-pipeline | dump |
| k2 | mysql2sqlite + 4 VIEW | Nạp `16/16` bảng (`~3,31M` dòng) trong `57,1 s`; `mysql2sqlite` âm thầm bỏ `4` VIEW nên phải tách và tạo lại bằng tay (`patches/db-views.sql`). | k3-pipeline | conv |
| k3 | Thay git describe | Lệnh `` `git describe` `` ở `header.php` gọi `popen()` làm `php-wasm` treo vĩnh viễn không báo lỗi. Đổi thành `'v1.0.0'` (các lệnh Python 2/MEME dùng `popen` gắn nhãn `lost`). | k3-pipeline | hunk1 |
| k4 | Thêm REGEXP & COUNT | Đổi driver `mysqli` sang `sqlite3`; đăng ký `regexp()` trong `MY_Controller.php`; thay `SQL_CALC_FOUND_ROWS` bằng `SELECT COUNT(*) FROM (...)` ở `Gene_model` và `Genelist_model`. | k3-pipeline | hunk2 |
| k5 | php-wasm 7.4 | Dùng PHP `7.4.33` hiện hành (tránh PHP `5.6` cũ thiếu `mbstring`/`iconv`); giữ nguyên `CONCAT()` và `implode()`. Cold start `3,02 s`, đạt `9/10` oracle ở `3/3` lần chạy. | k3-pipeline | run |

## Bốn phát hiện kỹ thuật then chốt từ E4 & E5 {#k3-findings}

- **Bẫy treo tiến trình ở `php-wasm`:** Mọi lệnh gọi shell (backtick, `exec`, `popen`, `proc_open`) đều làm runtime treo vô thời hạn thay vì ném exception. Bất kỳ app K3a nào khác bắt buộc phải quét tĩnh toàn bộ mã nguồn để vô hiệu hóa shell call hoặc gắn `php.setSpawnHandler()` trả lỗi ngay.
- **Mất ngầm dữ liệu khi convert DB:** `mysql2sqlite` trả exit code `0` và stderr rỗng dù đã bỏ toàn bộ `4` VIEW MySQL. Không thể tin công cụ chuyển đổi tự động mà thiếu kiểm tra schema và câu lệnh DDL sau convert.
- **Lựa chọn phiên bản runtime (E4):** `@php-wasm/web` bản mới chỉ duy trì `5.2` và `7.4–8.5` (`5.6` chỉ nằm ở gói `0.1.18` năm 2023 và thiếu nhiều extension). Pyodide chạy Python `3.14.2`, hoàn toàn không có Python 2 nên lớp phụ trợ Python `2.7` + MEME của Synergy không chạy được.
- **Định lượng bộ nhớ & tải trang (E5):** Cold start chỉ mất `3,02 s` trên loopback (boot PHP `709 ms`, mount app `1,69 s`, mount DB `2,41 s`, request `/` `313 ms`), nhưng tổng dung lượng tải lên tới `227,3 MB` và DB nằm cả ở JS lẫn Wasm FS khiến Chrome RSS đạt `1.722 MB`.

## So sánh chi phí tải và bộ nhớ các stack Wasm (đo ở E4 & E5) {#runtime-metrics}

Biểu đồ dưới tổng hợp số liệu thực đo trong Chromium headless (`bwrap`, không mạng) để thấy rõ đánh đổi giữa chạy backend gốc (`php-wasm` 7.4 cho Synergy), Python framework trên Pyodide (cho NTS) và công cụ xem bảng Datasette Lite (K3b).

```mermaid title="Peak RSS của Chromium (MB) so với mức Idle 1017 MB (ĐÃ XÁC MINH từ E4 & E5)"
xychart-beta
  x-axis ["Idle", "PHP 5.6 (test)", "PHP 7.4 (test)", "Pyodide Pyramid", "Datasette 100MB", "Synergy K3a"]
  y-axis "Peak RSS (MB)" 0 --> 1800
  bar "Peak RSS (MB)" [1017, 1070, 1145, 1189, 1502, 1722]
```

@facts id=synergy-breakdown
| Tổng dung lượng tải K3a (Synergy) | `227,3 MB` (`211,0 MB` DB + `13,7 MB` PHP Wasm + `1,9 MB` App + `0,7 MB` JS) |
| Độ trễ từng trang Synergy (trung vị) | Trang chủ `313 ms` · Gene `128 ms` · Genetable `246 ms` · Network 494 node `1.479 ms` |
| Thời gian boot Pyodide (E4) | `30,2 s` với Pyramid (`66 ms`/req) · `39,1 s` với Flask (`574 ms`/req) · Cần vá tay `zope.interface` |
| Kết quả Oracle Synergy (E5) | `9/10` pass (`3/3` lần chạy). Câu #3 trượt do worker viết sai chuỗi spec, app vẫn trả đúng gen `ssr8047` |

## Cơ chế đóng gói tự phục hồi & Kiểm thử độc lập (E2) + Cách Orca điều phối {#e2-and-orca}

Ngoài bài toán chạy app, Orca và các agent còn giải quyết hai bài toán kiến trúc: **làm sao đảm bảo gói lưu trữ tự phục hồi không phụ thuộc nền tảng** (E2) và **làm sao cô lập rủi ro khi agent tự động tải/chạy mã lịch sử cũ** (M1 sandbox).

@sequence id=e2-restore-flow title="Quy trình đóng gói (W1) và phục hồi độc lập không mạng (W4)"
| actor w1 | W1 Packager (Claude) | backend |
| actor bag | Gói BagIt 1.0 (52 file) | database |
| actor w4 | W4 Restorer (Gemini) | frontend |
| actor bwrap | Bubblewrap (bwrap) | security |
| w1 | bag | Đóng gói SWF + Ruffle 0.8.0 + harness + oracle |
| w1 | bag | Sinh manifest-sha256 & Payload-Oxum (44 MB) |
| bag | w4 | Chỉ cấp đường dẫn gói (phiên mới, không ngữ cảnh E1) |
| w4 | bag | Kiểm 52/52 payload + 3/3 tag hash |
| w4 | bwrap | Khởi chạy --unshare-all (chặn mạng) |
| bwrap | w4 | Trả ảnh chụp: 3/3 mở, 9/9 oracle pass | emphasis |

@steps id=e2-steps
| e1 | Đóng gói BagIt 1.0 | Đóng gói `equation-grapher`, `stern-gerlach`, `resonance` kèm tarball Ruffle `0.8.0` và bản giải nén, `player.html` cấu hình khóa mạng, `drive.py` thuần stdlib Python và `RESTORE.md`. | e2-restore-flow | w1 |
| e2 | Kiểm tra độc lập (W4) | Dùng model khác họ (`Gemini 4 Hydrogen High`), phiên hoàn toàn mới không đọc báo cáo của W1; xác minh toàn vẹn `100%` và mở chạy offline trong `~5 phút`. | e2-restore-flow | w4 |
| e3 | Cô lập thực thi lịch sử (`run-isolated.sh`) | Vì `agy --sandbox` cho phép agent tự bypass, Coordinator chọn mô hình M1: agent chạy trên host nhưng **mọi** thực thi SWF/Wasm/PHP/Python/Chromium phải đi qua `bwrap --unshare-all --cap-drop ALL --clearenv`. | e2-restore-flow | bwrap |

@callout id=orca-lessons level=warning title="6 lỗi tài liệu E2 và lỗ hổng an ninh đã phát hiện khi điều phối Orca"
| Tài liệu `RESTORE.md` cần vá trước khi dùng cho K3a: thiếu liệt kê `bwrap`, `tar`, `diff`; thiếu bước check `tagmanifest-sha256.txt`; bước đối chiếu Ruffle ghi vào `/tmp/rufcheck` ngoài sandbox; bước mở GUI tương tác không chạy trong wrapper headless; và Flash SharedObject dùng chung profile làm ẩn hộp thoại Agreement từ sim thứ hai. |
| Bài học an ninh khi điều phối agent: ở E4, script `mirror_pypi.py` của W3 đã gọi `eval()` trên chuỗi lấy từ PyPI ngoài `bwrap` (đã quét lại `122` JSON và cấm ở E5). Việc tách bạch bước tải về (`quarantine`) với bước thực thi (`bwrap` không mạng) và hậu kiểm `exec_monitor.py` cùng `sha256` repo là bắt buộc khi cho agent làm việc với mã cũ. |

## Hướng đi & Quyết định cần chốt để hoàn thiện Solution (D1–D5) {#decision-checklist}

Từ kết quả trên, solution hoàn chỉnh cho hackathon (hạn nộp `05/12/2026 05:00 VN`) là **nền tảng K3a với Synergy làm demo chủ lực**, tích hợp **chuẩn đóng gói BagIt + kiểm tra độc lập kiểu E2** và **Thẻ độ trung thực** ghi nhận rõ `8` hunk vá + tính năng Python 2 bị mất.

- [ ] **D1 · Chốt cơ chế MVP:** Chọn **K3a với Synergy + gói tự phục hồi BagIt kiểu E2** (khuyến nghị), hay chọn K1 rút gọn (chỉ giải thích + gói), hoặc dừng.
- [ ] **D2 · Xử lý bài toán kích thước demo (`227,3 MB` / `1,72 GB` RSS):** Giữ nguyên toàn bộ DB để đảm bảo tính trọn vẹn, hay trích xuất tập con dữ liệu (subset) có ghi chú minh bạch trên Thẻ độ trung thực để tải nhanh trên mạng thật.
- [ ] **D3 · Kiểm chứng bên ngoài (V3 / H0):** Gửi thư xin phép hoặc trao đổi với tác giả Synergy / quản lý dự án DH về giá trị thực tế (do hiện chưa có bằng chứng nhu cầu/chi trả thật).
- [ ] **D4 · Nếu giữ hoặc dùng bất kỳ phần nào của K1:** Liên hệ PhET làm rõ xung đột giấy phép (`CC BY 3.0 US` trên trang web vs `CC BY-NC 4.0` + `GPL 2.0` trong API metadata).
- [ ] **D5 · Đóng gói & Commit:** Kiểm tra và commit kết quả run `2026-11-26-technical-validation` trước khi chuyển sang giai đoạn code MVP.
