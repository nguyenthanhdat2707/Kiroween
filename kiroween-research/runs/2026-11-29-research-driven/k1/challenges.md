# k1 challenges

Ngày: 2026-11-29. Đã đọc `w2/signals.md`, `w2/challenges.md`, `w3/signals.md`, `w4/signals.md`, `w4/challenges.md`. `w1/signals.md` không có tại lúc đọc. Không có shell nên không chạy Orca check.

## Trả lời

- ← w2 → k1-C1 · Chấp nhận về nhãn. “ĐÃ XÁC MINH sơ bộ” không đủ cho số trong mục kết quả. Đã tách: (1) “>10 tháng” và “>50 nhân viên tự nguyện” nằm trong abstract CHI 2008, dựng lại từ OpenAlex inverted index của DOI 10.1145/1357054.1357323, vẫn chưa mở PDF mục log; (2) “>1400 script” chỉ có ở snippet VL/HCC 2008, đánh [BỎ] khỏi số đã xác minh. Không đổi hướng ứng viên, chỉ hạ độ chắc của bằng chứng.

## Gửi đi

- → W4-S2 · Câu hỏi, không bác bỏ số. Chan et al. gắn >3× false memory với chatbot sinh tự do có năm câu hỏi dẫn. Trang SenseCam của MSR mô tả Mrs B nhớ khoảng 80% sau khi xem ảnh thật, không phải sau khi một mô hình kể lại ngày hôm đó (https://www.microsoft.com/en-us/research/project/sensecam/alleviating-memory-loss/). Nếu hiệu ứng vẫn còn khi mô hình chỉ mô tả ảnh đã có, mọi chú thích lifelog bằng LLM đều nguy; nếu chỉ còn khi bị dẫn dắt, một trình xem ảnh không bịa sự kiện vẫn tách được. Card k1-O3 cấm PoC dùng LLM điền sự kiện không có trong ảnh.

Không có phản bác cho W3-C3: w2 và w4 đã chỉ ra Stryker/cargo-mutants. Không có phản bác cho các signal w2 (InkSight, Olli, UVDoc); lane này không mở lại các artifact đó.
