# M1 signals (early, ~10 min)

1. Webcam gaze (WebGazer-class) sai ~3.7–4° in-the-wild (~150–200 px trên laptop) → chỉ đủ cho chọn vùng thô (2×2/3×3), không đủ vẽ. (arXiv 2611.04946, Springer s13428-023-02237-8)
2. Head pointing (Camera Mouse) chậm hơn chuột nhưng dùng được: 1.28 bps dwell vs 1.43 bps với click ngoài; tải cơ cổ tăng theo góc xoay → gain cao, góc nhỏ là bắt buộc. (yorku.ca/mack hcii2020a; Frontiers VR 2025)
3. Âm không phát thanh (pop/click/hiss) đã được dùng thực tế (Talon + parrot.py) làm "click"; vấn đề là plosive trong lời nói gây false trigger — chưa thấy nghiên cứu đo mỏi giọng trực tiếp.
4. Hướng ứng viên mạnh nhất: head/nose point (pointer liên tục, không dùng giọng) + click bằng âm không phát thanh hoặc cử chỉ mặt ngắn (mouth-open/brow) → giọng chỉ còn xung ngắn, không phải phát âm kéo dài như vowel joystick.
5. Rủi ro điểm Innovation: head-pointer + click đã có (Gameface, Camera Mouse, Apple Head Pointer) → điểm mới phải nằm ở drawing model / Resurrection story, không ở modality.
