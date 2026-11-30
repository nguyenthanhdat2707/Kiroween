<!-- Codex gpt-6.2-sol, reasoning effort high, codex exec --sandbox read-only, prompt prompts/final-rerank.md, 29/11/2026, 122 s. Raw: final/rerank-codex-raw.txt -->

## 1. Bằng chứng thực nghiệm then chốt

- **Vocal Joystick — ĐÃ XÁC MINH, PASS có điều kiện.** Chromium đạt **93,6%** trên khung có tiếng và **91,1%** khi tính cả khung bị cổng loại, vượt ngưỡng **85%**. Độ trễ p95 trong trình duyệt ước tính **43 ms**, dưới ngưỡng **100 ms**. Thử nghiệm phát lại bản thu của 8 người nói với bộ âm chọn sau khi xem kết quả. Giọng người dùng qua micro laptop **chưa được thử**. [Báo cáo VJ, 29/11](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md)
- **Bliss — ĐÃ XÁC MINH, PASS.** Hai lượt LLM chấm mù cùng đạt **49/50 (98%)**, hơn tra mục đầu **50 điểm phần trăm** và hơn Lesk **38 điểm**, vượt cả hai ngưỡng đặt trước (**80%** và **+15 điểm**). Các câu được soạn để nghĩa rõ ràng, nên kết quả chỉ xác nhận khả năng chọn nghĩa trên tập thử. [Đối chứng Bliss, 29/11](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/bliss/COORDINATOR-LLM-STEP.md)
- **Web Whyline — ĐÃ XÁC MINH, Q1 PASS, Q2 FAIL.** Tracer đạt **5/5** (ngưỡng ≥4/5), **2 thao tác** (≤3), overhead trung vị tối đa **1,56×** (≤2×) và không báo sai ở hai ca đối chứng. Codex cũng đạt **5/5** chỉ từ mã và triệu chứng, trung vị **38,3 giây**. Tracer đạt **0/3** ngoài mẫu. [Báo cáo Whyline, 29/11](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/whyline/REPORT.md) · [Đối chứng Codex, 29/11](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/whyline/baseline/COORDINATOR-BASELINE.md)

## 2. Bảng xếp hạng cuối

**SUY LUẬN.** Điểm dự báo cho bản làm trong khoảng bốn ngày. Cổng chủ đề là đánh giá riêng. Điểm kỹ thuật giả định đội dùng Kiro thực chất và có hiện vật chứng minh. Năm tiêu chí vòng hai ngang trọng số. [Official Rules §4, §6, truy cập 29/11/2026](https://kiroween.devpost.com/rules)

| Hạng và bằng chứng | Cổng chủ đề | Tác động | Kỹ thuật, gồm Kiro | Thiết kế | Đổi mới | Trình bày | Tổng và độ tin cậy |
|---|---|---|---|---|---|---|---|
| 1. Vocal Joystick / VoiceDraw web · Spike | **Đạt** | **5** · Nhóm cần điều khiển rảnh tay còn hẹp | **8** · DSP chạy trong Chromium, có phép đo để Kiro tự động hóa | **7** · Hiệu chỉnh rồi vẽ ngay | **7** · Đưa điều khiển liên tục bằng nguyên âm lên web | **9** · Thấy nét vẽ đổi hướng theo tiếng | **36/50 · Trung bình** |
| 2. Bliss / WAI-Adapt · Spike | **Rủi ro** · Hồi sinh cơ chế web ít triển khai, Bliss vẫn được duy trì | **5** · Lợi ích đọc hiểu của người dùng AAC chưa đo | **7** · Kiro CLI đã chạy đối chứng mù, ID có thể kiểm theo registry | **6** · SVG đã render, giãn dòng đáng kể | **7** · Tự gán `adapt-symbol` theo ngữ cảnh | **7** · Hai nghĩa của cùng một từ cho hai ký hiệu | **32/50 · Trung bình** |
| 3. PLUMB/AudioGraf → Mermaid · Bàn giấy | **Đạt** | **7** · TADA xác nhận khó khăn khi khám phá sơ đồ | **6** · Có thể tái dùng parser và Olli | **6** · Duyệt theo cạnh hữu ích, âm báo có thể chồng tiếng đọc | **5** · Olli và TADA đã làm phần gần nhất | **6** · Có thể quay một tác vụ tìm đường | **30/50 · Thấp** |
| 4. EdgeWrite gamepad · Bàn giấy | **Rủi ro** · Bản Windows cũ vẫn được phát hành | **4** · Nhu cầu ở người dùng joystick thích ứng còn yếu | **6** · Gamepad API đủ cho thử nghiệm gõ | **5** · Phải học bộ nét | **5** · Chuyển cơ chế cũ sang tay cầm hiện đại | **7** · Có thể đua tốc độ với bàn phím lưới | **27/50 · Thấp** |
| 5. Web Whyline · Spike, dừng | **Đạt** | **4** · Agent giải đủ lỗi trên app thử | **6** · Tracer đo được overhead, hụt ngoài mẫu | **6** · Hai thao tác mở chuỗi bằng chứng | **4** · Lợi thế đo được nằm ở tốc độ và giao diện | **6** · Demo rõ nhưng bám lỗi đã biết | **26/50 · Trung bình** |
| 6. Classic Mac Type/Creator · Bàn giấy | **Đạt** | **5** · Ca sử dụng lưu trữ chuyên biệt | **5** · Có script tra mã, chưa thử trích xuất | **5** · Báo cáo nguồn gốc theo lô có đích rõ | **4** · Chưa phân biệt được với What the .SIT!? | **5** · Cần fixture cho thấy công cụ hiện tại bỏ sót gì | **24/50 · Thấp** |

## 3. Khuyến nghị

**Chọn Vocal Joystick / VoiceDraw trên web**, với điều kiện qua bài thử micro thật trước khi build. Người khó dùng tay và khó điều khiển con trỏ bằng đầu có thể vẽ bằng bốn nguyên âm tự chọn. Giữ một canvas và một bài thử chạm mục tiêu. **Con số demo cần chứng minh là ≥0,8 bit/giây** trong bài Fitts 2D chỉ dùng giọng. Đây là mục tiêu chưa đo. Phép mô phỏng ghép EdgeWrite chỉ phủ 22/26 chữ và chưa đo tốc độ gõ trên người. [Nghiên cứu Vocal Joystick/VoiceDraw của UW](https://people.ece.uw.edu/bilmes/p/mypubs/harada2009-longitude.pdf) · [Phép mô phỏng EdgeWrite, 29/11](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md#35-q2-edgewrite-điều-khiển-bằng-nguyên-âm-mô-phỏng-từ-ma-trận-đo-được-số-tốc-độ-là-ước-tính)

**Chuyển sang Bliss** nếu VJ vẫn dưới **85%** khung có tiếng đúng hoặc loại quá **20%** khung sau một lần thử lại bằng bốn âm tự chọn trong phòng yên tĩnh, và Bliss đạt lại **≥80%**, hơn tra mục đầu **≥15 điểm** trên 50 câu web thật gán nhãn trước, đồng thời xác nhận được quyền dùng SVG.

## 4. Rủi ro lớn nhất

Bản thu phát lại có thể đánh giá quá cao khả năng giữ và đổi hướng khi nói trực tiếp. Cách giảm rủi ro rẻ nhất là chạy bài thử **5 phút** có sẵn trên chính laptop quay demo, hiệu chỉnh rồi đo trên lượt phát âm mới. Xem cả tỷ lệ khung bị loại để tránh chấm quá cao. [Quy trình thử VJ, 29/11](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md)

## 5. Những gì chưa chắc

**CHƯA RÕ** người dùng đích có điều khiển tốt và muốn dùng VJ đủ lâu để vẽ hay không. Với Bliss, hiệu quả đọc hiểu, bố cục trên trang thật và điều khoản BY/BY-SA còn bỏ ngỏ. Thứ tự của ba ứng viên chỉ có nghiên cứu bàn giấy có thể đổi khi chạy đối chứng. [Báo cáo Bliss, 29/11](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/spikes/bliss/REPORT.md) · [Tổng hợp S3, 29/11](/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-29-research-driven/research-room.md:188)
