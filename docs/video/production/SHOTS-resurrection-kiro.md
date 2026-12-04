# Shots: Resurrection intro (S4 đến S6) và Built with Kiro (S8)

Trạng thái: PROPOSED, đang dựng bản thử (owner 2026-12-03: làm cinematic có chuyển động, dạng image-based, cho phần giới thiệu Resurrection và phần Kiro).
Timeline gốc: `SCRIPT.md`. Hai composition này độc lập với phần An và Linh.

Nguyên tắc: tấm ảnh nền do AI tạo (không chữ) + lớp "giấy" dựng bằng code (chữ, thẻ, con trỏ, đổ bóng) + chuyển động máy. Mọi chữ và số do Remotion vẽ, không để mô hình tạo ảnh viết chữ.
Lớp code không được vẽ nhân vật người. Hình học đơn giản cho thẻ giấy, mây, con trỏ là được.

## Composition 1: `Resurrection` (29 giây, 1920×1080, 30 fps)

| Đoạn | Giây | Nền | Lớp code | Chuyển động | Vì sao có |
|---|---|---|---|---|---|
| R-A (S4) | 0 đến 7 | P01 đêm giấy | Ô tìm kiếm giấy có con trỏ teal chớp, ba cụm gõ lần lượt, dòng kết quả, thẻ *Kiroween 2026 · Resurrection*, caption *Re-created search* | Push-in 4% chậm. Ô tìm kiếm trượt vào, chữ *without using my hands?* ở tâm phải bay tới vị trí ô tìm kiếm (graphic match từ câu hỏi của An) | Nối câu hỏi với dự án |
| R-B1 (S5) | 7 đến 14 | P02 lưu trữ | Tấm giấy lớn *2005 · VOCAL JOYSTICK · University of Washington*. Con trỏ xám đứng im bên cạnh | Dòng kết quả mở rộng thành tấm giấy (cùng hình chữ nhật). Pan nhẹ sang phải | Gốc lịch sử |
| R-B2 (S5) | 14 đến 21 | P03 vẽ | Cùng bố cục, số 2005 đổi thành 2007, tên đổi thành *VOICEDRAW*. Dòng nhỏ *Voice-based drawing* | Match cut: số năm lật như tờ lịch giấy. Con trỏ xám giữ nguyên vị trí | Ý tưởng chuyển sang vẽ |
| R-C (S6) | 21 đến 29 | P04 web hiện đại | Con trỏ xám đổi sang teal #17C7BB rồi cyan #2ED3E8, di chuyển, để lại vệt. Tên *VOCAL JOYSTICK WEB* dựng bằng chữ giấy. Dòng *Head. Eyes. Create.* | Nền chuyển từ navy sang off white trong 12 khung. Con trỏ kết thúc ở giữa màn hình (khớp T9 sang demo) | Khoảnh khắc hồi sinh |

Caption tiếng Anh (khớp lời dẫn trong `SCRIPT.md`):

- R-A: `Kiroween gave me a chance to explore that question. So I started looking.`
- R-B: `The idea wasn't new. Researchers had explored it two decades ago. In 2005, the Vocal Joystick moved a cursor with the voice. In 2007, VoiceDraw let people draw using voice alone.`
- R-C: `What if we reimagined it for the modern web? Same idea. New signals: your head, and your eyes.` (D-05 chờ Owner xác nhận, giữ ở dạng prop dễ thay)

Nhãn âm thanh (accessibility): `[keyboard clicks]`, `[page turn]`, `[tone rises]`. Chưa có audio thật, các nhãn hiển thị nhỏ ở góc dưới.

## Composition 2: `BuiltWithKiro` (28 giây)

Phần này Owner sẽ tự nói. Khối này là nền hình ảnh và bằng chứng thật, không có lời dẫn AI.

| Đoạn | Giây | Nền | Lớp code | Chuyển động |
|---|---|---|---|---|
| K-A | 0 đến 5 | K1 bản vẽ giấy | Tiêu đề *BUILT WITH KIRO*. Sáu tab giấy: Problem, Requirement, Task, Implementation, Test, Evidence | Push-in. Tab lần lượt sáng lên theo thứ tự |
| K-B | 5 đến 12 | K1 | Tab Requirement: trích nguyên văn từ `.kiro/specs/vocal-joystick/requirements.md` (Requirement 9: User Story + 3 tiêu chí đầu). Tab Task: dòng task thật có `_Requirements: R9…_` từ `tasks.md` | Camera di chuyển dọc theo chuỗi tab. Chữ trích hiện theo dòng, không gõ giả |
| K-C | 12 đến 19 | K2 xưởng | Số thật đọc từ repo lúc build: số agent trong `.kiro/agents/`, số hook, số dòng `kiro-ledger.jsonl`, số file trong `docs/evidence/gates/`, kèm ngày giờ đọc | Số đếm tăng từ 0 đến giá trị thật (hoạt hình đếm, giá trị cuối là giá trị thật) |
| K-D | 19 đến 25 | K3 cổng | Verdict thật của một file gate (trường `verdict`, in đúng như trong file, kể cả NOT_READY nếu đó là giá trị thật) và tên file | Push-in vào tem. Không tô màu xanh cho NOT_READY |
| K-E | 25 đến 28 | K3 | Dòng kết: *Spec → task → gate. Every verdict is a file.* và đường dẫn các file bằng chứng | Fade |

Tab Problem, Implementation, Test chưa có dữ liệu thật trong file: hiển thị khung với `[OWNER STORY]` (placeholder rõ ràng, Owner điền khi quay). Không bịa nội dung.

Quy tắc bằng chứng (từ `docs/video/debate/FACTS.md` và `.kiro/steering/evidence.md`):

- Mọi số đọc từ file thật bằng script `scripts/extract-evidence.mjs`, ghi `evidence.json` có `generatedAt`. Composition chỉ đọc `evidence.json`.
- Không viết READY nếu file gate không nói READY.
- Không nói số liệu pha voice-only (99.3 %, 10 vs 3, 93.6 %, 98.6 %).
- Không nói Kiro đã làm điều gì mà file không chứng minh.

## Danh sách ảnh nền (7 ảnh, không chữ, 16:9)

| ID | Dùng ở | Nội dung |
|---|---|---|
| P01 | R-A | Đêm giấy: nền navy có vân giấy, trăng lưỡi liềm bằng giấy beige, vài đám mây giấy, đồi giấy nhiều lớp coral và teal ở dưới, một bia đá bằng giấy nhỏ có mầm cây teal mọc lên. Nửa trên trống cho chữ |
| P02 | R-B1 | Bàn tài liệu nhìn từ trên: giấy beige, vài tờ giấy xếp chồng, sóng âm bằng dải giấy teal uốn lượn, một mũi tên con trỏ bằng giấy xám, không có chữ trên tờ nào |
| P03 | R-B2 | Cùng bố cục P02, thêm một dải giấy coral uốn thành nét cọ ở giữa |
| P04 | R-C | Nền off white sáng, hình đầu nhìn nghiêng bằng giấy teal rất tối giản (không chi tiết khuôn mặt thật) với hai hình mắt đơn giản, vệt cyan, nhiều khoảng trống |
| K1 | K-A, K-B | Bàn vẽ kỹ thuật bằng giấy: lưới xanh nhạt, các tờ giấy bản vẽ xếp lớp, thước, compa giấy, không chữ |
| K2 | K-C | Xưởng giấy nhìn rộng: nhiều bàn làm việc nhỏ bằng giấy, những hình người rất nhỏ và đơn giản đứng ở các trạm (không có nhân vật An, Linh), băng chuyền giấy |
| K3 | K-D, K-E | Cánh cổng giấy lớn có hai cột, một con dấu tròn giấy ở giữa (không chữ), ánh sáng đi qua khe hở |
