# W1: E1 (kiểm kê K1 + residue Ruffle) và E2 (đóng gói)

Run `2026-11-26-technical-validation`, worker W1, ngày 2026-11-26, khoảng 04:59Z–05:49Z (~50 phút).
Nhãn dùng trong báo cáo: **ĐÃ XÁC MINH / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ**. Số liệu đo trỏ tới tệp chứa nó, đường dẫn tính từ `w1/`.

## 1. Kết quả chính

| Chỉ số | Giá trị | Nhãn | Bằng chứng |
|---|---|---|---|
| N_flash (Flash sim trong metadata của PhET) | **27** (26 project; 20 AS2, 7 AS3) | ĐÃ XÁC MINH | `evidence/flash-list.txt`, `evidence/swfinfo.json` |
| Có kế nhiệm HTML5 cùng tên | 19 | ĐÃ XÁC MINH (theo metadata) | `results.csv` cột `html5_successor` |
| Kế nhiệm một phần | 2 (equation-grapher → graphing-quadratics; mass-spring-lab → masses-and-springs) | SUY LUẬN | `tools/successors.json` |
| Không có kế nhiệm | 6 (estimation, lunar-lander, normal-modes, radiating-charge, resonance, stern-gerlach) | ĐÃ XÁC MINH (không có trong metadata HTML5) | `results.csv` |
| **Residue A**: không có kế nhiệm, PhET không phục vụ | **6** (8 nếu tính cả 2 sim partial) | ĐÃ XÁC MINH / SUY LUẬN cho partial | `results.csv` |
| **Residue B**: fail ≥ 1 nhiệm vụ cốt lõi trong Ruffle | **0 / 8** sim đã kiểm | ĐÃ XÁC MINH (trên mẫu 8) | `evidence/func/`, §4 |
| Triage: load OK / render khác nền sau ≥ 15 s thời gian thực | 27/27 và 27/27 | ĐÃ XÁC MINH | `evidence/triage.json`, `evidence/triage-t20/` |
| Request ra ngoài host | 0 | ĐÃ XÁC MINH (CDP Network; sandbox không có mạng) | `evidence/triage.json` |
| **Falsifier** | **true** (27/27 = 100% theo cách đọc hợp; xem §5) | ĐÃ XÁC MINH cho số đếm; cách đọc là SUY LUẬN | §5 |
| Bag E2 | `scratch/w1/bag/` gồm 3 sim; W1 tự chạy thử, 9/9 nhiệm vụ đạt | ĐÃ XÁC MINH (tự kiểm, không độc lập) | §6 |

## 2. Step 0: kiểm kê

- **Nguồn:** `https://phet.colorado.edu/services/metadata/1.3/simulations?format=json&type={flash|java|html}&locale=en`, truy cập 2026-11-26. Metadata trả về các trường `legacyType`, `isCheerpj` và `runUrl`.
- **Flash:** 27 sim. Với mỗi sim, `results.csv` ghi URL SWF, URL wrapper `<sim>_en.html` và URL ảnh chụp gốc `<sim>-600.png`. 81/81 lần tải trả về HTTP 200 (`evidence/fetch.log`), checksum ở `evidence/SHA256SUMS-swf`. **ĐÃ XÁC MINH.**
- **PhET có còn chạy được bản Flash không:** không wrapper nào nhắc tới Ruffle (0/27) và không sim Flash nào có `isCheerpj` (0/27). **ĐÃ XÁC MINH.** Do đó trình duyệt hiện đại không chạy được bản Flash do PhET phục vụ, vì Flash Player đã EOL. **SUY LUẬN.** Tôi không mở trang sim của PhET để xem họ hiển thị gì. **CHƯA RÕ.**
- **Có HTML5 kế nhiệm:** "yes" nghĩa là metadata HTML5 có sim cùng tên. 19 sim thuộc nhóm này: arithmetic, blackbody-spectrum, calculus-grapher, charges-and-fields, collision-lab, curve-fitting, buoyancy, density, faradays-law, friction, geometric-optics, my-solar-system, ohms-law, pendulum-lab, plinko-probability, projectile-motion, resistance-in-a-wire, vector-addition, wave-on-a-string. Trùng tên chưa chắc là tương đương chức năng; tôi không so nội dung. **SUY LUẬN.**
- **Sim đã bị gỡ khỏi danh sách:** `build-an-atom.swf` và `balancing-chemical-equations.swf` trả về 404. Quần thể ở đây là "Flash còn được PhET liệt kê", không phải mọi sim Flash PhET từng có. **ĐÃ XÁC MINH** cho 2 URL này; số sim Flash đã bị gỡ là **CHƯA RÕ**.
- **Java (chỉ kiểm kê, không chạy):** 100 sim. 56 có `isCheerpj`, 47 có HTML5 cùng tên, 6 không có cả hai (`evidence/java-inventory.csv`). **ĐÃ XÁC MINH** theo metadata.
- **Xung đột giấy phép:** metadata ghi `licenseUrls` = CC BY-NC 4.0 + GPL 2.0 cho **cả 27** sim Flash (`results.csv` cột `license_urls`). Điều này mâu thuẫn với claim B-C47 (b-review dòng 50), vốn nói `*.swf` theo CC BY 3.0 US. **ĐÃ XÁC MINH** rằng metadata ghi như vậy; nguồn nào có hiệu lực là **CHƯA RÕ**. Coordinator cần xử lý, vì điều này ảnh hưởng tới việc phân phối lại bag.

## 3. Step 1: triage tự động (27/27 sim)

**Cách làm.** Ruffle 0.8.0 (`allowNetworking:"none"`, `openUrlMode:"deny"`) chạy trong Chromium 158 headless (SwiftShader), bên trong `run-isolated.sh`. FlashVars lấy từ wrapper. Driver CDP viết bằng `WebSocket` có sẵn của Node 26, không dùng gói npm. Mỗi sim chạy 20 s thời gian thực, chụp màn hình mỗi giây. Mã harness ở `evidence/harness-*`.

**Câu hỏi của Coordinator về Equation Grapher:**
- Ảnh gate chỉ có nền + logo vì gate dùng `--virtual-time-budget`. Đây là **artefact thời gian ảo**, không phải residue. **ĐÃ XÁC MINH:** cùng SWF, cùng Ruffle, chạy thời gian thực thì render đủ trục, slider và hộp thoại (`evidence/gate-virtual-time.png` so với `evidence/pilot-realtime-t20.png`).
- Cảnh báo `Avm1::pop: Stack underflow` là thật nhưng không chặn render: 568 lần trong pilot. Mọi sim AS2 đều có khoảng 562–589 cảnh báo này. Sim AS3 không có. **ĐÃ XÁC MINH.** Tôi không thấy hệ quả nào lên các nhiệm vụ đã kiểm. Nguyên nhân là **CHƯA RÕ**.
- Ảnh gốc của PhET có nút "About...". Nút này chỉ xuất hiện sau khi bấm "Agree and Continue", nên đây không phải thiếu sót. **ĐÃ XÁC MINH** (`evidence/func/equation-grapher-EG1-after.png`).

**Số đo** (từng sim trong `results.csv`; dữ liệu thô ở `evidence/triage.json`), tất cả **ĐÃ XÁC MINH**:
- Load OK 27/27. `swfVersion` do Ruffle báo khớp header: 8 cho AS2, 9 cho AS3.
- Console error 0. JS exception 0. Request ra ngoài 0.
- Render: phần pixel khác màu nền SWF lúc 15 s là 0,235–0,81 cho các sim AS2.
  - Ngưỡng tôi đặt cho "khác nền" là > 0,03; khung chỉ có nền + logo chiếm < 1%.
  - Với 4 sim AS3, phép đo pixel không có ý nghĩa vì màu nền trong tag SWF khác nền hiển thị (giá trị 0,9997–1,0). Tôi xác nhận bằng mắt trên `evidence/triage-t20/`.
- Thời điểm có khung khác nền đầu tiên (độ phân giải 1 s): trung vị 4 s, từ 2 s đến 7 s. Thời gian `load()` resolve: trung vị 2,2 s (1,2–3,6 s). Tổng dung lượng SWF 9,35 MB (214 KB–937 KB).
- WARN của Ruffle:
  - AS2: trung vị 582 cảnh báo mỗi sim. Phần lớn là `Stack underflow`, còn lại là `Unknown device font` và stub `System.security.allowDomain()`.
  - AS3: trung vị 12, gồm 3–8 stub khác nhau mỗi sim, ví dụ `Dictionary` với weak keys, `Capabilities.hasAccessibility/isDebugger`, `TextField.mouseWheelEnabled`, `BitmapData.generateFilterRect`, `NativeMenuItem`.
  - `Unknown device font` xuất hiện ở 27/27 sim.
- Mọi sim đều mở hộp thoại "Software Agreement" của PhET khi khởi động, kể cả AS3, trừ resonance. **ĐÃ XÁC MINH.**

**Lưu ý môi trường.** Với SwiftShader, Ruffle hiện modal "hardware acceleration disabled" sau click đầu tiên. Harness ẩn modal này bằng CSS trong shadow DOM (deviation; SWF không bị đụng tới). Ngoài ra Ruffle nuốt click đầu tiên để lấy focus. **ĐÃ XÁC MINH** (`scratch/w1/work/out-dbg/`).

## 4. Step 2: kiểm chức năng (8 sim × 3 nhiệm vụ)

- **Đăng ký trước:** `tasks-preregistered.md`, ghi trước lần chạy đo `out-func` (05:32:59Z). Trước đó có 2 lần chạy thăm dò, chỉ setup, không đo nhiệm vụ (`out-explore`, `out-explore2`), để biết UI sau khi đóng hộp thoại.
- **Chọn mẫu:** triage không tách được sim tốt và xấu (27/27 đạt), nên tôi chọn toàn bộ 8 sim có kế nhiệm "no" hoặc "partial". Đây là nhóm quyết định residue, gồm 5 AS2 và 3 AS3.

| Sim | AS | Kế nhiệm | Nhiệm vụ đạt | Ghi chú | Phút curator (ước tính phân bổ) |
|---|---|---|---|---|---|
| equation-grapher | 2 | partial | 3/3 | slider a/c đổi đường cong; checkbox a·x² vẽ thêm đường cong | 2,5 |
| estimation | 2 | no | 3/3 | ES2/ES3 cần chạy lại với toạ độ đã sửa (harness); chữ trong màn luật chơi bị cắt (fidelity) | 7 |
| lunar-lander | 2 | no | 3/3 | phím ArrowUp → thrust 11250; Vectors; Reset | 2,5 |
| mass-spring-lab | 2 | partial | 3/3 | treo khối 250 g; Moon; Stopwatch | 2,5 |
| normal-modes | 3 | no | 3/3 | NM3 chạy lại với toạ độ đã sửa (harness) | 3,5 |
| radiating-charge | 3 | no | 3/3 | kink đường sức; sóng bức xạ sinusoidal; RC3 chạy lại (harness) | 3,5 |
| resonance | 3 | no | 3/3 | 6 resonator; amplitude 1,71; Ruler | 2,5 |
| stern-gerlach | 2 | no | 3/3 | Fire → bộ đếm = 1; AutoFire → tổng 6; hiện nam châm thứ 2 | 2,5 |

- **Tổng:** 24/24 nhiệm vụ đạt ở lần cuối, 8/8 sim đạt hết. Bằng chứng là các cặp ảnh trước/sau ở `evidence/func/<sim>-<task>-{before,after}.png`. **ĐÃ XÁC MINH**, do tôi đánh giá bằng mắt theo tiêu chí đăng ký trước.
- **Chạy lại vì lỗi harness:**
  - Lần chạy đầu có 4/24 nhiệm vụ `harness-fail`: ES2, ES3, NM3 và RC3. Layout SWF đổi sau nhiệm vụ trước đó nên toạ độ sai. Trong cả 4 trường hợp, click không trúng control trên ảnh, nên tôi không quy lỗi cho Ruffle.
  - Tôi chạy lại theo Deviation 1–3, ghi ngày trong `tasks-preregistered.md`, giữ nguyên tiêu chí pass. Estimation cần 3 lần chạy thêm: một lần vì click focus của setup nằm trên nút "Train" ẩn, nên hành vi không ổn định.
  - Điểm yếu cần nói thẳng: các lần chạy lại mang rủi ro "thử đến khi đạt". Bù lại, mọi nguyên nhân đều nhìn thấy được trên ảnh: control nằm ở chỗ khác toạ độ đã click.
- **Phút curator:** khoảng 26,5 phút cho 8 sim, tức 2,5–7 phút mỗi sim. Con số này là **ước tính phân bổ** từ dấu thời gian của chính agent, tính cả thiết kế toạ độ, chạy và review ảnh. Nó **không** phải thời gian của người. Người thật có thể lâu hơn. **SUY LUẬN.**
- **Residue fidelity** (không tính là fail nhiệm vụ):
  - Ruffle thay font hệ thống ở cả 27 sim (cảnh báo `Unknown device font`). **ĐÃ XÁC MINH.**
  - Màn "Game Rules" của estimation bị cắt chữ ("ratio of volues…", "factor of 2.0 for 3D…" bị che). Rất có thể do thay font. **SUY LUẬN** (`evidence/func/estimation-ES3-after.png`).
  - Tôi không so có hệ thống 27 ảnh render với ảnh gốc của PhET trong `evidence/phet-ref/`. **CHƯA RÕ.**

## 5. Metric và falsifier

- **Residue = A + B = 6 + 0 = 6** sim (8 nếu tính 2 sim partial vào A).
  - A là các sim không có kế nhiệm và PhET không phục vụ.
  - B là các sim fail nhiệm vụ cốt lõi trong Ruffle: 0, trên 8 sim đã kiểm.
  - Cả 6 sim của A đều chạy đạt 3/3 nhiệm vụ trong Ruffle 0.8.0 có sẵn, không cần thêm lớp nào khác. **ĐÃ XÁC MINH** trên 3 nhiệm vụ nông mỗi sim.
- **Falsifier** (đăng ký trước, không đổi): "≥ 80% sim Flash đã được PhET phục vụ **hoặc** đạt mọi nhiệm vụ cốt lõi trong Ruffle".
  - **Cách đọc theo từng sim (hợp hai nhánh):** 19 sim được phục vụ + 8 sim không được phục vụ nhưng đạt hết = **27/27 = 100% ⇒ `falsifier_triggered: true`**. N_flash = 27 ≥ 20, nên quy tắc small-N không áp dụng và được phép nêu tỷ lệ.
  - **Cách đọc từng nhánh riêng:** nhánh "được phục vụ" là 19/27 = 70,4% (21/27 = 77,8% nếu tính partial), dưới 80%. Nhánh "Ruffle đạt hết" là 8/8 sim đã kiểm, nhưng 19 sim còn lại chỉ qua triage (load + render) và chưa kiểm chức năng, nên không nêu được tỷ lệ trên 27. Theo cách đọc này, kết quả là **CHƯA RÕ**, nghiêng về triggered.
  - Tôi ghi `true` theo cách đọc hợp, vì đó là nghĩa tự nhiên của câu falsifier. Coordinator quyết định cách đọc.
- **Giới hạn:** 3 nhiệm vụ mỗi sim là kiểm tra nông. Chúng không phủ hết teacher guide và không kiểm độ đúng vật lý của mô phỏng. Một sim có thể đạt nhiệm vụ mà vẫn sai ở chi tiết. **GIẢ THUYẾT**, chưa đo.

## 6. E2: bag khôi phục

- **Đường dẫn:** `scratch/w1/bag/` (BagIt 1.0). Gồm `bagit.txt`, `bag-info.txt` (Payload-Oxum 44008404.52), `manifest-sha256.txt`, `tagmanifest-sha256.txt` và `data/`.
- **3 sim:** equation-grapher (AS2, partial), stern-gerlach (AS2, no), resonance (AS3, no). Cả ba đều đạt 3/3 ở Step 2.
- **`data/` chứa:**
  - SWF gốc, wrapper gốc và `flashvars.txt` của từng sim.
  - `ruffle/ruffle-rs-ruffle-0.8.0.tgz` (sha256 33e3…7363) và bản giải nén `ruffle/package/`; `diff -r` với tarball cho kết quả giống hệt.
  - Harness: `harness/player.html`; `harness/drive.py` (client CDP thuần stdlib Python, tự viết WebSocket, không cần Node); `harness/run.sh`.
  - `oracle-tasks.md` và `oracle-tasks.json`; ảnh tham chiếu trong `reference/` (gồm ảnh gốc của PhET); `RESTORE.md`; `NOTICE.md` (credits và giấy phép theo metadata).
- **Kiểm tra:**
  - `sha256sum -c` cho 55/55 OK.
  - Grep không thấy tham chiếu nào tới run này hay tới `/home`, `scratch`, `kiroween`.
  - Bag không chứa report, log hay inventory.
  - Tôi tự chạy thử bản sao payload (trước khi thêm các tệp `.md`/`reference`) trong `run-isolated.sh`, không có mạng: 9/9 nhiệm vụ cho kết quả như kỳ vọng (`scratch/w1/drytest/out/`). **ĐÃ XÁC MINH.**
  - Lần chạy thử này **không** phải phép thử khôi phục độc lập. Phép thử đó thuộc về agent khác.
- **Rủi ro cho người khôi phục:**
  - Toạ độ trong `oracle-tasks.json` phụ thuộc kích thước stage và cách Ruffle scale. Harness đặt viewport đúng bằng stage, nên chỉ đúng khi dùng harness đi kèm.
  - Stern-gerlach có yếu tố ngẫu nhiên (spin). Tiêu chí pass đã tính đến điều này.
  - Bag giả định có `run-isolated.sh` với Chromium bên trong. Không có wrapper thì người khôi phục phải tự cô lập.
  - **SUY LUẬN.**

## 7. Sai lệch, lỗi, an toàn

- Sai lệch so với kế hoạch được liệt kê trong `summary.json` → `deviations_from_plan`. Các điểm chính: ẩn modal của Ruffle; click focus; chạy lại 4 nhiệm vụ vì harness; mẫu không phân tầng theo triage.
- An toàn:
  - Mọi lần chạy SWF/Ruffle đều đi qua `run-isolated.sh`. Kiểm tra mạng bên trong sandbox luôn trả `Network is unreachable` (`scratch/w1/work/out-*/`).
  - Chỉ tải từ `phet.colorado.edu`, mỗi giây tối đa 1 request.
  - Không cài gì. Phân tích file PNG và SWF chạy trên host bằng `python3 -I` và chỉ parse dữ liệu, không thực thi.
  - Nội dung tải về không chứa chỉ dẫn nào nhắm vào agent.
- Coordinator chặn một lệnh gộp có `rm -rf` và đường dẫn `../`. Tôi đã tách thành các lệnh đơn và không xoá gì thêm. Trước đó có 2 lệnh `rm -rf` trên thư mục trong `scratch/w1` (`drytest`, `bag`) chạy lúc các thư mục này chưa tồn tại hoặc chỉ chứa dữ liệu W1 vừa tạo.

## 8. Còn mở

- Phép thử khôi phục độc lập của E2 do agent khác thực hiện.
- Xung đột giấy phép của sim Flash: metadata ghi BY-NC 4.0, còn B-C47 ghi BY 3.0.
- So fidelity có hệ thống với ảnh gốc của PhET.
- Kiểm chức năng sâu hơn: đầy đủ teacher guide và độ đúng vật lý.
- 19 sim có kế nhiệm HTML5 chưa được kiểm chức năng.
