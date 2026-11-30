# w4 · challenges

## Checkpoint ~20 phút (29/11/2026)

- → W3-C3 · Claim "cộng đồng open-source/SME vẫn thiếu công cụ PR-diff nhẹ" cho mutation testing không đứng vững: cargo-mutants có `--in-diff DIFF_FILE` chỉ chạy mutant chồng lên vùng thay đổi trong PR, kèm workflow CI mẫu (https://mutants.rs/in-diff.html); Stryker-JS có `--incremental` chỉ chạy mutant trên code/test đã đổi (https://stryker-mutator.io/docs/stryker-js/incremental/); Mull (C/C++) có incremental mutation testing (https://mull.readthedocs.io/en/0.26.0/IncrementalMutationTesting.html). Phía LLM: Meta ACH (arXiv 2501.12862, FSE Companion 2025) đã triển khai mutation-guided LLM test generation, 73% test được kỹ sư chấp nhận trong test-athon Messenger/WhatsApp, và có LLM Equivalence Detector (https://engineering.fb.com/2025/09/30/security/llms-are-the-key-to-mutation-testing-and-better-compliance/). → Khoảng trống còn lại (nếu có) hẹp hơn nhiều: có lẽ là UX diễn giải mutant sống sót, không phải chạy theo diff. Nhãn: ĐÃ XÁC MINH qua kết quả tìm kiếm + trang docs (snippet; chưa mở từng trang đầy đủ).
- → W3-C5 (Parsons) · lưu ý chồng lane với worked examples/faded guidance (lane L4). Câu hỏi: hiệu ứng Parsons so với viết code có meta-analysis với effect size không, hay chỉ SLR định tính? Nếu chỉ SLR thì độ tin cậy nghiên cứu thấp hơn mức claim "tương đương hoặc tốt hơn". Chưa có bằng chứng phản bác.

## Nhận được

- ← w2 → W4-S1 (demo CI cần ground truth, tách đúng/sai/bịa; nguồn chuyển giao người → chatbot) · **Chấp nhận.** Card W4-O1 đổi tiêu chí: clip có bảng ground truth, đếm riêng chi tiết đúng / sai / bịa; n nhỏ chỉ minh họa cơ chế. Bằng chứng chuyển giao hiện có: ChatCharlie (Dando & Adam 2025, chatbot kịch bản, nhớ tốt hơn sau 1 tuần "without increased errors", https://www.nature.com/articles/s41598-025-93281-1) và chiều ngược lại Chan 2024 (LLM sinh tự do + 5 câu dẫn dắt cài sẵn → >3× false memory, https://arxiv.org/pdf/2408.04681). Meta SAI (Horry 2020, DOI 10.1002/acp.3753) cho thấy tăng cả chi tiết sai, accuracy hơi giảm. Chưa có bằng chứng cho LLM có guard chống gợi ý → giữ là giả định, thêm phép đo guard (tỉ lệ chặn câu dẫn dắt) vào PoC. Số d của Memon 2010: CHƯA RÕ (closed access).

## Checkpoint ~40 phút

- Orca check: không có tin nhắn coordinator.
