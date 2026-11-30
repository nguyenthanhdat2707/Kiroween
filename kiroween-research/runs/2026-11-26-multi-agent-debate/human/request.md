# Yêu cầu của người dùng (26/11/2026)

Multi-Agent Debate — Đánh giá hướng phát triển Kiroween. Bốn agent (A: Antigravity API Gemini 4 Neon High; B: Antigravity Account Gemini 4 Hydrogen High; C: Claude Code Sonnet 5.5 High; D: Codex GPT-6.1 Sol Medium), Orca làm Coordinator.

Bài toán: từ kết quả K3a (Synergy chạy bằng PHP WASM), có nên phát triển hệ thống tiếp nhận, phân tích, thích nghi và hồi sinh nhiều ứng dụng cũ. Phương án: A chỉ Synergy; B pipeline quy tắc xác định; C pipeline có AI hỗ trợ; D AI agent tự chủ; E hướng khác.

Quy trình: R1 phân tích độc lập → R2 phản biện chéo → R3 kiểm chứng tối đa 4 điểm bất đồng (ưu tiên model khác họ) → R4 đánh giá lại và chấm điểm.

Rubric: Giá trị thực tế 20%, Tính khả thi kỹ thuật 20%, Khả năng tái sử dụng 15%, Tính nguyên bản và khả năng tái lập 15%, Phù hợp hackathon 15%, Phạm vi và chi phí MVP 10%, Giá trị thực sự của AI 5%.

Giới hạn: ≤ 4 worker đồng thời, ≤ 4 round, ≤ 16 worker task gồm retry, không sub-agent, không lặp round, không ép đồng thuận, không mở rộng phạm vi, không triển khai/commit, không phá hủy dữ liệu, theo dõi token/chi phí.

Kết quả: một báo cáo duy nhất; lưu execution trace; mở bằng trình đọc Markdown bên ngoài; dừng tại Human Decision Gate.

(Văn bản đầy đủ nằm trong hội thoại khởi tạo run.)

## Bổ sung: Mission "Multi-Strategy Software Resurrection Pipeline" (26/11/2026)

- Giả thuyết: tích hợp K3a (WASM runtime gốc), K3b (bảo tồn/phục hồi dữ liệu), K1 (emulation) và E2 (gói phục hồi độc lập) thành pipeline có AI hỗ trợ: Application Intake → Discovery Agent → Missing Artifact Request → Strategy Router → Resurrection → Validation → Fidelity Card → Preservation Package. Không mặc định khả thi hay tốt hơn baseline K3a + E2.
- 10 vấn đề tranh luận: pipeline chung cho 3 strategy; input/output contract; người dùng phải cung cấp gì, agent tự tìm/yêu cầu gì; router AI/rules/hybrid; kiểm chứng router chọn đúng; fallback/thất bại/không hỗ trợ; kỹ thuật/bảo mật/giấy phép/chi phí; đổi mới thật so với công cụ hiện có; khả thi MVP; kiến trúc tốt hơn.
- Yêu cầu: dùng toàn bộ bằng chứng E1–E5, không lặp nghiên cứu cũ không lý do, ưu tiên thực nghiệm hơn nhận định model, giữ bất đồng, không ép đồng thuận, không triển khai.
- Kết quả: GO / CONDITIONAL GO / NO-GO; kiến trúc pipeline; strategy cho MVP; ưu/nhược; giả thuyết chưa kiểm chứng; thí nghiệm nhỏ nhất; phạm vi MVP và kế hoạch; so sánh với baseline K3a + E2.
- Áp dụng hard limits của Debate Workflow. Dừng tại Human Decision Gate.
- Câu trả lời duyệt: chưa duyệt chạy worker ("wait for me signal"); giữ cách xử lý rubric như Coordinator đã chuẩn bị.
