# Production Status

Nguồn duy nhất cho trạng thái sản xuất video minh họa (An và Linh). Cập nhật: 2026-12-03 13:35 ICT.
Hạn nộp: 2026-12-05 05:00 giờ VN (không gia hạn).

## Quy trình hiện hành (owner, 2026-12-03)

Bỏ cổng duyệt từng asset. Codex tạo trước nhân vật, keyframe, video preview. Owner xem trực quan sau và có quyền yêu cầu đổi mọi thứ. Kiro viết prompt, giao việc, review và yêu cầu sửa. Không paid API, không Antigravity Gemini API key. Demo sản phẩm và phần Kiro do Owner tự quay (placeholder).
Giới hạn của repo (`AGENTS.md`): tối đa 2 agent headless cùng lúc, mỗi lần chạy khoảng 10 phút, khởi chạy qua `$ORCA_CLI_COMMAND`, không commit, không đọc `~/.codex`, `~/.kiro`.

## Vị trí

| Thứ | Đường dẫn |
|---|---|
| Tài liệu đạo diễn | `docs/video/production/` |
| Project Remotion mới (không đụng project cũ) | `video/kiroween-film/` |
| Prompt đã mở rộng | `video/kiroween-film/prompts/` |
| Ảnh nhân vật | `video/kiroween-film/public/assets/characters/` |
| Project Remotion cũ, có thay đổi chưa commit | `video/vocal-joystick-demo/` (không sửa) |

ShieldNet: thư mục `video-production/` tạo nhầm đã xóa sau khi diff xác nhận bản sao giống hệt.

## Xung đột cần Owner quyết định

Repo đã có kịch bản khác hướng: `docs/video/SCRIPT.md` (đã qua tranh luận, 2:00 đến 2:08, không hoạt họa, S1 là thao tác chuột thật, không giọng dẫn) và `docs/video/debate/FACTS.md` (F1 đến F10).
Chỉ thị hiện tại của Owner là phim hoạt họa An và Linh. Hai hướng không loại trừ nhau, nhưng không thể cùng là bản nộp.

| Điểm | Script có sẵn | Hướng hoạt họa |
|---|---|---|
| Mở đầu | Thao tác chuột thật, 14 giây | Cold open 4 giây từ demo thật rồi cảnh Linh vẽ |
| Con người | Owner nói trực tiếp | Nhân vật hư cấu An và Linh |
| Giọng | Không có, chỉ chữ | AI TTS tiếng Anh |
| Rủi ro | Ít "kể chuyện" hơn | Phải tuân F4 và F9: không ngụ ý người diễn có khuyết tật, không dùng hình thương hại, có caption hư cấu |

Tôi giữ nguyên các ràng buộc cứng của FACTS vào bản hoạt họa:

- Chữ `Developer demonstration — simulating hands-free use.` ở cảnh demo và thẻ cuối.
- Chỉ thao tác trong `docs/INTERACTION-FROZEN.md`. Cho phép nhắc giọng nói như tùy chọn, không dùng cụm `ah/ee/oo` của bản cũ.
- Demo là bản ghi thật liên tục, không con trỏ giả, không tăng tốc.
- Không dùng số liệu của giai đoạn voice-only.
- Quy tắc accessibility: caption ≥ 4,5:1 và cao ≥ 4% khung, ≤ 3 lần chớp mỗi giây, mọi âm thanh có nhãn chữ.

Quyết định mới để Owner chốt khi xem bản thử (D-13): bản nộp là hoạt họa hay là script có sẵn, hay ghép (cold open và S3 hoạt họa, phần còn lại theo script có sẵn).

## Cập nhật thông tin so với Gate 1

| Mục | Gate 1 | Hiện tại | Nguồn |
|---|---|---|---|
| Video dưới 3 phút, công khai trên YouTube, quay sản phẩm trên thiết bị mục tiêu | Unverified | Confirmed (theo repo) | `kiroween-research/competition/rules.md` §4 |
| Sản phẩm hỗ trợ giọng nói | Unknown | Có, tùy chọn (từ như "chốt", "hủy") | `docs/INTERACTION-FROZEN.md` |
| Vocal Joystick: engine C++ gắn với Windows XP, chưa có bản duy trì | Unverified | Theo `product.md`. Tôi chưa tự kiểm lại nguồn bên ngoài. Dùng nguyên câu của repo, không diễn giải thêm | `.kiro/steering/product.md` |
| Dòng thời gian "Vocal Joystick 2005, VoiceDraw 2007" | Confirmed | Giữ nguyên | `CLAIM-EVIDENCE.md` |
| Reference *Being Human Is* | Chưa xem | Đã xem ba ảnh Owner gửi | `ART-DIRECTION.md` |

## Việc đang chạy

| Worker | Việc | Đầu ra | Trạng thái |
|---|---|---|---|
| W1 | An: 3 model sheet (A1, A2, A3) | `public/assets/characters/an-A*-v1.png`, `docs/W1-report.md` | Đang chạy (kiểm tra khả năng tạo ảnh) |
| W2 | Linh: 3 model sheet (L1, L2, L3) | `public/assets/characters/linh-L*-v1.png`, `docs/W2-report.md` | Đang chạy |

## Bước kế tiếp (dự kiến)

1. Kiro review ảnh theo checklist trong `IMAGE-PROMPTS.md`, chọn cặp đề xuất, yêu cầu sửa nếu cần.
2. W3: dựng khung Remotion `video/kiroween-film/` với typography giấy, motif con trỏ, thẻ S4 đến S6, S9, placeholder S0, S7, S8 (không phụ thuộc ảnh).
3. W4: style frame K02, K03, K05 với ảnh nhân vật đã chọn làm tham chiếu (sau khi kiểm tra Codex có nhận ảnh tham chiếu không).
4. Animatic 720p đầu tiên để Owner xem.
5. TTS: Kokoro local cần Owner đồng ý cài (D-09).

## Quyết định còn mở

D-01 (A hay B-lite), D-05 (câu về đầu và mắt), D-09 (cài Kokoro), D-12 (điều kiện project mới, yêu cầu video), D-13 (xung đột script). Chi tiết D-01 đến D-12 xem `CREATIVE-BRIEF.md` mục 3 đến 10 và bản cũ trong lịch sử của file này. Không có gì ở trạng thái APPROVED.
