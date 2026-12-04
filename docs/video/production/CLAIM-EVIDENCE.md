# Claim và Evidence

Cập nhật: 2026-12-03. Chỉ claim ở mức **Confirmed** mới được dùng trong lời dẫn và chữ trên màn hình.

| ID | Claim | Nhãn | Nguồn / ghi chú | Dùng trong video |
|---|---|---|---|---|
| C1 | Vocal Joystick là giao diện dùng giọng nói để điều khiển con trỏ liên tục cho người bị khuyết tật vận động, bằng các tham số như chất nguyên âm, độ lớn và cao độ | Confirmed | [ASSETS 2006, UW](https://people.ece.uw.edu/bilmes/p/mypubs/harada2006-eval.pdf); [ACL Anthology H05-1125](https://aclweb.org/anthology/H05-1125.pdf); [UW tech report UWEETR-2005-0007](https://vannevar.ece.uw.edu/techsite/papers/refer/UWEETR-2005-0007.html) | Có, S5 |
| C2 | Bài báo đầu về Vocal Joystick xuất hiện năm 2005 | Confirmed | ACL Anthology ID H05-1125 và mã tech report 2005-0007. Tên hội nghị (HLT/EMNLP 2005) suy từ mã ACL H05, cần kiểm lại nếu in lên màn hình | Có, S5 (chỉ ghi năm) |
| C3 | VoiceDraw: UW, Harada, Wobbrock, Landay. Vẽ bằng giọng nói. Dành cho người không dùng được tay. ASSETS 2007 | Confirmed | [ACM DOI 10.1145/1296843.1296850](https://dl.acm.org/doi/10.1145/1296843.1296850); [bản PDF UW](https://faculty.washington.edu/wobbrock/pubs/assets-07.03.pdf) | Có, S5 |
| C4 | Từ 2005 đến 2026 là hai thập kỷ | Confirmed | 21 năm | Có, S5 ("two decades ago") |
| C5 | Vocal Joystick bị bỏ quên, không còn được duy trì, hoặc không có giải pháp tương tự khác | **Unverified** | Chưa có bằng chứng | **Không dùng** |
| C6 | Sản phẩm này là "tái sinh" trực tiếp của mã nguồn Vocal Joystick hoặc VoiceDraw | Unknown | Chưa có thông tin | **Không dùng.** Chỉ nói "reimagined" ở mức ý tưởng |
| C7 | Kiroween 2026 có các category Resurrection, Frankenstein, Skeleton Crew, Costume Contest | Confirmed (thứ cấp) | [bài dev.to](https://dev.to/leethone/kiroween-2026-frankenmcp-stitches-mcp-servers-into-one-monster-h5a) | Có: chỉ ghi "Resurrection" |
| C8 | Định nghĩa chính thức của category Resurrection | Unverified | Trang rules trả 403. Owner mở trang xác nhận | Không diễn giải định nghĩa |
| C9 | Hạn nộp: 4/12/2026 14:00 PT | Confirmed | [Devpost rules](https://kiroween.devpost.com/rules) (snippet) | Nội bộ |
| C10 | Chỉ nhận project mới, build trong 30/10 đến 4/12/2026 | Confirmed | [Devpost](https://kiroween.devpost.com/) (snippet) | Nội bộ. Owner kiểm ngày bắt đầu project |
| C11 | Video ≤ 3 phút theo quy định Kiroween | Unverified | Chỉ có nguồn thứ cấp | Giữ dưới 3:00 làm mặc định an toàn |
| C12 | Sản phẩm điều khiển con trỏ bằng đầu | User-reported | Directive của Owner | Có, S6 và S7. Owner xác nhận ở demo |
| C13 | Mắt phải xác nhận, mắt trái hoàn tác | User-reported | Directive v1 | Chỉ dùng nếu xuất hiện trong demo thật |
| C14 | Sản phẩm vẽ đường, hình tròn, chọn màu, tô màu | User-reported | Directive v1 | Như trên |
| C15 | Sản phẩm hỗ trợ điều khiển bằng giọng nói | **Unknown** | Directive v1 ghi "nếu thực sự hỗ trợ" | **Không nhắc** nếu chưa xác nhận |
| C16 | An và Linh là nhân vật hư cấu | Confirmed | Owner | Caption cuối video |
| C17 | Người dùng thật đã dùng thành công sản phẩm | Không có | Không có thử nghiệm người dùng | **Không dùng** |
| C18 | Kokoro-82M có license Apache 2.0, chạy được trên CPU | Confirmed (thứ cấp) | [HF README](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/README.md). Cần đọc lại LICENSE trong repo khi cài | Gate 4 |
| C19 | ElevenLabs gói free: không dùng thương mại, bắt buộc ghi nguồn | Confirmed (thứ cấp) | [Help center](https://help.elevenlabs.io/hc/en-us/articles/13313564601361-Can-I-publish-the-content-I-generate-on-the-platform) | Không dùng gói free cho bài thi có giải thưởng |
| C20 | Nội dung video tham chiếu *Being Human Is* | **Unverified** | Không lấy được nội dung YouTube | Chờ Owner gửi ảnh |

## Quy tắc áp dụng

- Không đưa C5, C6, C15, C17 vào lời dẫn hay chữ.
- Cảnh tái hiện (S4) có caption *Re-created search*.
- Nhân vật hư cấu có caption cuối video và mô tả Devpost.
- Hình ảnh từ bài báo UW: mặc định dựng lại bằng typography và minh họa riêng, chỉ trích tiêu đề và cụm ngắn kèm nguồn. Chưa xác minh quyền tái sử dụng hình trong bài (D-10).
- Nhạc, giọng AI và SFX: ghi license vào `ASSET-MANIFEST.md` trước khi dùng (tạo ở Gate 4).
