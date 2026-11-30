# Giải mã 5 phép thử (E1–E5) và 4 lựa chọn ở cổng D1 {#validation-breakdown}

Trong bản kiểm chứng `2026-11-26-technical-validation`, 4 worker thực hiện **5 phép thử (E1–E5)** để tách **2 khái niệm K1 và K3**, rút ra **4 lựa chọn ở cổng D1**: **K3 với Synergy**, **K3 + gói tự phục hồi kiểu E2**, **K1 rút gọn**, hoặc **Dừng**.

- **E1 (W1)** bác bỏ luận điểm "cứu chức năng" của K1 vì `27/27` mô phỏng Flash PhET đã chạy được hoặc có bản HTML5.
- **E2 (W1 + W4)** chứng minh gói **BagIt 1.0** tự phục hồi offline `100%` bởi agent khác họ model; cơ chế này tái sử dụng được cho K3.
- **E3–E5 (W2 + W3)** chứng minh **K3a** khả thi trên app thật: backend PHP gốc của **Synergy** chạy trong `php-wasm` 7.4 đạt `9/10` oracle, chỉ sửa `8` hunk mã.
- **Phương án mạnh nhất:** kết hợp **K3a (Synergy)** với **gói tự phục hồi E2**, kèm phương án giảm dung lượng DB (`227,3 MB`) ở cổng D2.

@answer scope="Run 2026-11-26-technical-validation · Giải thích technical-validation-brief.md và w1/report.md"
@meta locale=en style=clean
@source brief_tv title="Technical Validation Brief" path=runs/2026-11-26-technical-validation/human/technical-validation-brief.md
@source rep_w1 title="W1 Report (E1 + E2)" path=runs/2026-11-26-technical-validation/w1/report.md
@source rep_w2 title="W2 Report (E3)" path=runs/2026-11-26-technical-validation/w2/report.md
@source rep_w3_e4 title="W3 Report (E4)" path=runs/2026-11-26-technical-validation/w3/report.md
@source rep_w3_e5 title="W3 Report (E5)" path=runs/2026-11-26-technical-validation/w3/e5/report.md
@source rep_w4 title="W4 Report (E2 Restore)" path=runs/2026-11-26-technical-validation/w4/report.md

## Toàn cảnh 5 phép thử (E1–E5) dẫn tới 4 lựa chọn ở D1 {#e1-e5-map}

Mỗi worker kiểm chứng một giả định sống còn. Nhánh **W1 → W4** kiểm tra K1 và cơ chế đóng gói E2; nhánh **W2 → W3** kiểm tra tính khả thi của K3 từ tìm app đến chạy thật.

@architecture id=validation-flow title="Từ 5 phép thử (E1–E5) đến quyết định D1"
| e1 | E1: W1 thử 27 SWF | frontend |
| e2 | E2: W4 phục hồi BagIt | security |
| e3 | E3: W2 lọc 17 app cũ | backend |
| e4 | E4: W3 đo runtime Wasm | backend |
| e5 | E5: W3 chạy Synergy | database |
| d1 | Chốt D1: K3a + E2 | security |
| e1 > e2 | falsifier bật | |
| e3 > e5 | chọn Synergy | |
| e4 > e5 | php-wasm 7.4 | |
| e2 > d1 | tái dùng BagIt | emphasis |
| e5 > d1 | 9/10 oracle | emphasis |

@steps id=flow-steps
| f1 | E1: W1 thử 27 SWF | Kiểm kê `27` Flash + `100` Java của PhET; chạy tự động `27/27` SWF trên Ruffle `0.8.0` và kiểm tay `8` sim chưa có HTML5 đầy đủ. Kết quả kích hoạt falsifier. | validation-flow | e1 |
| f2 | E2: W4 phục hồi BagIt | W1 đóng gói `3` sim thành BagIt `1.0`; W4 (Gemini phiên mới) chạy offline đạt `3/3` sim và `9/9` task. Cơ chế đóng gói này được giữ lại cho K3. | validation-flow | e2 |
| f3 | E3: W2 lọc 17 app cũ | Sàng lọc 5 kho (KDL, Endings, CLLD, DH labs, Zenodo). Chỉ `2/17` đạt 8 tiêu chí; chọn **Synergy** (MIT + CC-BY-4.0), loại NTS cho demo vì CC-BY-NC-ND. | validation-flow | e3 |
| f4 | E4: W3 đo runtime Wasm | Thử PHP `5.2–8.3` (không bản nào có `mysqli`, PHP `5.6` đã lỗi thời), Pyodide (`3.14`, không có Python 2) và Datasette Lite (`K3b`). | validation-flow | e4 |
| f5 | E5: W3 chạy Synergy | Convert `151 MB` MySQL sang `211 MB` SQLite, tạo lại `4` VIEW, vá `8` hunk code. Cold start `3,02 s`, đạt `9/10` oracle trong `3/3` lần chạy. | validation-flow | e5 |
| f6 | Chốt D1: K3a + E2 | K3 với Synergy là lựa chọn duy nhất còn khác biệt kỹ thuật, kết hợp gói BagIt từ E2 để bảo đảm tự phục hồi độc lập. | validation-flow | d1 |

## So sánh 4 phương án tại cổng quyết định D1 {#d1-options}

Bản brief đặt ra **4 lựa chọn ở D1**. Dưới đây là cơ chế, ưu nhược điểm và việc phải làm tiếp cho từng phương án.

| Tiêu chí | PA1 · K3 với Synergy (thuần) | PA2 · K3a + Gói tự phục hồi E2 | PA3 · K1 rút gọn (PhET + BagIt) | PA4 · Dừng nhánh hiện tại |
| --- | --- | --- | --- | --- |
| Cơ chế cốt lõi | Chạy web app CodeIgniter + SQLite trong `php-wasm 7.4` | K3a trên web + đóng gói toàn bộ thành BagIt offline | Trang so sánh Flash–HTML5 + thẻ độ trung thực + BagIt | Không xây MVP từ bộ K1/K3 |
| Điểm khác biệt kỹ thuật | Đột phá: giữ backend gốc không server {good:Còn lợi thế} | Mạnh nhất: cả chạy sống lẫn tự phục hồi {good:Đề xuất tốt nhất} | Mất luận điểm "cứu chức năng" sau E1 {bad:Yếu} | Không áp dụng |
| Rủi ro pháp lý | Sạch nhất: MIT + `CC-BY-4.0` {good:An toàn} | Sạch nhất: MIT + `CC-BY-4.0` {good:An toàn} | Mâu thuẫn giấy phép PhET (`BY 3.0` vs `BY-NC 4.0`) {bad:Phải hỏi PhET} | Không |
| Hạn chế cần xử lý | Tải `227,3 MB`, RAM `1,72 GB`; mất Python 2/MEME {caution:Nặng ở D2} | Nặng như PA1; cần sửa `6` lỗi mẫu tài liệu `RESTORE.md` {caution:Nặng ở D2} | Chỉ giải thích cặp cũ–mới; demo nhẹ (`9,35 MB`) | Mất thời gian tìm hướng mới khi còn `8,5` ngày |
| Việc tiếp theo | Chọn full DB hay subset (D2); hỏi tác giả (D3) | Như PA1 + đóng gói Synergy theo chuẩn BagIt | Hỏi PhET (D4); đo fidelity sâu hơn | Chuyển sang hướng khác ngoài K1/K3 |

## Giải phẫu W1: Cơ chế chạy bên trong E1 và E2 {#w1-anatomy}

Báo cáo W1 gồm 2 thí nghiệm lồng nhau: **E1** (3 bước đo xem PhET Flash còn "phần sót" nào không) và **E2** (đóng gói BagIt để chứng minh người lạ mở lại được).

@workflow id=w1-pipeline title="Quy trình 4 bước bên trong báo cáo W1"
| lane step0 | Step 0: Kiểm kê |
| lane step1 | Step 1: Triage |
| lane step2 | Step 2: Chức năng |
| lane bag | E2: Đóng gói |
| meta | API PhET (27 SWF) | database | step0 |
| triage | Ruffle + CDP + bwrap | security | step1 |
| func | 8 sim x 3 task | frontend | step2 |
| bagit | BagIt 1.0 (52 file) | backend | bag |
| meta > triage | 81 file tải 200 | |
| triage > func | 27/27 load OK | |
| func > bagit | 24/24 task đạt | emphasis |

@steps id=w1-steps
| w1s0 | API PhET (27 SWF) | Gọi API metadata PhET lấy `27` sim Flash (`20` AS2, `7` AS3) và `100` Java. Kiểm đếm thấy `19` đã có HTML5, `2` partial, `6` không có kế nhiệm. | w1-pipeline | meta |
| w1s1 | Ruffle + CDP + bwrap | Chạy từng SWF `20 s` trong Chromium `158` (SwiftShader) qua `WebSocket` CDP tự viết của Node `26`, bên trong `run-isolated.sh` không mạng. | w1-pipeline | triage |
| w1s2 | 8 sim x 3 task | Thử thao tác thật trên toàn bộ `8` sim chưa có HTML5 đầy đủ. Kết quả `24/24` task đạt; `4` lỗi lần đầu do tọa độ UI dịch chuyển đã chạy lại và đạt. | w1-pipeline | func |
| w1s3 | BagIt 1.0 (52 file) | Gom `3` sim, tarball Ruffle `0.8.0`, `player.html`, `drive.py` thuần Python stdlib, `oracle-tasks.json` và `RESTORE.md` vào `scratch/w1/bag/` (`44 MB`). | w1-pipeline | bagit |

@callout id=w1-gotchas level=note title="Giải mã 5 chi tiết kỹ thuật dễ gây hiểu nhầm trong báo cáo W1"
| **1. Vì sao gate ra ảnh trống còn W1 chạy đủ?** Gate dùng cờ `--virtual-time-budget` làm đồng hồ ảo nhảy nhanh trước khi Ruffle vẽ xong. Khi W1 đổi sang chạy thời gian thực `20 s`, toàn bộ trục và slider hiện đầy đủ. |
| **2. `Avm1::pop: Stack underflow` và `Unknown device font`:** Cả `20` sim AS2 đều sinh `562–589` cảnh báo stack nhưng không chặn chức năng. Riêng thay thế font hệ thống làm chữ màn luật chơi của `estimation` bị cắt nhẹ (lỗi thẩm mỹ). |
| **3. Ẩn modal SwiftShader & nuốt click đầu:** Do chạy phần mềm GPU giả lập, Ruffle bật popup cảnh báo hardware acceleration nên `harness-player.html` ẩn nó bằng CSS trong Shadow DOM và gửi click mồi để lấy focus. |
| **4. Metric `Residue = A + B = 6 + 0`:** `A = 6` là số sim không có HTML5 (`8` nếu tính `2` partial); `B = 0` là số sim hỏng khi chạy bằng Ruffle. Vì cả `6` sim nhóm A đều chạy tốt trên Ruffle nên phần chức năng bị kẹt bằng `0`. |
| **5. Hai cách đọc Falsifier:** Nếu gộp hai nhánh (`19` có HTML5 + `8` chạy đạt trên Ruffle = `27/27`), falsifier bật (`100%` so với ngưỡng `80%`). Nếu tách từng nhánh thì nhánh HTML5 đạt `70,4%` còn `19` sim kia chưa test sâu chức năng trên Ruffle. |

## Cơ chế an toàn & Những cạm bẫy kỹ thuật rút ra cho Solution {#safety-and-traps}

Thực nghiệm của W1–W4 cho thấy chạy mã cũ trong trình duyệt không chỉ là "đưa file vào Wasm", mà phải xử lý 4 lớp kỹ thuật bên dưới.

@architecture id=sandbox-arch title="Mô hình cô lập M1 (bwrap) và luồng vá lỗi K3a"
| host | Agent trên Host (Claude / agy) | external |
| quar | Thư mục Quarantine (tải file) | backend |
| bwrap | Bubblewrap M1 (--unshare-all) | security |
| wasm | Chromium + Ruffle / php-wasm | frontend |
| host > quar | tải + hash | |
| quar > bwrap | mount rw | security |
| bwrap > wasm | chặn mạng | |

@steps id=safety-steps
| sa1 | Agent trên Host | `agy --sandbox` cho phép tự vượt sandbox và đọc/ghi file ngoài vùng; vì vậy ở M1 agent chạy trên host nhưng bị giám sát qua `exec_monitor.py` và kiểm tra checksum `sha256`. | sandbox-arch | host |
| sa2 | Thư mục Quarantine | Mọi file tải về từ PhET, Zenodo, npm hoặc PyPI phải qua bước tách biệt và kiểm hash. Vi phạm duy nhất ở E4 (`eval()` trong `mirror_pypi.py`) đã bị cấm ở E5. | sandbox-arch | quar |
| sa3 | Bubblewrap M1 | `run-isolated.sh` tạo network namespace riêng chỉ có `127.0.0.1`, xóa biến môi trường, gắn `/usr` `/etc` chỉ đọc và biến `/home`, `/tmp`, `/run` thành `tmpfs` rỗng. | sandbox-arch | bwrap |
| sa4 | Chromium + Runtime Wasm | Chạy `--no-sandbox` bên trong `bwrap` vì sandbox của Chromium không lồng được; `bwrap` trở thành ranh giới an ninh duy nhất bảo vệ máy chủ. | sandbox-arch | wasm |

@facts id=technical-lessons
| Lỗi `mysql2sqlite` (E5) | Trả `rc=0` nhưng âm thầm bỏ cả `4` VIEW MySQL (`/*!50001 ... */`); bắt buộc phải đối chiếu DDL và tạo lại bằng tay. |
| Treo vĩnh viễn ở `php-wasm` (E5) | Lệnh shell (`git describe`, `popen`, `proc_open`) làm treo request không báo lỗi; giải pháp là quét tĩnh mã nguồn hoặc gắn `setSpawnHandler`. |
| Mất tính năng Python 2 (E4/E5) | Pyodide chỉ hỗ trợ Python `3.14.2`, nên các tính năng phụ của Synergy (`MEME`, `upload`, `export` qua Python `2.7`) phải ghi nhận `lost`. |
| Lỗi tài liệu E2 (`W4`) | `RESTORE.md` thiếu liệt kê `bwrap`/`tar`/`diff`, thiếu check `tagmanifest`, giải nén vào `/tmp` host, hướng dẫn GUI trong sandbox headless, và dùng chung cookie profile. |

## Chốt 5 việc bạn cần quyết định (D1–D5) {#decision-actions}

- [ ] **D1:** Chọn phương án **K3a (Synergy) + gói tự phục hồi BagIt kiểu E2** làm MVP, hay chọn K1 rút gọn, hoặc dừng.
- [ ] **D2:** Quyết định giữ nguyên DB `227,3 MB` (`1,72 GB` RSS Chrome) hay cắt một **tập con dữ liệu** (subset) có ghi rõ trên Thẻ độ trung thực.
- [ ] **D3:** Phê duyệt phép thử bên ngoài (như gửi email hỏi tác giả Synergy ở V3 để xác nhận dùng làm demo và hỏi nhu cầu thực).
- [ ] **D4:** Nếu vẫn giữ bất kỳ phần nào của K1, liên hệ PhET làm rõ mâu thuẫn giữa `CC BY 3.0 US` và `CC BY-NC 4.0 + GPL 2.0`.
- [ ] **D5:** Tự kiểm tra `git status` và commit kết quả đợt run `2026-11-26-technical-validation` trước khi sang bước lập trình MVP.
