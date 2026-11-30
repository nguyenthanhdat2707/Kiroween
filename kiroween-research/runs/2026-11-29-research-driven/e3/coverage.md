# Báo cáo độ phủ (Coverage) — Cataloguer e3 (Romance, German, Russian)

- **Phạm vi**: Nghiên cứu không phải tiếng Anh (Tây Ban Nha/Bồ Đào Nha, Pháp, Đức, Nga) cho vòng P1c.
- **Tổng số dòng**: **42 dòng** (đạt mục tiêu ≥ 35 dòng).
- **Tỷ lệ `XM`**: **42 / 42 (100%)** — toàn bộ đều mở trực tiếp bản ghi gốc kèm tóm tắt/số liệu (Crossref JSON, HAL API, Fraunhofer Publica REST API, DataCite API).
- **Tỷ lệ thực hành ≤ M3**: **36 / 42 (85.7%)** (đạt mục tiêu ≥ 30%); có **6 dòng `AB` (M4)** để hiệu chuẩn bản đồ công cụ tiếng Anh hiện có.
- **Phân bổ lĩnh vực (OpenAlex fields)** — không có lĩnh vực nào vượt 30% (cao nhất 19.0%):
  - Medicine: 8 dòng (19.0%)
  - Engineering: 7 dòng (16.7%)
  - Computer Science: 6 dòng (14.3%)
  - Energy: 4 dòng (9.5%)
  - Environmental Science: 3 dòng (7.1%)
  - Materials Science: 3 dòng (7.1%)
  - Agricultural and Biological Sciences: 3 dòng (7.1%)
  - Social Sciences: 3 dòng (7.1%)
  - Mathematics: 2 dòng (4.8%)
  - Psychology: 1 dòng (2.4%)
  - Business: 1 dòng (2.4%)
  - Physics and Astronomy: 1 dòng (2.4%)

---

## 1. Tiếng Tây Ban Nha & Bồ Đào Nha (`es` / `pt`)
- **Số dòng**: 11 dòng (`e3-001` đến `e3-011`: 8 tiếng Bồ Đào Nha, 3 tiếng Tây Ban Nha).
- **Kênh đã dùng**: SciELO (thông qua Crossref prefix `10.1590`), Crossref cho tạp chí Mỹ Latinh (`Transportes`, `CBIC`, `Revista Ingeniería` UCR, `Ingeniería y Competitividad` Univalle, `Enfoque UTE`), tìm kiếm web chỉ mục SciELO.
- **Kênh thất bại**:
  - `search.scielo.org`: bị chặn bởi Bunny Shield anti-bot challenge (không vượt rào, bỏ qua).
  - `pesquisa.bvsalud.org` (LILACS/BVS): bị chặn bởi Bunny Shield anti-bot challenge.
  - `api.openalex.org`: giới hạn tốc độ ẩn danh (`Rate limit exceeded`) tại thời điểm truy vấn.
- **Lĩnh vực & phân nhánh đã phủ**: Y học/âm ngữ trị liệu & lão khoa (sàng lọc PCC-R, lực nắm tay), Tâm lý/Giáo dục (lưu loát đọc), Khoa học môi trường (hiệu chuẩn mạng cấp nước bằng GA), Quy hoạch đô thị (chỉ số xe đạp IMCiclo), Vật liệu xây dựng (ổn định đất sét bằng bột thủy tinh), Vận tải công cộng (lập lịch tổ lái bằng GA), Năng lượng (dự báo PV bằng Recurrence Plot + 2D-CNN, quản lý điện hộ gia đình đa tác tử), Robot & Điều khiển bằng giọng nói (SCARA + YOLOv12, kích hoạt cổng song song 378H).
- **Chưa phủ & lý do**: Luận án CAPES/BDTD và kho Redalyc trực tiếp chưa truy vấn sâu vì đã đủ số dòng đa ngành qua SciELO/Crossref trong khung thời gian 50 phút; mảng dược lý/nông nghiệp nhiệt đới bản địa chưa đi sâu.

## 2. Tiếng Pháp (`fr`)
- **Số dòng**: 11 dòng (`e3-012` đến `e3-022`).
- **Kênh đã dùng**: HAL API (`api.archives-ouvertes.fr` — bài báo tạp chí `ART` và luận án `tel-*`), Érudit (qua Crossref prefix `10.7202`), `theses.fr` API (`theses.fr/api/v1/theses/recherche/`).
- **Kênh thất bại**: Không có kênh chặn; một số truy vấn HAL ban đầu lỗi cú pháp `fq` chứa khoảng trắng/dấu ngoặc đã được sửa ngay. Persée chưa cần mở riêng do HAL + Érudit đã phủ rộng từ 1982 đến 2024.
- **Lĩnh vực & phân nhánh đã phủ**: Khoa học máy tính (giao diện não-máy tính EEG FuRIA), Toán học ứng dụng (thuật toán dấu phẩy động bù sai số, mô hình rút gọn POD-ISAT + Parareal), Kỹ thuật (hiệu chuẩn tự động Camera-IMU-LiDAR), Y học (sàng lọc thử nghiệm lâm sàng ung thư bằng text-mining, chỉ dấu sinh học LSN cho xơ gan/tăng áp tĩnh mạch cửa, cảnh báo liều xạ trị thích ứng), Nông nghiệp (mô hình dòng nitơ phân lỏng STAL), Vật lý ứng dụng (ngoại suy t→0 cho phương pháp flash khuếch tán nhiệt), Khoa học xã hội/Giáo dục & Địa tin học (công cụ tự điều chỉnh chính tả di động MultiNumériC, làm sạch dữ liệu GPS+khảo sát Mobi'Kids).
- **Chưa phủ & lý do**: Kinh tế học định lượng và NLP tiếng Pháp thuần túy (do ưu tiên cân bằng lĩnh vực với Y học, Toán, Nông nghiệp và Kỹ thuật).

## 3. Tiếng Đức (`de`)
- **Số dòng**: 10 dòng (`e3-023` đến `e3-032`).
- **Kênh đã dùng**: Fraunhofer Publica REST API (`publica-rest.fraunhofer.de`), OpenAIRE API (`api.openaire.eu`), DataCite API (`api.datacite.org`) cho kho luận án đại học Đức (OPUS Univ. Stuttgart, Univ. Marburg, DuEPublico Univ. Duisburg-Essen).
- **Kênh thất bại**:
  - `gepris.dfg.de`: `curl` GET trả về nội dung rỗng (`LEN: 0`), tìm kiếm web bị hạn chế do giao diện động không lập chỉ mục đầy đủ.
  - `services.dnb.de/sru/dnb`: truy vấn SRU `tit=Prototyp AND tit=Verfahren` trả về 0 bản ghi (bộ từ khóa tiêu đề quá hẹp), chuyển sang OpenAIRE + DataCite + Fraunhofer Publica cho kết quả tốt hơn nhiều.
- **Lĩnh vực & phân nhánh đã phủ**: Vật liệu (tái chế composite sợi thủy tinh MAI RIGATONI, tối ưu mỏi in 3D kim loại LPBF), Năng lượng (tổn thất hiệu ứng wake & tiếng ồn điện gió), Nông nghiệp (nguyên mẫu quang học đánh giá bệnh ngũ cốc Boniturfächer), Kỹ thuật (thông gió thu hồi nhiệt mặt tiền, robot khử nhiễm hạt nhân ROBBE, quy trình xác thực cảm biến công nghiệp Tribok), Khoa học máy tính (trực quan hóa lỗi đàn piano thời gian thực), Y học (phân đoạn mạch máu & đặt stent ảo), Khoa học môi trường (phân tích phổ + hóa trắc vi nhựa biển).
- **Chưa phủ & lý do**: Dự án kết thúc trên DFG GEPRIS (lỗi truy cập trực tiếp); mảng y tế số/tâm lý học tiếng Đức mới có 1 đại diện hình ảnh y khoa.

## 4. Tiếng Nga (`ru`)
- **Số dòng**: 10 dòng (`e3-033` đến `e3-042`).
- **Kênh đã dùng**: Crossref API (truy vấn tóm tắt đầy đủ tiếng Nga từ các tạp chí Nga như *V mire nauchnykh otkrytiy*, *University Proceedings Volga Region*, *Vestnik VGU*, *Ekonomika. Informatika*, *Elektrosvyaz*, *Problemy Agrokhimii i Ekologii*, *Mir Peremen*), tìm kiếm web `cyberleninka.ru` và `rscf.ru` (RSF) để rà soát xu hướng.
- **Kênh thất bại**:
  - `cyberleninka.ru`: cả POST `/api/search` và GET trực tiếp bài viết đều bị treo/timeout (không phản hồi từ môi trường hiện tại).
  - `elibrary.ru`: không dùng do yêu cầu đăng nhập/chống bot.
- **Lĩnh vực & phân nhánh đã phủ**: Y học (cây phân loại CHAID nhận diện vi khuẩn lao trên 177.393 đối tượng kính hiển vi, luật mờ lai chẩn đoán bệnh nghề nghiệp lái tàu), Năng lượng (dự báo sự cố hồ quang máy phát bằng lý thuyết thảm họa Arnold A1 giảm 200 phút phát hiện), Nông nghiệp (phức axit amin giảm độc kim loại nặng trên lúa mì tăng 44–53% khối lượng hạt), Khoa học máy tính (tính toán bể chứa ESN cho thiết bị biên, thị giác robot bất biến xoay nhẹ, phân đoạn mẫu nhị phân nhanh), Kỹ thuật (dự báo kênh vô tuyến 4G/5G bằng LSTM, nhận diện nguy cơ chuyển làn radar), Khoa học môi trường (khử mặn đóng băng liên tục có làm mát thụ động).
- **Chưa phủ & lý do**: Báo cáo nghiệm thu chi tiết của quỹ RSF/RFBR (chỉ thấy tóm tắt qua tìm kiếm web, chưa có DOI/số liệu n đầy đủ nên ưu tiên bài báo có DOI + tóm tắt định lượng trên Crossref).

---

## Đánh giá bão hòa (Saturation note)
Trong **10 dòng cuối cùng** (`e3-033` đến `e3-042`, nhóm tiếng Nga):
- **7 / 10 dòng** là dạng cơ hội thực sự mới so với 32 dòng trước: cây CHAID siêu nhẹ cho kính hiển vi lao (`e3-033`), lý thuyết thảm họa Arnold A1 cho sự cố nhiệt máy phát điện (`e3-034`), luật mờ lai y học nghề nghiệp đường sắt (`e3-035`), chelat axit amin khử độc kim loại nặng nông nghiệp (`e3-036`), tinh chỉnh khởi tạo Echo State Network cho thiết bị biên (`e3-037`), nhận diện đường viền bất biến xoay không cần deep learning (`e3-038`), khử mặn đóng băng liên tục làm mát thụ động (`e3-042`).
- **3 / 10 dòng** lặp lại mẫu đã có ở ngôn ngữ khác: ADAS radar chuyển làn (`e3-039`, `AB`), dự báo chuỗi thời gian LSTM cho viễn thông (`e3-040`), và đối khớp mẫu nhị phân nhỏ (`e3-041`).
- **Kết luận dừng**: Đã vượt toàn bộ mục tiêu (42 ≥ 35 dòng, mỗi nhóm ngôn ngữ ≥ 10 dòng, 100% `XM`, 85.7% thực hành ≤ M3, 12 lĩnh vực OpenAlex cân bằng không ngành nào > 19%), đạt độ đa dạng mẫu cao trước khi hết khung thời gian 50 phút.

---

## Failures
- `search.scielo.org`: trả về trang chống bot Bunny Shield (`/.bunny-shield/assets/shield-challenge.js`) — dừng truy cập trực tiếp, thay bằng Crossref prefix `10.1590`.
- `pesquisa.bvsalud.org` (LILACS/BVS): trả về trang chống bot Bunny Shield — dừng truy cập trực tiếp.
- `api.openalex.org`: trả về HTTP JSON `Rate limit exceeded` cho truy vấn ẩn danh — thay bằng Crossref, HAL, Fraunhofer Publica, OpenAIRE và DataCite.
- `gepris.dfg.de`: `curl` GET trả về 0 byte (`LEN: 0`) — thay bằng Fraunhofer Publica và OpenAIRE/DataCite.
- `cyberleninka.ru`: `curl` bị timeout/treo kết nối — thay bằng Crossref cho tạp chí khoa học Nga.
- **Bảo mật / Prompt injection**: Không phát hiện chỉ thị đáng ngờ hay nội dung prompt injection nào trong các trang/API đã thu thập.
