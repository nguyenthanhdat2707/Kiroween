# kv — signals (sớm)

- Peer files chưa có: `RUN/kh/signals.md`, `RUN/ka/signals.md`, `RUN/cl/signals.md` đều không tồn tại khi kiểm tra. Tôi tiếp tục xác minh phần H4 gốc.
- ĐÃ XÁC MINH: log `docs/experiments/h4/h4-log-2026-11-30T05-02-00-289Z.json` có **89** candidate (id 1–89), không phải 86 như owner nói. Cần đếm lại trước khi báo cáo.
- ĐÃ XÁC MINH: 89/89 candidate có `decision: "reject"`, `reason: "not-calibrated-sound"`. Log không chứa lý do "tiếng ồn phòng". Kết luận "room noise" là SUY LUẬN.
- ĐÃ XÁC MINH: `calibration: null`. Mic: `noiseSuppression/echoCancellation/autoGainControl: false`, `sampleRate: 48000`.
- ĐÃ XÁC MINH: `IMPL.GATE_DEFAULT_OPEN_DB = -45`, `C.YAW_RANGE_DEG = 15`, `IMPL.STAGE_W = 760` (app.js dòng đầu). 760/30° ≈ 25,3 px/độ.
- Đang xác minh tiếp: ngưỡng T1–T6 trong log, `C.PRE_SILENCE_MS = 300`, phân bố `durMs`.
