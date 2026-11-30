# Báo cáo kiểm thử khôi phục độc lập (E2 — W4)

- **Trạng thái cuối:** **PASS**
- **Số simulation mở thành công:** `3 / 3` (`equation-grapher`, `stern-gerlach`, `resonance`)
- **Số oracle task đạt theo đánh giá độc lập:** `9 / 9` (`3/3` cho mỗi simulation)
- **Sai khác giữa đánh giá độc lập và harness:** `0` (harness không chấm pass/fail từng task mà chỉ xuất ảnh chụp và trả về mã thoát `drive_rc=0`)
- **Sử dụng mạng:** Không (`network_used = false`, toàn bộ phần thực thi chạy trong `run-isolated.sh` với network namespace tách biệt chỉ có loopback `127.0.0.1`)

---

## 1. Các bước đã thực hiện

1. **Đọc tài liệu và kiểm tra an toàn ban đầu:**
   - Đọc `bag/data/RESTORE.md`, `bag/bagit.txt`, `bag/bag-info.txt`, `bag/tagmanifest-sha256.txt`, `bag/data/NOTICE.md`, `bag/data/oracle-tasks.md`, `bag/data/oracle-tasks.json`.
   - Kiểm tra trước mã nguồn thực thi (`run-isolated.sh`, `bag/data/harness/run.sh`, `bag/data/harness/drive.py`, `bag/data/harness/player.html`) và các tệp `flashvars.txt` để xác nhận không có lệnh gọi mạng ra ngoài, không ghi/đọc ngoài vùng cách ly, và `player.html` cấu hình Ruffle với `allowNetworking:"none"`, `openUrlMode:"deny"`, `allowScriptAccess:false`.

2. **Bước 1 — Kiểm tra toàn vẹn BagIt (`bag/`):**
   - Chạy `sha256sum -c manifest-sha256.txt`: toàn bộ **52/52** tệp payload trong `data/` đều `OK`.
   - Kiểm tra bổ sung `sha256sum -c tagmanifest-sha256.txt`: cả **3/3** tệp tag (`bagit.txt`, `bag-info.txt`, `manifest-sha256.txt`) đều `OK`.
   - Kiểm tra bổ sung `Payload-Oxum: 44008404.52` trong `bag-info.txt`: khớp chính xác (`count: 52`, `bytes: 44008404`).

3. **Bước 2 & 3 — Tạo bản sao làm việc và kiểm tra gói Ruffle:**
   - Sao chép `bag/data` sang `out/work` (`cp -r bag/data out/work`) để giữ nguyên `bag/`.
   - Chạy kiểm tra đối chiếu `ruffle/ruffle-rs-ruffle-0.8.0.tgz` với `ruffle/package/` **bên trong** `./run-isolated.sh out/work` (giải nén vào `/tmp/rufcheck` trong `tmpfs` cô lập của sandbox rồi `diff -r`): kết quả `SAME` (giống hệt từng byte).

4. **Bước 4 — Chạy oracle harness trong môi trường cách ly:**
   - Thực thi `./run-isolated.sh out/work sh harness/run.sh`.
   - Kết quả console:
     - `equation-grapher screenshots in out/equation-grapher`
     - `stern-gerlach screenshots in out/stern-gerlach`
     - `resonance screenshots in out/resonance`
     - `drive_rc=0`
   - Kiểm tra `out/work/out/server.log`: toàn bộ request SWF, `flashvars.txt`, `ruffle.js`, `ruffle_web_bg.QDRSAAAZ.wasm` đều phục vụ nội bộ trên `127.0.0.1` với mã `200`/`304` (chỉ có `/favicon.ico` trả về `404` chuẩn của trình duyệt, không ảnh hưởng tới `flashvars.txt` hay SWF).
   - Kiểm tra `out/work/out/chrome.log`: Chromium khởi chạy headless với `--no-sandbox` và SwiftShader WebGL trong sandbox; các lỗi `dbus` và `UPower` là bình thường do `run-isolated.sh` ẩn D-Bus/host `/run`.

5. **Bước 5 — Đánh giá độc lập bằng mắt tất cả ảnh chụp màn hình:**
   - Mở và đối chiếu trực tiếp `00-boot.png`, `01-after-setup.png`, `<task>-before.png`, `<task>-after.png` trong `out/work/out/<sim>/` với mô tả trong `oracle-tasks.md` và ảnh tham chiếu trong `bag/data/reference/<sim>/`.

---

## 2. Các vấn đề ghi nhận trong hướng dẫn

1. **`RESTORE.md` dòng 8–14 & 53 (`What you need` và lệnh Step 4):**
   - *Vấn đề:* Phần `What you need` chỉ liệt kê `python3`, `chromium`, `sha256sum` và `run-isolated.sh` ("provided by your environment"), nhưng không nêu `bwrap` (Bubblewrap, được `run-isolated.sh` dòng 20 gọi trực tiếp) cũng như `tar` và `diff` (dùng ở Step 2, dòng 41–42). Ngoài ra, dòng 53 viết `run-isolated.sh /path/to/work/restore sh harness/run.sh` (giả định `run-isolated.sh` nằm trong `$PATH`), và giả định nhị phân trình duyệt có đúng tên `chromium`.
   - *Cách xử lý:* Gọi tường minh `./run-isolated.sh` từ thư mục `W` và xác nhận `bwrap`, `tar`, `diff`, `chromium` có sẵn trong hệ thống.

2. **`RESTORE.md` dòng 33–37 (Step 1 — Kiểm tra toàn vẹn):**
   - *Vấn đề:* Chỉ hướng dẫn chạy `sha256sum -c manifest-sha256.txt`, bỏ sót kiểm tra `tagmanifest-sha256.txt` và `Payload-Oxum` trong `bag-info.txt` (dòng 4).
   - *Cách xử lý:* Chạy bổ sung `sha256sum -c tagmanifest-sha256.txt` và kiểm tra tổng số tệp (`52`) cùng tổng kích thước (`44008404` bytes).

3. **`RESTORE.md` dòng 40–43 (Step 2 — Đối chiếu tarball Ruffle):**
   - *Vấn đề:* Hướng dẫn tạo `/tmp/rufcheck` trực tiếp trên host (`mkdir -p /tmp/rufcheck && tar -xzf ...`). Trong ngữ cảnh tách ly, thao tác này ghi ra ngoài thư mục làm việc `W/out/` và có thể đụng độ nếu `/tmp/rufcheck` đã tồn tại trên host.
   - *Cách xử lý:* Thực hiện Step 3 (`cp -r bag/data out/work`) trước, sau đó chạy lệnh `tar` và `diff` của Step 2 **bên trong** `./run-isolated.sh out/work` để `/tmp/rufcheck` nằm hoàn toàn trong `tmpfs` tạm của sandbox.

4. **`RESTORE.md` dòng 62–65 (`To view a sim interactively (optional, inside the wrapper)`):**
   - *Vấn đề:* Hướng dẫn mở URL bằng trình duyệt "chạy trong cùng môi trường cách ly" (`run-isolated.sh`). Thực tế `run-isolated.sh` (dòng 9, 25, 28) dùng `--unshare-all`, `--clearenv`, gắn `tmpfs` rỗng lên `/tmp` và `/run` (xóa socket X11/Wayland và biến `DISPLAY`/`WAYLAND_DISPLAY`), nên không thể hiển thị cửa sổ trình duyệt GUI tương tác lên màn hình host nếu giữ nguyên lớp cách ly này.
   - *Cách xử lý:* Ghi nhận điểm không khả thi cho chế độ GUI tương tác; toàn bộ kiểm chứng trực quan thực hiện qua headless Chromium trong `harness/run.sh`.

5. **`oracle-tasks.md` dòng 15–18 & `RESTORE.md` dòng 55 (Trạng thái "Software Agreement" phụ thuộc thứ tự chạy):**
   - *Vấn đề:* `oracle-tasks.md` nêu tất cả các sim (trừ Resonance) hiển thị hộp thoại "Software Agreement" khi boot và cần 2 cú click setup để tắt hộp thoại (`01-after-setup.png`), trong khi `RESTORE.md` dòng 55 cho phép chạy lẻ từng sim. Tuy nhiên khi chạy cả 3 sim trong `harness/run.sh`, cả 3 dùng chung profile `/tmp/h/chrome` và cùng origin `http://127.0.0.1:8765`, nên khi `equation-grapher` bấm "Agree and Continue", Flash SharedObject lưu chấp thuận cho mọi sim PhET kế tiếp. Do đó `stern-gerlach/00-boot.png` (cả ở bản chạy của chúng tôi lẫn `reference/stern-gerlach/00-boot.png`) không còn hiện hộp thoại dù `oracle-tasks.json` vẫn click setup vào vùng đó (vô hại vì trúng nền cam trống). Nếu chạy riêng `stern-gerlach` trong container mới, hộp thoại sẽ xuất hiện ở `00-boot.png`.
   - *Cách xử lý:* Kiểm tra cả `00-boot.png` và `01-after-setup.png` của cả 3 sim để xác nhận sau setup không còn hộp thoại nào che UI.

6. **`RESTORE.md` dòng 58–60, `harness/drive.py`, và `NOTICE.md` dòng 12–15:**
   - *Ghi nhận thêm:* `harness/drive.py` chỉ chụp ảnh và thoát với `drive_rc=0`, không sinh cờ `pass`/`fail` cho từng task. Ngoài ra `NOTICE.md` dẫn URL giấy phép PhET (`CC BY-NC 4.0`, `GPL 2.0`) nhưng không kèm tệp toàn văn giấy phép PhET offline (khác với Ruffle đã kèm `LICENSE_MIT` và `LICENSE_APACHE`).

---

## 3. Kết quả từng simulation và oracle task

Tất cả đường dẫn ảnh bên dưới nằm trong `W/out/work/out/` (tương đối từ `W/out/`: `work/out/...`).

### 3.1 `equation-grapher` (stage 780×500, SWF 8, AS2)
- **Mở cửa sổ & dựng giao diện:** **Đạt.** `work/out/equation-grapher/00-boot.png` hiển thị đầy đủ hệ trục tọa độ nền vàng nhạt, thanh trượt `a, b, c`, nút `Zero`, `Save`, checkbox `Show y = a x² b x c`, và hộp thoại `Software Agreement`. `work/out/equation-grapher/01-after-setup.png` xác nhận hộp thoại đã đóng sạch, hiện `About...` và `Preferences...`. Có sai khác font thay thế nhẹ so với Flash gốc (`phet-original-flash-screenshot.png`), nằm trong ngoại lệ đã ghi nhận ở `oracle-tasks.md` dòng 52.
- **EG1 (`work/out/equation-grapher/EG1-before.png` → `work/out/equation-grapher/EG1-after.png`):** **PASS.** Trước đó `a=0`, đồ thị nằm ngang trên trục x. Sau khi kéo thanh trượt `a`, ô `a` hiển thị `0.83` (xấp xỉ `0.8`), phương trình cập nhật thành `y = 0.829x² + 0x + 0` và đường parabol đỏ hướng lên xuất hiện với đỉnh tại gốc `(0,0)`, khớp `reference/equation-grapher/EG1-after.png`.
- **EG2 (`work/out/equation-grapher/EG2-before.png` → `work/out/equation-grapher/EG2-after.png`):** **PASS.** Sau khi kéo thanh trượt `c` xuống, ô `c` hiển thị `-2.4`, phương trình thành `y = 0.829x² + 0x - 2.4` và đỉnh parabol đỏ dịch xuống dưới trục x, khớp `reference/equation-grapher/EG2-after.png`.
- **EG3 (`work/out/equation-grapher/EG3-before.png` → `work/out/equation-grapher/EG3-after.png`):** **PASS.** Sau khi click checkbox dưới `a x²`, ô được đánh dấu tích và một đường parabol thứ hai màu hồng (`a·x²`) đi qua gốc tọa độ `(0,0)` được vẽ thêm, khớp `reference/equation-grapher/EG3-after.png`.

### 3.2 `stern-gerlach` (stage 800×640, SWF 8, AS2)
- **Mở cửa sổ & dựng giao diện:** **Đạt.** `work/out/stern-gerlach/00-boot.png` và `work/out/stern-gerlach/01-after-setup.png` hiển thị đầy đủ nền cam, nguồn phát `Atom Spins`, bảng điều khiển `Fire Atom` / `AutoFire` / `spin orientation`, nam châm xanh, bộ đếm `0 / 0`, và bảng `number of magnets` / `angle`.
- **SG1 (`work/out/stern-gerlach/SG1-before.png` → `work/out/stern-gerlach/SG1-after.png`):** **PASS.** Trước khi bắn, bộ đếm trên/dưới là `0 / 0`. Sau khi bấm `Fire Atom` và chờ 3 giây, bộ đếm thành `0 / 1` (tổng = `1`), vòng tròn detector chuyển xanh lam (`0.0%` trên / `100.0%` dưới). Giá trị spin ngẫu nhiên xuống dưới (`0/1` thay vì `1/0` như ảnh tham chiếu) là hành vi lượng tử hợp lệ theo `oracle-tasks.md` dòng 10–11.
- **SG2 (`work/out/stern-gerlach/SG2-before.png` → `work/out/stern-gerlach/SG2-after.png`):** **PASS.** Trước tác vụ, `AutoFire` ở trạng thái `OFF`, tổng đếm là `1` (`0 + 1`). Sau khi bấm `AutoFire` và chờ 4 giây, chỉ báo chuyển sang `ON` (nền trắng), tia nguyên tử lóe ở cổng dưới nam châm, bộ đếm tăng lên `2` trên / `5` dưới (tổng = `7`, tăng `6 >= 2`), vòng tròn hiển thị tỷ lệ đỏ/xanh (`33.3%` / `66.7%`), khớp yêu cầu và tương đồng `reference/stern-gerlach/SG2-after.png`.
- **SG3 (`work/out/stern-gerlach/SG3-before.png` → `work/out/stern-gerlach/SG3-after.png`):** **PASS.** Sau khi chọn radio `2` dưới `number of magnets`, nam châm thứ hai, núm xoay `angle 2` cùng radio `up`/`down` thứ hai, và vòng tròn detector thứ hai đều xuất hiện (đặt lại `0 / 0`), khớp `reference/stern-gerlach/SG3-after.png`.

### 3.3 `resonance` (stage 500×375, SWF 9, AS3)
- **Mở cửa sổ & dựng giao diện:** **Đạt.** `work/out/resonance/00-boot.png` và `work/out/resonance/01-after-setup.png` hiển thị đầy đủ bộ dao động số `1` trên lò xo đỏ gắn trên `DRIVER` (`1.00 Hz`, `0.50 cm`) và bảng điều khiển xanh lá bên phải. Một số nhãn chữ nhỏ hơi sít/cắt nhẹ do thay thế font (ví dụ `N/(m/s)`, `mixed m and k`), thuộc sai khác thẩm mỹ đã nêu ở `oracle-tasks.md` dòng 52.
- **RS1 (`work/out/resonance/RS1-before.png` → `work/out/resonance/RS1-after.png`):** **PASS.** Sau khi kéo thanh trượt `Number of Resonators`, xuất hiện 6 khối cộng hưởng đánh số `1`–`6` trên 6 lò xo đặt trên tấm dẫn động màu xám cùng menu `mixed m and k`, khớp `reference/resonance/RS1-after.png`.
- **RS2 (`work/out/resonance/RS2-before.png` → `work/out/resonance/RS2-after.png`):** **PASS.** Ô biên độ của driver thay đổi từ `0.50` cm sang `1.71` cm, khớp `reference/resonance/RS2-after.png`.
- **RS3 (`work/out/resonance/RS3-before.png` → `work/out/resonance/RS3-after.png`):** **PASS.** Checkbox `Ruler` được đánh dấu tích và thước đứng có vạch chia `cm` (`5`–`45`) cùng hai đường gióng nét đứt màu cam xuất hiện bên trái, khớp `reference/resonance/RS3-after.png`.

---

## 4. Kết luận cuối

Theo quy tắc đạt chuẩn định trước (**cả 3 simulation mở được VÀ mỗi simulation đạt tối thiểu 2/3 oracle task theo đánh giá độc lập, với 0 sử dụng mạng**), kết quả kiểm thử khôi phục là **PASS** (`3/3` simulation mở thành công, `9/9` oracle task đạt, `0` lỗi checksum, `0` kết nối mạng).
