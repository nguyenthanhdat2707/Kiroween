# Hướng dẫn dùng Ghostbrush (không cần tay)

## 1. Ghostbrush là gì?

Ghostbrush là phần mềm vẽ trên trình duyệt dành cho người không dùng được tay. Bạn điều khiển con trỏ bằng cách quay đầu, chọn nút bằng cách nhắm giữ một mắt (hoặc dừng con trỏ), và có thể nói thêm lệnh tiếng Việt nếu muốn. Mọi xử lý hình ảnh và giọng nói chạy ngay trên máy của bạn, không gửi ra ngoài.

## 2. Chuẩn bị (người giúp làm)

- **Máy tính và trình duyệt:** Dùng máy tính có camera (webcam) và micro, mở bằng **Google Chrome**.
- **Ánh sáng và chỗ ngồi:** Đặt đèn chiếu sáng vừa phải từ phía trước mặt, tránh ngồi ngược sáng (lưng quay ra cửa sổ). Ngồi thẳng trước camera, cách màn hình một khoảng thoải mái để toàn bộ khuôn mặt và hai mắt hiện rõ.
- **Quyền truy cập:** Khi trình duyệt hỏi quyền dùng camera và micro, bấm **Cho phép (Allow)**. Nếu lỡ từ chối, bấm biểu tượng ổ khoá trên thanh địa chỉ để bật lại rồi tải lại trang.

### Dành cho người cài đặt

Chạy hai lệnh sau trong thư mục dự án (lệnh đầu chỉ cần chạy một lần để tải bộ nhận giọng nói tiếng Việt ~34 MB và tiếng Anh ~40 MB về máy):

```bash
scripts/fetch-vosk.sh
npm run dev
```

Sau đó mở địa chỉ hiện trên màn hình dòng lệnh bằng Chrome.

## 3. Lần đầu dùng

1. Bấm nút **Bật camera và micro** ở giữa màn hình (nếu thấy màn hình đầu tiên có nút **Start voice commands**, bấm nút đó). Chờ khoảng 5–10 giây ở lần đầu để máy tải xong bộ nhận giọng nói.
2. **Nhìn thẳng vào giữa màn hình 1 giây** theo vòng tròn hướng dẫn để máy lấy tâm vị trí đầu, rồi **quay đầu sang PHẢI khoảng 1,5 giây** để máy đặt đúng chiều di chuyển trái/phải của con trỏ.
3. **Kiểm tra mắt (4 bước tự động, khoảng 15 giây):**
   - **Bước 1 (2 giây):** Mở mắt bình thường, nhìn vào màn hình.
   - **Bước 2 (4 giây):** Nhắm giữ **mắt PHẢI** khoảng 1 giây (mắt trái vẫn mở).
   - **Bước 3 (4 giây):** Nhắm giữ **mắt TRÁI** khoảng 1 giây (mắt phải vẫn mở).
   - **Bước 4 (5 giây):** Nhắm **CẢ HAI mắt** khoảng 1 giây rồi mở — làm 2 lần.
4. **Kết quả:** Máy báo dấu `✓` hoặc `✗` cho mắt phải, mắt trái và nhắm 2 mắt để giữ con trỏ. Nếu nhắm giữ được cả hai mắt: **mắt PHẢI để chốt**, **mắt TRÁI để hủy / hoàn tác**. Nếu chỉ nhắm giữ được mắt trái thì **mắt TRÁI dùng để chốt** (không có nút Hủy bằng mắt). Nếu chưa nhắm giữ được một mắt (hoặc camera chưa đọc rõ mắt), máy tự bật chế độ **dừng con trỏ** để bạn vẫn chọn nút bình thường.

## 4. Các thao tác cơ bản

| Muốn | Làm bằng mắt / đầu | Hoặc nói (tuỳ chọn) |
|---|---|---|
| **Trỏ** | Quay đầu, con trỏ đi theo (quay phải → sang phải; nếu bị ngược, bấm **Cài đặt ▾ → Đảo chiều** trên thanh trạng thái hoặc chốt **Căn giữa**) | — |
| **Chốt** (= bấm chuột: chọn nút, đặt điểm, xong hình, hạ/nhấc bút) | **Nhắm giữ mắt PHẢI** tới khi **thanh bên cạnh con trỏ chạy đầy** (0,5 giây), rồi mở mắt trước lần chốt tiếp theo. *(Nếu kiểm tra mắt chỉ nhận mắt trái thì dùng mắt trái)* | “chốt” (xong hình/nét: “xong”) |
| **Hủy / Hoàn tác** | **Nhắm giữ mắt TRÁI** tới khi **thanh bên cạnh con trỏ chạy đầy** (0,5 giây): bỏ nét đang vẽ dở, hoặc xoá hình vừa vẽ xong *(không có nếu chỉ dùng mắt trái)* | “hủy” / “hoàn tác” |
| **Giữ con trỏ** (con trỏ đứng yên, đầu cử động tự do để nghỉ cổ) | **Nhắm CẢ HAI mắt khoảng 1,5 giây** — nghe tiếng “tít” là đã giữ, mở mắt ra; làm lại để thả (giữ đầu yên một chút khi mở khoá) | “giữ” / “thả” (hoặc phím **F9**, nút **Giữ trỏ**) |

**Chế độ dừng con trỏ (cho người không nhắm được một mắt):** Chỉ cần đưa con trỏ tới nút và **giữ yên khoảng 1 giây** (khoảng 1,5 giây với nút Hoàn tác/Hủy, Xuất PNG, Nghỉ; hoặc 1,2 giây trên vùng vẽ khi đang chọn công cụ). Khi vòng tròn quanh con trỏ chạy đầy là chốt. Lưu ý: chế độ này không tự bấm nút **Giữ trỏ** hoặc **Stop**.

## 5. Màn hình có gì?

- **Hàng nút trên** (từ trái sang phải):
  - **Căn giữa:** Nhìn giữa màn hình 1 giây để đưa con trỏ về tâm, rồi quay đầu sang PHẢI ~1,5 giây để đặt chiều trái/phải.
  - **Di chuyển:** Bỏ công cụ đang chọn, con trỏ chỉ di chuyển, không vẽ.
  - **Đường · Tròn · Chữ nhật · Bút chì · Hình mẫu:** Các công cụ vẽ (khi chọn một hình trong bảng Hình mẫu, nút **Hình mẫu** hiện tên hình đó).
  - **Hoàn tác / Hủy:** Xoá hình vừa vẽ xong (hiện số hình đã vẽ). Khi đang vẽ dở hoặc đang mở bảng Hình mẫu, nút tự đổi tên thành **Hủy**.
  - **Làm lại:** Đưa hình vừa hoàn tác (hoặc vừa xoá bằng Tẩy hình) trở lại.
  - **Giữ trỏ / Thả trỏ:** Giữ con trỏ cố định một chỗ dù đầu di chuyển / thả ra.
  - **Xuất PNG:** Lưu bức vẽ thành file ảnh PNG trên máy.
  - **Nghỉ / Tiếp tục:** Tạm dừng mọi lệnh / vẽ tiếp.
  - **Hướng dẫn:** Bật hoặc tắt dòng hướng dẫn; sau giai đoạn làm quen, dùng nút này để mở lại thẻ trợ giúp theo ngữ cảnh.
  - **Stop** (tách riêng ở góc phải): Tắt camera và micro — **chỉ bấm được bằng chuột**.
- **Thanh trạng thái** (ngay dưới hàng nút trên): Luôn hiển thị trạng thái micro, camera, khuôn mặt, hiệu chỉnh âm, nút **Tiếng Việt / English** và thông báo. Nút **Cài đặt ▾** gom các mục dành cho người giúp: **Xem lại hướng dẫn**, **Dạy giọng**, **Chỉ nghe giọng tôi**, **Đảo chiều**, **Tự chỉnh hình**, **Đổi mắt T/P**, **Recalibrate** và **Delete profile** (hai mục cuối chỉ hiện khi có hồ sơ phù hợp). Các nút bật/tắt vẫn hiện dấu ✓ khi đang bật; **Tự chỉnh hình** mặc định bật và được nhớ trên trình duyệt. Dùng chuột hoặc **Tab** rồi **Enter / Space** để mở và chọn; **↑ / ↓**, **Home / End** di chuyển trong danh sách, **Escape** đóng và trả tiêu điểm về **Cài đặt ▾**. Bấm ngoài hoặc Tab ra ngoài cũng đóng danh sách.
- **Hàng nút dưới:** Chọn màu, độ dày và tẩy cho nét vẽ:
  - **8 màu:** Cam · Tím · Xanh lá · Đen · Đỏ · Xanh dương · Vàng · Hồng.
  - **4 độ dày:** Mảnh (3 px) · Vừa (8 px) · Đậm (16 px) · Rất đậm (32 px).
  - **Tẩy hình:** Chọn rồi chốt vào một hình trên vùng vẽ để xoá hình đó.
  - **Tẩy nét:** Bút tẩy tự do giống Bút chì (độ dày theo độ dày đang chọn, tối thiểu 16 px).
- **Vùng vẽ:** Khoảng giấy trắng chấm bi ở giữa màn hình.
- **Dòng hướng dẫn:** Khung chữ lớn ở góc trên bên trái vùng vẽ, luôn nhắc bước tiếp theo hoặc giải thích nút bạn đang trỏ vào.
- **Thẻ “Hướng dẫn”** (góc trên bên phải vùng vẽ): Không cần dùng tay cuộn. Bảng **Cách dùng** tự làm nổi bật hàng của nút đang trỏ, công cụ đang chọn/vẽ, Giữ trỏ, Nghỉ hoặc bảng Hình mẫu; các hàng khác ẩn đi.
  - **Khi mới dùng:** Thẻ nhỏ (tối đa khoảng 300 × 260 px) nhắc Chốt, Hủy, Giữ và bước hiện tại. Nếu bạn chỉ dùng được mắt trái hoặc dùng dừng con trỏ, lời nhắc đổi theo khả năng đã kiểm tra.
  - **Sau khi quen:** Khi đã chốt thành công **8 lần bằng mắt hoặc dừng con trỏ** và vẽ được **ít nhất một hình**, thẻ thu gọn còn khoảng 300 × 110 px: khuôn mặt, hai thanh đo mắt theo bên trái/phải của bạn, lệnh vừa nghe (hoặc “Bỏ qua: giọng khác”), ngôn ngữ và bước hiện tại. Tiến độ được lưu cục bộ trên trình duyệt; chốt bằng chuột/lệnh nói không tăng bộ đếm 8 lần.
  - **Mở trợ giúp:** Chốt **Hướng dẫn**, nói “bật hướng dẫn” hoặc bấm **H** để mở hàng trợ giúp hiện tại và lệnh nói mẫu tương ứng. Thẻ tự thu gọn sau **20 giây** không có thay đổi liên quan (nút đang trỏ, bước vẽ, trạng thái khuôn mặt, lệnh vừa nghe…). Dòng hướng dẫn lớn vẫn giữ lựa chọn bật/tắt riêng qua cùng nút/phím/lệnh; việc thẻ tự thu gọn không tắt dòng này.
  - **Xem lại:** Nhờ người giúp mở **Cài đặt ▾ → Xem lại hướng dẫn** trên thanh trạng thái để đặt lại bộ đếm và mở phần làm quen.
- **Thanh chạy cạnh con trỏ:** Hiện bên cạnh con trỏ khi bạn nhắm giữ một mắt; thanh đầy màu xanh kèm chữ “Chốt ✓” (mắt phải) hoặc “Hủy ✓” (mắt trái).

## 6. Vẽ từng loại

| Muốn làm gì | Các bước thực hiện |
|---|---|
| **Đường thẳng** | Chốt **Đường** → chốt ở điểm đầu → quay đầu tới điểm cuối → chốt lần nữa |
| **Hình tròn** | Chốt **Tròn** → chốt ở tâm hình → quay đầu ra xa để chỉnh độ to → chốt lần nữa |
| **Hình chữ nhật** | Chốt **Chữ nhật** → chốt ở một góc → quay đầu tới góc đối diện → chốt lần nữa |
| **Hình mẫu** (13 hình) | Chốt **Hình mẫu** → chốt hình muốn vẽ → chốt ở tâm → quay đầu chỉnh độ to → chốt lần nữa.<br>13 hình gồm: **Tam giác, Elip, Ngôi sao, Trái tim, Hình thoi, Lục giác, Mũi tên, Mặt trăng, Đám mây, Bí ngô, Con ma, Quả táo, Quả cam**. (Riêng **Elip** kéo giãn tự do ngang/dọc; 12 hình kia giữ đúng tỉ lệ.) |
| **Đường cong** (3 điểm) | Chốt **Hình mẫu** → chốt **Đường cong** → chốt điểm đầu → chốt điểm cuối → quay đầu để uốn cong → chốt lần nữa |
| **Bút chì** (vẽ tay) | Chốt **Bút chì** → chốt trong vùng vẽ (hạ bút) → quay đầu để vẽ → chốt (nhấc bút). Con trỏ được giữ trong vùng vẽ, đi tới mép sẽ dừng ở mép |
| **Tẩy hình** | Chốt **Tẩy hình** → trỏ vào đường nét của hình muốn xoá (hiện khung đỏ) → chốt để xoá; chốt **Làm lại** để khôi phục |
| **Tẩy nét** | Chốt **Tẩy nét** → chốt trong vùng vẽ (hạ tẩy) → quay đầu để tẩy → chốt (nhấc tẩy). Con trỏ được giữ trong vùng vẽ cho tới khi nhấc hoặc hủy tẩy |
| **Đổi màu / độ dày** | Chốt ô màu hoặc độ dày ở **hàng dưới** |
| **Hủy hình đang vẽ dở** | Nhắm giữ **mắt TRÁI** (0,5 giây) hoặc chốt nút **Hủy** (cũng dùng để đóng bảng Hình mẫu mà không xoá hình đã vẽ) |
| **Hoàn tác / Làm lại** | Nhắm giữ **mắt TRÁI** (0,5 giây) hoặc chốt **Hoàn tác** để xoá hình vừa vẽ; chốt **Làm lại** để khôi phục |
| **Xuất PNG** | Chốt **Xuất PNG** để tải ảnh nền trắng về máy |
| **Nghỉ / Tiếp tục** | Chốt **Nghỉ** để tạm dừng; khi muốn vẽ tiếp chỉ cần chốt **Tiếp tục** |
| **Bật / tắt hướng dẫn** | Chốt nút **Hướng dẫn**, bấm phím **H**, hoặc nói “bật hướng dẫn” / “tắt hướng dẫn” |

## 7. Lệnh nói (không bắt buộc)

**Giữ con trỏ trong vùng vẽ (A):** Khi chọn công cụ vẽ, con trỏ vẫn tự do cho tới lần đầu đi vào giấy. Từ đó, con trỏ dừng cách mép giấy 2 px, không trôi lên/xuống hàng nút. Chốt để kết thúc hình/nét rồi mới đi tới hàng nút. Muốn bỏ bản nháp: nhắm giữ mắt trái, nói “hủy”, hoặc nhờ người giúp bấm **Hủy** / **Di chuyển** bằng chuột. Không còn tự nhấc bút khi quay đầu vượt mép. Giữ trỏ và Nghỉ vẫn hoạt động như trước. Tẩy hình vẫn di chuyển tự do.

**Tự chỉnh hình (B):** Bật/tắt trong **Cài đặt ▾ → Tự chỉnh hình**. Khi bật, nét Bút chì đủ giống đường thẳng, tròn/elip, chữ nhật/vuông (kể cả nghiêng tối đa 15°) hoặc tam giác sẽ thành hình sạch khi nhấc bút; nét chưa rõ và nét lượn sóng giữ nguyên. Hình kín cần kết thúc gần điểm đầu (trong 20% kích thước nét). Vuông/tròn được nhận khi hai chiều lệch dưới 12%. Máy báo **“Đã chỉnh thành <hình> — Hủy để giữ nét tay”**. Nhắm mắt trái, bấm **Hoàn tác**, nói “hủy” hoặc “hoàn tác” để lấy lại nét tay; bước xác nhận một nét trong lịch sử cũng lấy lại nét tay trước. Hoàn tác lần nữa bằng mắt trái, nút **Hoàn tác** hoặc lệnh “hoàn tác” sẽ xoá nét. Nói “hủy” lần nữa không xoá nét đã vẽ xong. **Làm lại** có thể khôi phục hình đã chỉnh.

Trong lúc đặt hình hai điểm, đường thẳng gần hướng ngang/dọc/chéo 45° (trong 7°) tự thẳng lại; đầu mút bắt dính đầu mút/góc/tâm hình có sẵn trong 18 px. Bút chì và Đường cong chỉ cung cấp hai đầu mút để bắt dính, không có tâm vô hình giữa hai đầu. Chữ nhật gần vuông (lệch dưới 10%) tự thành vuông; tâm tròn/hình mẫu bắt dính tâm có sẵn trong 18 px. Nét xem trước hiển thị đúng kết quả sẽ chốt. Tắt **Tự chỉnh hình** để giữ hình học theo vị trí bạn đặt; việc giữ con trỏ trong giấy vẫn có hiệu lực. Nhận hình chỉ là hỗ trợ hình học, chưa được đo độ chính xác trên nét vẽ thực của chủ dự án.

Nói rõ từng cụm từ, ngắt nhẹ giữa các lệnh (có thể thêm “vẽ”, “chọn”, “đổi sang” ở đầu hoặc “nhé”, “ạ” ở cuối). Lời nói chuyện bình thường sẽ được bỏ qua.

| Nhóm lệnh | Câu lệnh máy hiểu |
|---|---|
| **Vẽ hình (chọn kích thước bằng đầu)** | “hình tròn”, “hình vuông”, “hình chữ nhật”, “đường thẳng”, “đường cong”, “tam giác”, “elip” (hoặc “bầu dục”), “ngôi sao”, “trái tim”, “hình thoi”, “lục giác”, “mũi tên”, “mặt trăng”, “đám mây”, “bí ngô” (hoặc “quả bí ngô”), “con ma”, “quả táo”, “quả cam” *(trỏ vào vùng vẽ, nói tên hình rồi quay đầu và nói “chốt”)* |
| **Vẽ hình có sẵn kích thước** | Nói ngay kích thước sau tên hình để vẽ luôn tại con trỏ:<br>• “ngôi sao ba phân”, “bí ngô bốn phân”, “hình vuông bốn phân”, “đường thẳng năm phân”<br>• “hình tròn bán kính hai xăng ti mét” (hoặc “đường kính bốn phân”)<br>• “hình chữ nhật rộng bốn xăng ti mét cao hai xăng ti mét”<br>• “elip rộng bốn phân cao hai phân”<br>*(Đơn vị: `phân` / `xăng ti mét` / `cm`, `mi li mét` / `mm`, `điểm ảnh` / `px`; mặc định là `cm`. Hỗ trợ số lẻ như “hai rưỡi”, “hai phẩy năm”.)* |
| **Vẽ tay, tẩy & bảng hình** | “bút chì” (hoặc “vẽ tự do”) … “xong”; “tẩy hình”; “tẩy nét” … “xong”; “hình mẫu” |
| **Chỉnh & sửa** | “chốt”, “xong”, “hủy”, “hoàn tác” (hoặc “quay lại”), “làm lại” |
| **Màu sắc** | “màu đỏ”, “màu cam”, “màu vàng”, “màu xanh lá” (hoặc “màu xanh lá cây”), “màu xanh dương” (hoặc “màu xanh da trời”), “màu tím”, “màu đen”, “màu hồng” *(không nói mỗi “màu xanh”)* |
| **Độ dày nét** | “nét mảnh” (hoặc “nét nhỏ”), “nét vừa”, “nét đậm” (hoặc “nét to”), “nét rất đậm” (hoặc “nét rất to”) |
| **Con trỏ & hệ thống** | “giữ”, “thả”, “căn giữa”, “tạm nghỉ”, “tiếp tục”, “kiểm tra mắt”, “bật hướng dẫn”, “tắt hướng dẫn” |

### Đổi ngôn ngữ lệnh nói (Tiếng Việt / English)

Trên thanh trạng thái có nút chuyển **Tiếng Việt / English**. Lựa chọn được lưu trên trình duyệt; khi chuyển ngôn ngữ, máy tự nạp lại bộ nhận giọng nói tương ứng và cập nhật mục **Lệnh nói mẫu**.

| Nhóm lệnh | Câu lệnh tiếng Anh (English mode) |
|---|---|
| **Vẽ hình (chọn kích thước bằng đầu)** | “circle”, “square”, “rectangle”, “line”, “curve”, “triangle”, “ellipse” / “oval”, “star”, “heart”, “diamond”, “hexagon”, “arrow”, “crescent” / “moon”, “cloud”, “pumpkin”, “ghost”, “apple”, “orange” |
| **Vẽ hình có sẵn kích thước** | “square four centimeters”, “circle radius two centimeters”, “rectangle width four centimeters height two centimeters”, “line five millimeters” *(hỗ trợ số chữ `one`..`twenty`, đơn vị `centimeters` / `millimeters` / `pixels`)* |
| **Vẽ tay, tẩy & bảng hình** | “pencil” … “done”; “erase shape”; “erase stroke” … “done”; “shapes” |
| **Chỉnh & sửa** | “click”, “done”, “cancel”, “undo”, “redo” |
| **Màu sắc & độ dày** | “color red / orange / yellow / green / blue / purple / black / pink” · “thin / medium / thick / extra thick line” |
| **Con trỏ & hệ thống** | “hold”, “release”, “recenter”, “rest”, “resume”, “eye check”, “guide on”, “guide off” |

### Dạy giọng (nhận 9 lệnh cốt lõi từ chính giọng của bạn)

Nếu bộ nhận giọng nói mặc định hay nghe nhầm giọng của bạn ở một số từ ngắn, mở **Cài đặt ▾ → Dạy giọng** trên thanh trạng thái để mở bảng hướng dẫn:

1. Bấm **Bắt đầu dạy (9 lệnh)** hoặc bấm **Dạy** ở từng lệnh cốt lõi (**chốt, xong, hủy, hoàn tác, làm lại, giữ, thả, tạm nghỉ, tiếp tục** — hoặc **click, done, cancel, undo, redo, hold, release, rest, resume** khi đang ở chế độ English).
2. Nói rõ từ đó **3 lần** theo hướng dẫn. Máy chỉ trích xuất đặc trưng số học (MFCC) và lưu cục bộ trong trình duyệt — không ghi âm hay gửi âm thanh ra ngoài.
3. Khi dùng app, nếu mẫu DTW khớp tự tin với từ bạn đã dạy, lệnh vẫn được thực thi ngay cả khi bộ nhận giọng nói trả về rỗng hoặc nghe sai; nếu hai bên khác nhau trên một từ đã dạy, mẫu DTW chỉ thắng khi vượt đủ biên độ tin cậy.
4. Bạn có thể bấm **Dạy lại** từng lệnh hoặc bấm **Xoá tất cả mẫu giọng** bất cứ lúc nào.

### Chỉ nghe giọng tôi (lọc giọng người khác)

Từ các lần ghi âm khi **Dạy giọng**, máy tự tính một hồ sơ giọng nói đơn giản (trung bình và phương sai các hệ số MFCC c1..c12 trên các khung hữu thanh) cùng ngưỡng lấy từ độ phân tán các lần nói của chính bạn:

- Bật/tắt bằng **Cài đặt ▾ → Chỉ nghe giọng tôi** trên thanh trạng thái hoặc trong bảng **Dạy giọng** (cần dạy ít nhất 4 lệnh để hồ sơ đủ nguyên âm; mặc định tắt cho tới khi bạn tự bật).
- Khi đang bật, mọi lệnh nói từ giọng có độ lệch vượt ngưỡng sẽ bị chặn và thẻ **Hướng dẫn** hiển thị **“Bỏ qua: giọng khác”**; lời nói quá nhỏ hoặc không rõ nguyên âm sẽ bị bỏ qua với thông báo **“Không đủ tiếng để nhận giọng — nói rõ hơn”**.
- Bạn có thể chỉnh thanh **Ngưỡng nhận giọng** trong bảng **Dạy giọng** để siết chặt hoặc nới lỏng hơn tuỳ độ ồn xung quanh.
- **Giới hạn trung thực:** Đây chỉ là bộ kiểm tra đơn giản theo màu âm giọng để giảm nhiễu từ người nói xung quanh, **không phải hệ thống sinh trắc học bảo mật**.

## 8. Mẹo và xử lý sự cố

- **Không thấy mặt:** Ngồi thẳng trước camera, bật đèn chiếu từ phía trước, tránh để ánh sáng mạnh ở sau lưng.
- **Mắt trái / phải bị ngược** (nhắm mắt trái mà app làm việc của mắt phải): mở **Cài đặt ▾ → Đổi mắt T/P** trên thanh trạng thái (người giúp dùng chuột hoặc bàn phím); app nhớ lựa chọn này.
- **Con trỏ bị lệch hoặc ngược chiều trái/phải:** Nhìn thẳng vào giữa màn hình rồi chốt **Căn giữa** (hoặc nói “căn giữa”), giữ yên 1 giây rồi quay đầu sang PHẢI ~1,5 giây; hoặc mở **Cài đặt ▾ → Đảo chiều** trên thanh trạng thái.
- **Thanh chạy không đầy khi nhắm mắt:** Mở hẳn con mắt kia và nhìn thẳng màn hình. Nếu kính bị chói đèn, đổi nhẹ góc đèn hoặc nói “kiểm tra mắt” để đo lại. Nếu vẫn khó, dùng chế độ **dừng con trỏ**.
- **Ở mép màn hình lệnh mắt có thể không ăn:** Khi quay đầu ra sát mép màn hình, camera khó thấy rõ mắt. Hãy quay đầu vào giữa hơn, hoặc dùng nút **Giữ trỏ** / nói “giữ” để khoá con trỏ.
- **Khó bấm hàng nút dưới:** Khi liếc mắt xuống hàng dưới, mí mắt tự nhiên sụp xuống dễ bị nhầm. Hãy mở to mắt hơn một chút hoặc hơi cúi nhẹ đầu thay vì chỉ liếc mắt.
- **Mỏi cổ:** Nhắm cả hai mắt khoảng 1,5 giây (hoặc bấm **Giữ trỏ** / nói “giữ”) để con trỏ đứng yên rồi thả lỏng cổ. Muốn nghỉ hẳn, chốt nút **Nghỉ** (hoặc nói “tạm nghỉ”).
- **Tắt camera:** Nút **Stop** chỉ bấm được bằng chuột để tránh tắt nhầm khi nhắm mắt.

## 9. Quyền riêng tư

Hình ảnh từ camera và âm thanh từ micro được xử lý hoàn toàn trên máy tính của bạn trong trình duyệt, không bao giờ rời khỏi máy hay gửi lên mạng. Trình duyệt chỉ lưu các con số hiệu chỉnh cục bộ (hồ sơ mắt, chiều quay đầu ngang, trạng thái bật/tắt hướng dẫn, tiến độ làm quen (số lần chốt tối đa 8 và dấu đã vẽ hình), ngôn ngữ lệnh nói, và các mẫu số MFCC / hồ sơ giọng nếu bạn dùng mục **Dạy giọng** — có thể xoá bất kỳ lúc nào bằng nút **Xoá tất cả mẫu giọng**).
