# e4 — coverage (P1c)

Ngày truy cập: 2026-11-29. Không đọc thư mục worker khác. Không có shell; chỉ web search và web fetch.

## Tổng

- 35 dòng: 15 bằng sáng chế hết hạn, 20 báo cáo hoặc luận văn (trong đó 2 luận văn).
- Nhãn XM: 35/35 (mở trang patent, bản ghi OSTI/NTRS/NIST/JRC, hoặc trang luận văn có số hoặc nêu rõ là không có số).
- Practice ≤ M3: 25/35 (khoảng 71%). 10 dòng M4, hầu hết là `AB` vì đã có sản phẩm tiếng Anh cùng chức năng (găng VR, Stirling tự do, bánh đà lưới, mũi điện tử, cảm biến H2).
- Không lĩnh vực nào quá 30% (trần 10 dòng). Engineering cao nhất: 8/35.

## Theo nguồn

| Nguồn | Dòng | Kênh đã dùng | Ghi chú |
|---|---|---|---|
| patent · Google Patents | 15 (e4-001–015) | Tìm "Expired" / "Abandoned", rồi mở trang patent | Trạng thái, số, chủ sở hữu, năm ưu tiên lấy từ trang. M3 chỉ khi trang nói đã chế tạo và thử (chỉ US4249249). |
| grey · OSTI | 14 | API `osti.gov/api/v1/records` và trang biblio | Flywheel, OTEC, HDR, SMES, Al-air, MSRE, bơm nhiệt, H2 quang sợi, CO2, Nevada Solar One. |
| grey · NTRS | 1 (e4-021) | Trang citation JSON 19910012840 | PDF NTRS trả content-type không đọc được. |
| grey · NIST | 1 (e4-022) | Trang tin NIST 2008 | Số 16 lò, 8 màng, khoảng 5600 cảm biến ảo. Không mở được PDF Analytical Chemistry. |
| grey · thesis | 2 | MIT dspace + trang nhóm; Michigan Tech Digital Commons | OATD không trả kết quả dùng được. |
| grey · DTIC | 1 (e4-025) | Bản mirror archive.org của ADA481701 | PDF apps.dtic.mil không mở dạng HTML. |
| grey · EU JRC | 1 (e4-028) | Handle JRC108451 | Workshop 2017, DOI 10.2760/214666. |

## Theo lĩnh vực (tên trường OpenAlex)

- Computer science: 6. Lưu trữ toàn ký, găng dữ liệu, ngoại vi bubble, da cảm biến ChainMail, nút NFC không pin.
- Engineering: 8. Cảm biến uốn quang, logic fluidic, ba sáng chế Stirling, truyền động bánh đà–ắc quy, MSRE, bơm nhiệt trên 250 °C.
- Materials science: 5. Gyricon, hai sáng chế bubble, hai rotor composite Oak Ridge.
- Physics: 4. Grating light valve, cửa sổ plasma, SMES 30 MJ, magsail.
- Chemistry: 6. Điện giải Al-air, chương trình metal-air LLNL, mũi điện tử NIST, workshop H2 của JRC, prototype H2 quang sợi.
- Environmental science: 3. OTEC-1, mô hình packing CO2, khử hydro tại Nevada Solar One.
- Geology: 2. Hai báo cáo Fenton Hill (thử dòng 1989 và vòng 60 kW).
- Medicine: 1. Khung xương Natick làm tăng VO2 (n=10).

Không có dòng Psychology, Biology, Economics, Mathematics. Các truy vấn patent và báo cáo lab trong vòng này không ra prototype thuộc các trường đó; không bịa cho đủ trường.

## Vùng chưa phủ và vì sao

- RAND: kết quả là bài chính sách và quản lý prototype vũ khí, không có số đo của một máy bị bỏ. Không đưa vào catalog.
- UK (Salter duck, Alvey): snippet có, PDF Edinburgh/ERA không fetch được (content-type PDF). Không ghi số 90% từ nguồn thứ cấp.
- Espacenet và USPTO Patent Center: không mở riêng; trạng thái lấy từ Google Patents.
- ProQuest: tường đăng nhập. OATD: truy vấn không ra luận văn prototype dùng được.
- MSRE: bản ghi ORNL-TM-3002 mở được nhưng trường mô tả trống, nên không có kW. Bản ghi than hoạt tính (osti 408664) bị 429.
- Ăng-ten bơm hơi NASA (NTRS 20210003481): trang citation không có tác giả và không có số đo. Bỏ.
- Cửa sổ plasma US5578831: trang quá dài khi tìm "torr"; không trích áp suất vì không thấy số trong phần đã đọc.

## Saturation

Mười dòng cuối (e4-026–035): khoảng 4 dòng lặp kiểu đã có (metal-air lần hai, Fenton Hill lần hai, cảm biến H2 lần hai, bánh đà lần ba nhưng là xe điện). Khoảng 6 dòng là kiểu khác: dự báo Al-air, workshop chứng nhận JRC, MSRE, review bơm nhiệt >250 °C, mô hình packing CO2, thử khử H2 trên nhà máy máng parabol. Dừng vì đủ chỉ tiêu, không phải vì bão hòa hoàn toàn.

## failures

- Google Patents đôi khi trả trang gần như rỗng (khoảng 113 byte), không có chữ "Expired": US6497942B2, US4318187A, US3469593A. Không dùng các số đó.
- PDF NTRS và nhiều PDF DTIC: tool từ chối `application/pdf`.
- OSTI biblio 408664: HTTP 429 Too Many Requests.
- Trang JRC108451 có banner mâu thuẫn ("chỉ thấy trong Commission" và "tài liệu công khai"). Coi là dữ liệu trang, không làm theo. Abstract công khai vẫn đọc được.
- Không thấy chỉ dẫn nhúng nào khác trong trang đã mở. Không chạy mã tải về. Không ghi ngoài `runs/2026-11-29-research-driven/e4/`.
