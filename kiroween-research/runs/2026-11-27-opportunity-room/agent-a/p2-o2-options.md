# O2 "Device afterlife": phạm vi vấn đề, phương án, khả năng demo (Agent A, phase P2)

- Ngày truy cập: 2026-11-27
- Khoảng 30 lượt search/fetch/gh API.
- Nhãn: ĐÃ XÁC MINH / SUY LUẬN / GIẢ THUYẾT / CHƯA RÕ.
- Bị chặn: PIRG (403), Consumer Reports Innovation (403). Số liệu của hai nguồn này lấy qua snippet search.

## 0. Phát hiện làm đổi khung vấn đề (đọc trước)

1. **Wemo đã có GUI cho người không chuyên. Điều này mâu thuẫn với X-15 của Agent C ("không thấy GUI").**
   - **Wemo Ops Center** (qrussell/wemo-ops-center): app desktop có bộ cài cho Windows/macOS/Linux, kèm server/Docker và MCP server. README ghi: "set up, control, automate, and factory reset Wemo plugs and switches without needing the official app or a cloud account". Có 58★, v5.6.0 phát hành 2026-11-23, 20 release, tổng **3.713 lượt tải** asset.
   - **PyWeMoGUI** (ThatStella7922): 27★, có binary cho Windows/macOS, **658 lượt tải**.
   - Cả hai được liệt kê trong wiki pywemo "Tools to Help Automate Setup and Reset" (maintainer thêm ngày 2026-10-03, issue #831).
   - Mức nhãn: ĐÃ XÁC MINH qua GitHub API ngày 2026-11-27.
   - → Phương án "web app hướng dẫn setup lại Wemo" **đã có người làm**. Khoảng trống không nằm ở công cụ.
2. **pywemo có sẵn "Device Status Registry"** (wiki, bắt đầu 11/2025): bảng SKU → class → setup có chạy không → firmware đã biết là chạy. Ví dụ F7C063, F7C030, WSP080, WDS060 đều "Works"; WSP070 và F7C064 còn "N/A". Vẫn có ca lỗi thật: issue #945 (2026-08-23, 14 bình luận) báo F7C030 với firmware cũ thất bại ở cả 6 tổ hợp setup. ĐÃ XÁC MINH.
3. **Mâu thuẫn chính thức:** Belkin ghi "New setup or reconfiguration via the Wemo app or HomeKit will not be possible after this date" và khuyên đem thiết bị đi tái chế (belkin.com/support/wemo). Trong khi đó pywemo/GUI vẫn setup được. Trang Belkin không nhắc tới bất kỳ đường local nào. ĐÃ XÁC MINH. → **Thông tin chính thức hướng người dùng vứt thiết bị đi, trong khi cộng đồng đã có đường cứu.** Đây là khoảng trống thật nhất mà tôi thấy: khoảng trống về *khả năng được biết tới*, không phải về công cụ.
4. **Các "sổ" đã tồn tại** nhưng không trả lời câu "thiết bị của tôi còn cứu được bằng cách nào":
   - PIRG Electronic Waste Graveyard 2026: liệt kê ngày và loại shutdown. Có ghi đường cứu hay không: CHƯA RÕ (trang 403, đây là suy luận từ snippet).
   - OHF Device Database (bản preview từ 2026-07-30, khoảng 2.000 thiết bị): trả lời câu hỏi trước khi mua là thiết bị có cần internet không. **Không** theo dõi EOL hay đường cứu, và trong thread không ai yêu cầu tính năng EOL. ĐÃ XÁC MINH.
   - Home Assistant Alerts: 7 alert (Fitbit legacy API 2026-11-07, devolo, Neato, BMW...), có RSS. Chỉ dành cho người dùng HA. ĐÃ XÁC MINH.
5. **Bằng chứng ở cấp hộ gia đình (khảo sát, không phải lời kể):** Consumer Reports, khảo sát 2.130 người Mỹ vào 12/2024: chỉ **39%** người mất hỗ trợ biết tin từ nhà sản xuất; khoảng 40% chỉ biết khi thiết bị ngừng chạy, 15% biết qua báo chí; 43% không biết lúc mua rằng thiết bị có thể mất hỗ trợ. Nguồn: CR Innovation "Hey Siri, Are You a Zombie?" qua snippet và bản tóm tắt Slashdot 2025-02-07. Số liệu ĐÃ XÁC MINH qua snippet, câu hỏi gốc CHƯA RÕ.

---

## 1. Phạm vi: thiết bị bị vendor tắt cloud/app 2025–2027

| Thiết bị | Ngày | Còn chạy local | Đường hồi sinh mở/local | Số lượng (chỉ khi có nguồn) | Nguồn |
|---|---|---|---|---|---|
| Belkin Wemo (hàng chục model 2015–2023) | 2026-01-31 | Nút vật lý; thiết bị đã gắn HomeKit trước hạn; 4 model Thread không bị ảnh hưởng | pywemo + HA (local push); Wemo Ops Center và PyWeMoGUI để setup lại sau reset; registry SKU | CHƯA RÕ | belkin.com/support/wemo; GitHub (ĐÃ XÁC MINH) |
| Google Nest Learning Thermostat gen 1/2 | 2025-10-25 | Điều chỉnh nhiệt độ bằng tay; mất app, lịch, Home/Away, liên kết Nest Protect | NoLongerEvil: flash qua DFU, thử nghiệm, có cảnh báo rủi ro | CHƯA RÕ | support.google.com/googlenest/answer/16233096; Android Central 2025-11-04 |
| Neato Botvac (Gen3 D3–D7, Gen4 D8–D10) | Tắt đột ngột từ 2025-10-06, **sớm khoảng 3 năm so với lời hứa tới 2028** | Nút start, chỉ dọn toàn nhà | Vacuula (server tự host, Docker/HA app; một số tính năng chưa xong); OpenNeato | "thousands" ký kiến nghị (heise, chưa đọc gốc) | Neato support 2025-10-06; Engadget; GitHub vacuula/fang |
| Bose SoundTouch | Cloud tắt 2026-05-06 (lùi từ 02-18) | App local, nhóm phòng, AirPlay/Spotify Connect, BT/AUX/HDMI | Bose công bố tài liệu Web API (là tài liệu, không phải mã nguồn, theo Hackaday 2026-01-09); gesellix/Bose-SoundTouch giả lập cloud local; Überböse (F-Droid) | CHƯA RÕ | Android Central 2026-01-13; Hackaday 2026-01-09 |
| Sony loa/soundbar/Blu-ray (HT-ST9, SRS-X7, STR-DN860, BDP-S480…) | 2026-11-17/18 | Phát local, chức năng không dùng mạng | Không có: dịch vụ bị cắt phía server bên thứ ba. Chỉ còn cắm thêm thiết bị streaming hoặc BT | CHƯA RÕ | Trang hỗ trợ Sony 00398725/00401117 (snippet) |
| ecobee Switch+ | **2027-03-02** (sắp tới) | Công tắc thường; Smart On/Off/Nightlight nếu cài trước hạn và **mất nếu reset**; Apple Home | Gắn HomeKit trước hạn; HomeKit local qua mDNS là SUY LUẬN của một người dùng; Matter không được nhắc tới | CHƯA RÕ; đền bù 25 USD / 35 CAD, hạn nhận 2027-06-30 | MobileSyrup 2026-11-11; HA community 2026-10-13 |
| Kindle ≤2012 (13 model) | 2026-05-20 | Đọc sách đã tải; nạp USB; **không đăng ký lại được nếu reset** | Firmware khác (kindlemodding.org), KOReader, Calibre | Tới khoảng 2 triệu máy (Which?, cách tính chưa rõ) | TechCrunch 2026-04-08; iFixit 2026-05-18 |
| devolo Home Control | 2025-12-31 | Chế độ offline, chức năng hạn chế | Đổi sang gateway Z-Wave khác / Z-Wave JS (HA) | CHƯA RÕ | devolo press 2025-08-21; HA alert |
| Futurehome Smarthub (Na Uy) | 07/2025: bắt trả phí khoảng 117 USD/năm sau phá sản | Công tắc cơ bản; mất app, automation, **local API/MQTT** (bị tắt bằng firmware từ xa) | CHƯA RÕ | **38.000 hub** | Ars Technica 2025-07-28 (qua snippet); OHF newsletter 2025-07-31 |
| iRobot Roomba | Phá sản 2025-12-14, chưa tắt cloud | Hiện tất cả vẫn chạy | Valetudo (một số model), ArduRoomba | CHƯA RÕ | Fortune 2025-12-16 |

**Lời kể ngôi thứ nhất của hộ gia đình (ít; chủ yếu là người dùng HA, nên lệch về phía người dùng kỹ thuật):**
- kahilzinger (HA, 2026-10-13, chủ 2 cái ecobee Switch+): "I was happy with them but I guess they did not sell enough". Đã đòi đền bù 25 USD mỗi cái, mua Z-Wave thay thế.
- cowboyup (cùng thread): "Get your local integration on HomeKit done before 2027."
- pywemo #945 (2026-08-23): chủ F7C030 không setup lại được sau reset. #804 "F7C030 Not Connecting" (2026-01-30, một ngày trước khi tắt cloud).
- Người dùng Kindle trên Reddit (qua TechCrunch): "it still works perfectly".
- Lời kể của hộ không chuyên (không dùng HA hay GitHub): **không tìm được**. Có thể họ không đăng bài, hoặc vứt thiết bị luôn. Nhóm này không quan sát được trực tiếp. CHƯA RÕ. Khảo sát CR (39/40/15%) là bằng chứng gián tiếp duy nhất.

**Cách hộ gia đình xử lý hiện nay:** đòi đền bù hoặc hoàn tiền rồi mua mới; gắn HomeKit trước hạn; dùng chế độ thủ công; số ít kỹ thuật thì dùng HA/pywemo/Vacuula/NoLongerEvil.

---

## 2. Các phương án

### Phương án A: "Thiết bị của tôi chết chưa? → còn cứu bằng cách nào" (tra cứu cho hộ gia đình)

- **Ai dùng, khi nào:** hộ gia đình (hoặc người con kỹ thuật giúp bố mẹ) nhận email EOL hay thấy app báo lỗi, và trước khi vứt thiết bị.
- **Input:** hãng + model/SKU (gõ tay hoặc ảnh nhãn dưới đáy). Tùy chọn: hệ sinh thái đang dùng (Apple Home/Alexa/HA/không gì cả).
- **Output:** trạng thái (bình thường / mất một phần / chết); ngày; **cái gì còn chạy**; **điều tuyệt đối không làm** (ví dụ "đừng factory reset"); các đường cứu xếp theo độ khó, mỗi đường có trạng thái riêng cho SKU đó ("Works" theo registry pywemo, kèm firmware); và cuối cùng là đường "đổi/đền bù" có hạn chót.
- **Ví dụ chạy thật:** người dùng nhập "Wemo Mini F7C063".
  - Trạng thái: cloud tắt 2026-01-31.
  - Còn chạy: nút vật lý; Apple Home nếu đã gắn trước hạn.
  - Không làm: reset nếu đang chạy qua HomeKit.
  - Đường 1 (dễ): Wemo Ops Center, bản desktop. Registry ghi F7C063 setup "Works" với firmware .11010/.11452/.11565.
  - Đường 2: Home Assistant.
  - Đường 3: ghi chú rằng Belkin khuyên tái chế, nhưng không cần làm vậy.
- **Khác cách hiện tại:** Google đưa người dùng tới trang Belkin, mà trang này khuyên tái chế. Reddit/HA forum đòi người dùng biết từ khóa. PIRG cho biết thiết bị "chết" nhưng (CHƯA RÕ) không chỉ đường cứu. OHF DB là công cụ trước khi mua. → Điểm khác là **gộp tình trạng + đường cứu + firmware/SKU + hạn chót** vào một trang.
- **Cơ chế khả thi:** dữ liệu tuyển chọn tay (YAML/JSON) cho 10–15 dòng thiết bị ở bảng trên, liên kết tới registry và wiki của từng dự án. Không rehost phần mềm.
  - Chưa xác minh: độ chính xác khi map SKU → firmware (thiết bị không tự báo SKU, theo pywemo); cách cập nhật dữ liệu khi dự án cộng đồng thay đổi; đọc SKU từ ảnh (chưa test).
- **Ưu:** rẻ, demo không cần phần cứng, đúng nhóm người không chuyên, trực tiếp chữa vấn đề 39% chỉ biết qua nhà sản xuất.
- **Nhược:** bảo trì nội dung là gánh nặng chính; quy mô nhỏ (khoảng 10 sự kiện/năm); có thể chỉ là một trang wiki; giá trị phụ thuộc vào việc dự án cộng đồng còn sống.
- **Giả thuyết kinh doanh (để D đánh giá):** công ích hoặc tài trợ (PIRG/CR/OHF); affiliate đồ thay thế thì xung đột lợi ích. Không có payer rõ ràng. GIẢ THUYẾT.
- **Phép thử nhỏ nhất có thể bác bỏ:** lấy 10 thiết bị ở bảng trên, đưa người không chuyên đi tìm đường cứu bằng Google trong 3 phút. Nếu tìm được đúng ≥8/10 thì khoảng trống ≈ 0. Phép thử thứ hai: đọc các trang PIRG Graveyard. Nếu đã có mục "what you can do / revival" cho mỗi thiết bị thì A trùng PIRG.

### Phương án B: "Đồng hồ đếm ngược trước sunset" (checklist theo hạn chót)

- **Ai dùng, khi nào:** hộ gia đình **trước** ngày tắt, khi vẫn còn cứu được mà không cần hack. Ví dụ đang diễn ra: ecobee Switch+ còn 95 ngày (tới 2027-03-02).
- **Input:** danh sách thiết bị trong nhà (chọn từ danh sách, hoặc import từ Apple Home/HA, hoặc quét mạng LAN; nhập tay trước).
- **Output:** từng việc cụ thể, có ngày, kèm lý do và hậu quả nếu bỏ qua. Ví dụ:
  - Gắn vào Apple Home trước 2027-03-02.
  - Chụp lại mã HomeKit.
  - Không factory reset sau ngày đó.
  - Nộp form đền bù trước 2027-06-30.
  - Kindle: tải hết sách về máy trước 2026-05-20 và không deregister.
  - Neato: ghi lại map/lịch. Wemo: chặn internet để tránh firmware.
  - Nhắc lịch (.ics) hoặc email.
- **Ví dụ chạy thật:** "ecobee Switch+, đang dùng với Alexa", sinh ra 4 việc:
  1. Thêm vào Apple Home qua iPhone, nếu nhà có thiết bị Apple.
  2. Cài Smart On/Off/Nightlight trước 2027-03-02, vì sau đó không cấu hình được.
  3. Ghi nhãn "KHÔNG RESET" lên công tắc.
  4. Nộp form ecobee nhận thẻ 25 USD trước 2027-06-30. Nếu mua sau 2026-03-02 thì đi đường bảo hành.
  - Kèm file .ics 2 nhắc nhở.
- **Khác cách hiện tại:** thông báo của vendor có rải rác các việc cần làm (ecobee có nhắc HomeKit), nhưng không thành checklist cá nhân, không nhắc lịch, không gộp nhiều thiết bị. 61% người dùng không biết tin từ hãng (CR).
- **Cơ chế:** cùng bộ dữ liệu với A, thêm trường "actions_before" và "deadline". Phần sinh .ics là chuẩn có sẵn. Chưa xác minh: import từ Apple Home hay HA để tự nhận thiết bị.
- **Ưu:** can thiệp vào đúng thời điểm còn rẻ nhất; tác động đo được (đã gắn HomeKit hay chưa); demo không cần phần cứng; có sự kiện sắp tới thật (ecobee 2027-03-02).
- **Nhược:** số sự kiện có hạn chót trong 12 tháng tới có thể ít. Người dùng phải biết trước là mình có thiết bị bị ảnh hưởng, nên vấn đề "khám phá" vẫn còn. Lớp nhắc lịch có thể bị vendor tự làm tốt hơn.
- **Giả thuyết kinh doanh:** tích hợp vào dịch vụ quản lý nhà hoặc bảo hiểm nhà, hoặc cho tổ chức người tiêu dùng (CR/PIRG) dùng làm công cụ. GIẢ THUYẾT.
- **Phép thử nhỏ nhất có thể bác bỏ:** đếm các sunset đã công bố, có hạn chót và có việc "làm trước hạn" trong 2026-12 → 2027-12. Nếu dưới 3 thì B không đủ sự kiện để tồn tại riêng mà phải gộp vào A.

### Phương án C: Sổ cái cộng đồng về lời hứa của vendor ("promise ledger")

- **Ai dùng, khi nào:** người chuẩn bị mua; nhà báo; nhóm vận động (CR/PIRG ủng hộ SB-898 và các dự luật Massachusetts SB 3606/HB 5563).
- **Input:** thông báo của vendor (ngày công bố, ngày hứa, ngày thực tế), kèm bằng chứng lưu trữ (Wayback).
- **Output:** dòng thời gian từng lời hứa; "đã giữ / đã phá / đã gia hạn"; tổng hợp theo hãng.
  - Ví dụ thật: Neato hứa app chạy tới 2028, tắt 2025-10 → **phá**. Bose lùi 02-18 → 05-06 và công bố API → **cải thiện**. Futurehome hứa "no subscription", sau phá sản bắt trả phí khoảng 117 USD/năm → **phá**.
- **Khác cách hiện tại:** PIRG Graveyard ghi sự kiện, không ghi lời hứa bị phá. FTC 2024 thấy 89% sản phẩm không ghi hạn hỗ trợ (snippet).
- **Ưu:** dữ liệu tốt cho chính sách; dễ demo.
- **Nhược:** người dùng chính không phải hộ gia đình; trùng PIRG; rủi ro pháp lý khi gán nhãn "phá hứa" cho một hãng; fit Resurrection thấp (lưu trữ chứ không hồi sinh).
- **Phép thử nhỏ nhất có thể bác bỏ:** hỏi hoặc kiểm tra xem PIRG/CR đã có trường "promised vs actual" chưa. Nếu có thì C ≈ 0.

### Phương án D (đề nghị loại): web app setup lại Wemo

- Đã có Wemo Ops Center và PyWeMoGUI (khoảng 4.371 lượt tải asset cộng lại). Ngoài ra, một web app thuần chạy trong trình duyệt **không** gửi được SOAP/UPnP tới thiết bị LAN do CORS và mixed-content (SUY LUẬN kỹ thuật, chưa test), nên vẫn phải là app native. **Loại**, trừ khi có phép thử cho thấy người không chuyên không cài nổi Wemo Ops Center. Phép thử: cho 3 người không chuyên tự cài và setup một F7C063 đã reset.

---

## 3. Demo không cần phần cứng

- **fauxmo** (n8henrie/fauxmo, 407★, MIT, push 2026-04-13): giả lập Wemo `urn:Belkin:device:controllee:1` với các service `basicevent` + `metainfo` (ĐÃ XÁC MINH trong `protocols.py`). Không có `WiFiSetup`. → Đủ để demo **khám phá + bật/tắt** qua pywemo/HA. SUY LUẬN: pywemo sẽ nhận diện nó là Switch, chưa chạy thử. **Không** demo được luồng setup Wi-Fi.
- **Mock trong test của pywemo** (MIT): `tests/ouimeaux_device/test_device.py` mock sẵn `WiFiSetup.GetApList`, `ConnectHomeNetwork`, `CloseSetup`, `basicevent.ReSetup`; cộng thêm các VCR cassette ghi phản hồi thật của từng firmware (F7C063, WSP080, WDS060, Outdoor...). ĐÃ XÁC MINH là tồn tại. → Có thể dựng một thiết bị giả "có khai báo" cho luồng setup. Muốn biết có khớp thiết bị thật không thì phải thử. Phải nói rõ trong demo rằng đây là mô phỏng.
- **Bose:** dự án gesellix có `soundtouch-service` giả lập cloud local (theo trang tài liệu cộng đồng, chưa chạy). Không thấy simulator cho chính chiếc loa. CHƯA RÕ.
- **Phương án A/B/C** không cần phần cứng: dữ liệu là bảng ở mục 1. Nếu muốn thêm một bước "quét LAN thấy Wemo" thì dùng fauxmo.
- Hợp lệ: cả hai giấy phép MIT; giả lập giao thức tự viết để demo không vi phạm gì (SUY LUẬN, D nên xác nhận). Không dùng firmware của Belkin.

## 4. Khuyến nghị

**A gộp với B** thành một sản phẩm: "Device afterlife: tra trạng thái + đường cứu + đếm ngược hạn chót", với hộ không chuyên là người dùng.
- Lý do:
  1. Công cụ cứu đã có, nhưng thông tin chính thức hướng người dùng tới thùng rác (Belkin), và chỉ 39% biết tin từ hãng.
  2. Có sự kiện sống để demo (ecobee 2027-03-02).
  3. Không cần phần cứng.
  4. Fit Resurrection: hồi sinh thiết bị "chết" bằng cách nối hộ gia đình với đường cứu của cộng đồng.
- C chỉ nên là một tầng dữ liệu phụ.
- D thì loại.
- Rủi ro chính: khoảng trống có thể chỉ là "SEO/khả năng được biết tới", tức một trang wiki tốt là đủ. Phải chạy phép thử 10 thiết bị / 3 phút trước khi build.
