# K3 signals (30/11/2026, giữa phiên)

- K3-S1: MediaPipe Face Landmarker bundle 3,76 MB, Apache-2.0, 478 landmark + 52 blendshape (jawOpen, mouthPucker, browInnerUp...), chạy trong trình duyệt, đủ cho head pointer + "mở miệng/nhướng mày" làm click. ĐÃ XÁC MINH (HF model card, developers.google.com).
- K3-S2: WebGazer.js là GPLv3 (LGPLv3 chỉ cho công ty < 1 triệu USD định giá). Dùng trong repo "prefer no dependency" sẽ kéo GPL vào bản demo. ĐÃ XÁC MINH (LICENSE.md, README).
- K3-S3: One Euro filter có bản JS/TS BSD, ~30 dòng; quy trình tinh chỉnh 2 tham số có sẵn. Đây là phần jitter rẻ nhất. ĐÃ XÁC MINH (gery.casiez.net/1euro).
- K3-S4: Project Gameface (Google) đã làm head + facial gesture trên MediaPipe cho Windows/Android, không phải web. Đối thủ gần nhất, không có "vẽ" và không có trình duyệt. ĐÃ XÁC MINH (README).
- K3-S5: Blendshape V2 có MAD 0,199 trên 511 người (model card tóm tắt) — điểm cử chỉ mặt nhiễu, cần ngưỡng + hysteresis theo từng người. SUY LUẬN từ số liệu trên.
