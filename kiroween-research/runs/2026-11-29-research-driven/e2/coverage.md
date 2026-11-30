# e2 Coverage — Nghiên cứu tiếng Việt và Đông Nam Á (P1c)

Ngày: 2026-11-29 · Tổng 40 dòng · XM 16/40 (40%) · practice ≤ M3: 32/40 (80%) · Không field nào vượt 30% (lớn nhất: Agricultural and Biological Sciences 7, Pharmacology 7 = 17,5%).

## Theo ngôn ngữ / nguồn

| Ngôn ngữ / nguồn | Dòng | XM | Kênh đã dùng | Kênh lỗi |
|---|---|---|---|---|
| vi — tiếng Việt | 27 (E2-001…027) | 13 | VJOL (Dược học, Sao Đỏ, TN&MT, TNU, Hòa Bình), Tạp chí ĐH Cần Thơ (ctujsvn + DOAJ), Tạp chí Y Dược Huế, Tạp chí Y học VN (qua mirror vnras.com), VNU J. Earth & Env. / Comp. Sci. (VLSP), TNU JST, HCMUS (báo cáo viện), báo ngành NN&MT, VOV | jst.tnu.edu.vn (trang trả 159 byte — chặn bot), doaj.org (trang chỉ JS, không đọc được abstract), chưa tra được CSDL đề tài nghiệm thu của Bộ KH&CN / NAFOSTED trực tiếp |
| th — Thái | 3 | 1 | PMC (thử nghiệm y học cổ truyền Thái), medRxiv, arXiv/NSTDA; ThaiJO chỉ qua search | ThaiJO: tìm kiếm tiếng Thái trả về kết quả nhiễu (mô hình học tập địa phương), không có số liệu; medRxiv PDF trả HTML chặn |
| id — Indonesia | 6 | 1 | UGM journals (IJCCS, JPS), NHESS (chương trình UGM), MDPI, UGM ETD, Neliti/Kemenkes | Garuda: không có hit trực tiếp; Neliti PDF bị chặn (403/HTML); MDPI htm trả trang ngắn |
| ms — Mã Lai (Jawi) | 1 | 1 | NUS DH2025 PDF | MyJurnal/UM knova chưa mở |
| fil — Philippines | 3 | 1 | ACL Anthology (SIGUL 2024), Philippine Journal of Science (search), AGRIS | trang PJS trả 95 byte (chặn bot) |
| patent | 0 dòng tác phẩm | – | Chỉ một dòng bối cảnh (E2-027) về tỷ lệ thương mại hóa sáng chế VN ~0,1% | Không tra được IP Việt Nam (iplib.noip.gov.vn) trong thời gian cho phép |

## Theo field (OpenAlex)

| Field | Dòng | Tiểu mảng đã phủ | Chưa phủ / lý do |
|---|---|---|---|
| Medicine | 5 | Thang điểm sàng lọc (ĐTĐ, COPD, tự kỷ, Centor), dự báo SXH theo khí hậu | Luận án tiến sĩ y khoa, phục hồi chức năng, y học cổ truyền lâm sàng VN (hết giờ) |
| Pharmacology, Toxicology and Pharmaceutics | 7 | Bài thuốc dân gian/dân tộc thiểu số (ý dĩ, chuối hột–củ ráy, Dao, A. tonkinensis), Prasaplai, Andrographis, Jamu | Thử nghiệm lâm sàng thuốc YHCT VN có đối chứng — không tìm thấy trong vòng này |
| Arts and Humanities | 6 | Hán Nôm OCR/dataset, Nôm hải ngoại, Jawi, Baybayin, Aksara Jawa | Chữ Thái cổ, chữ Chăm, Lontara (Bugis) — chưa tìm |
| Computer Science | 4 | ASR (VLSP), ngôn ngữ ký hiệu VN, TTS phương ngữ, corpus tiếng Philippines | Các shared task VLSP khác (NER, MT, TTS), NLP tiếng Thái/Indonesia |
| Environmental Science | 4 | Dự báo mặn (ML, chuỗi khoảng, MIKE-11), lũ quét cấp huyện | Sạt lở VN chi tiết, chất lượng không khí |
| Engineering | 2 | Cảm biến mặn IoT, cảnh báo lũ IoT Indonesia | – |
| Agricultural and Biological Sciences | 7 | AWD + phát thải, bệnh lúa (YOLO, LINE bot Thái), chế phẩm sinh học, bẫy đèn rầy nâu, MODIS, lúa–tôm | Thủy sản, chăn nuôi, giống cây |
| Earth and Planetary Sciences | 4 | LEWS sạt lở Indonesia (ISO 22327), Pranata Mangsa ×2, dự báo thời tiết dân gian Tawi-Tawi | Tri thức thời tiết dân gian Việt Nam (ca dao dự báo) — chưa tìm |
| Social Sciences | 1 | Bối cảnh thương mại hóa sáng chế VN | Giáo dục: tìm kiếm thực nghiệm sư phạm có effect size không trả kết quả dùng được → **không có dòng giáo dục**, lý do: kết quả search chỉ là hướng dẫn/tổng quan, hết thời gian |

## Nhận xét về khoảng trống research→practice (quan sát, không xếp hạng)

- Mẫu lặp lại rõ nhất ở VN: **công cụ dạng giấy/mô hình đã được kiểm chứng ở n nhỏ, không bao giờ thành ứng dụng** (thang điểm sàng lọc, dự báo mặn, dự báo SXH). Lý do thường là INST/UX, không phải kỹ thuật.
- Mẫu thứ hai: **chữ viết cổ (Nôm, Jawi, Baybayin, Aksara Jawa)** — có dataset/mô hình, công cụ đã có cho Nôm (Kim Hán Nôm, M4) nhưng các chữ khác vẫn ở M1–M3.
- Mẫu thứ ba: **tri thức truyền thống** (bài thuốc dân tộc, lịch Pranata Mangsa, thời tiết dân gian) — bằng chứng yếu (M0–M1, SE/NR); cần thận trọng.
- Bẫy đèn rầy nâu (E2-024): hạ tầng dữ liệu đã có (>300 bẫy) nhưng nông dân ít dùng — đúng kiểu gap "UX+INST".

## Saturation note

Trong 10 dòng cuối (E2-031…040): khoảng 3 loại cơ hội mới thật sự (corpus giọng nói đa ngôn ngữ Philippines, LEWS theo chuẩn ISO, tri thức thời tiết dân gian của ngư dân); 7 dòng còn lại lặp lại các mẫu đã có (OCR chữ cổ, kiểm chứng lịch/tri thức truyền thống, cảnh báo lũ IoT, bot chẩn đoán bệnh lúa). → Bão hòa ở mức mẫu cho các mảng đã phủ; các mảng chưa phủ (giáo dục, chữ Chăm/Thái cổ, sáng chế VN) có thể còn khác biệt.

## Nhãn và độ tin cậy

- XM chỉ gán khi đã mở trang/PDF chính và thấy con số. Một số dòng XM có thêm con số từ snippet, ghi rõ "(snippet)" trong ô.
- E2-008, E2-011, E2-019 không có URL đã mở; ghi venue theo snippet. E2-030 URL trả 403.
- Không có tiêu đề/DOI nào được bịa; tiêu đề dịch trong ngoặc vuông là do e2 dịch.

## Failures

- Không gặp chỉ dẫn (prompt injection) nào trong nội dung tải về.
- Bot bị chặn / trang rỗng: jst.tnu.edu.vn, philjournalsci.dost.gov.ph, medrxiv.org (PDF), media.neliti.com, doaj.org (render JS), mdpi.com (htm).
- Không đạt: chưa phủ kênh sáng chế (patent) bằng dòng tác phẩm cụ thể; chưa tra trực tiếp NAFOSTED/đề tài nghiệm thu; không có dòng giáo dục.
- Thời gian: dừng ở khoảng 45 phút theo time box 50 phút.
