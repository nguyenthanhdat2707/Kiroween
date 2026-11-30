# Cassette — quét sâu, câu hỏi chính: không có thiết bị có làm được không — 29/11/2026

Bổ sung cho [retriage-2026-11-29.md](retriage-2026-11-29.md). Tìm web ngày 29/11/2026 (10 lượt, chế độ standard, chỉ đọc kết quả tìm kiếm, chưa mở trang gốc nào). Mọi nhãn **ĐÃ XÁC MINH** dưới đây chỉ ở mức "kết quả tìm kiếm nói vậy".

## Ý chính

Thiết bị chỉ cần ở **bước số hóa** (đầu băng → file WAV). Mọi bài toán **sau** bước đó đều làm được không cần thiết bị, nếu có:
1. File đã số hóa được phép dùng (archive.org, thư viện), hoặc
2. **Dữ liệu tổng hợp có đáp án:** lấy âm thanh sạch giấy phép mở, cố ý làm hỏng theo đường cong đã biết (méo tốc độ, rè, mất tín hiệu), rồi đo công cụ khôi phục được bao nhiêu. Cách này còn cho một oracle đo được, điều mà demo bằng băng thật không có.

Vì vậy hồ sơ cũ loại C37 (cần phần cứng) là đúng, nhưng các ý tưởng xử lý file không nên bị gộp chung vào lý do "cần thiết bị".

## Các hướng, xếp theo tiềm năng

### CS1 (mới) — Sửa băng bị méo tốc độ (wow & flutter) cho người không chuyên

- **Chỗ yếu của giải pháp hiện có (Q1): ✅**
  - Celemony Capstan: thuê 199 USD/5 ngày hoặc mua 4.458 USD (HHB ghi £2.681,55). Phiên bản mới nhất được biết là 1.3 (2016); vài nhà bán ghi "no longer available"; trạng thái chính thức **CHƯA RÕ**.
  - iZotope RX có module Wow & Flutter (tài liệu RX 9). Giá **chưa kiểm** trong phiên này.
  - Miễn phí: `pyaudiorestoration` (Python, GPL-2.0, ~83 sao) có wow/flutter removal và khớp tốc độ theo tiếng ù điện lưới; Audacity chỉ có Time Track chỉnh tay, người dùng forum nói khó chỉnh chính xác và chậm; plugin Nyquist chỉ chạy khi có pilot tone 3 kHz (băng cũ thường không có).
  - **Không tìm thấy** công cụ trình duyệt miễn phí nào sửa wow/flutter; các công cụ online chỉ khử rè/ù. (Không tìm thấy ≠ không tồn tại.)
- **Ai bị khổ (Q2): ◐** Thread Steinberg ("Smooth out tempo and pitch for old cassette recordings"), Audacity ("Help Minimizing Stretched Tape WaWa", "Recording from tape, speed varies"), Hydrogenaudio. Phần lớn là thread cũ; **chưa có bằng chứng 2025–2026**. Nhóm suy luận: gia đình số hóa băng nhà, kho lịch sử truyền miệng, người sưu tầm nhạc.
- **Không thiết bị (Q3): ✅** Nhạc giấy phép mở + đường cong méo tổng hợp → đo sai số cao độ trước/sau. Thêm vài file băng thật đã số hóa trên archive.org (phải kiểm giấy phép từng item).
- **Rủi ro kỹ thuật: CAO.** Ước lượng đường cong tốc độ từ nhạc nhiều bè là phần khó nhất; Capstan làm được nhờ công nghệ DNA riêng. Lời nói còn khó hơn vì cao độ giọng tự thay đổi. Các tín hiệu tham chiếu dễ hơn: ù điện lưới 50/60 Hz (nếu có trong bản ghi), nốt giữ dài trong nhạc.
- **AI chịu tải:** mô hình ước lượng cao độ (kiểu CREPE/pYIN) là lõi thật, không trang trí.
- **Demo:** rất mạnh — nghe trước/sau trong 10 giây, kèm biểu đồ đường cong tốc độ.
- **Phép thử dừng/đi (1 ngày):** dựng nguyên mẫu trên dữ liệu tổng hợp. Không giảm được ≥50% sai số cao độ trên nhạc có nốt giữ dài → dừng. Đạt → thử trên 3 file băng thật.

### CS2 (mới) — Băng dữ liệu máy tính cũ → chạy lại chương trình trong trình duyệt

- **Q1: ◐** Có nhiều bộ giải mã nhưng **mỗi cái một nền tảng, phần lớn dòng lệnh**: `wav2pzx` (Spectrum, v3.0), `msx-caster` (MSX), `commodore-tape-reader` (C64/C16/Plus4/C128), `zx81-dat-tape-reader`, `cassette` của bzt (đa nền tảng), MAME `castool`. `retroload` đi **chiều ngược lại** (file → âm thanh). Không thấy bộ giải mã đa nền tảng chạy trong trình duyệt.
- **Q2: ?** Người chơi retro; nhóm này giỏi kỹ thuật và đã quen CLI → chỗ yếu "khó dùng" ít làm họ khổ. **Chưa có bằng chứng**.
- **Q3: ✅** Tạo WAV từ file TAP/TZX của chương trình homebrew/public domain (`tape2wav`), cố ý làm nhiễu → có đáp án. Cuối luồng chạy chương trình trong emulator trình duyệt.
- **Hợp chủ đề Resurrection: rất cao** (âm thanh băng 1983 → chương trình chạy lại). Impact thấp vì nhóm người dùng hẹp và giỏi.

### C08 — Lập chỉ mục lịch sử truyền miệng trên băng đã số hóa

- **Q1: ◐ hẹp.** Nunn Center (Kentucky): OHMS mã nguồn mở + Verbatimizer (dựa trên Whisper) + OHMSifier tạo bản chép và chỉ mục nháp, người duyệt lại; >21.000 phỏng vấn; dự án Peace Corps >1.400 phỏng vấn. SpeakEZ là hệ đóng, đang beta. RIT cũng dùng AI chép backlog.
- **Q3: ✅** không cần thiết bị, nhưng **giấy phép dữ liệu chưa rõ** (Lardine Tapes, DLARC: phải kiểm từng item).
- Kết luận: đối thủ đã làm đúng luồng có AI. Không ưu tiên.

### Mixtape — tách bài và nhận diện

- MixSplitR, MixID (ACRCloud/AudD/Shazam), AlbumRecorder đã làm. Thêm vấn đề bản quyền nhạc khi demo. **Không ưu tiên.**

### C10, C34, C35, C37 — giữ kết luận cũ

| Mã | Không thiết bị? | Kết luận |
|---|---|---|
| C10 language lab | Có | Sanako Connect phủ lõi; không có chỗ yếu mới |
| C34 sách nói cassette | Có | Không có tư liệu được phép; BARD đã phục vụ |
| C35 đồng bộ audio–text | Có | Tobi; chưa tìm chỗ yếu |
| C37 nút bấm vật lý | **Không** | Phần cứng thật là cốt lõi |

## So với ứng viên 1 của bản rà lại (link "chết nhưng máy tưởng sống")

| | Link rot | CS1 de-wow | CS2 băng dữ liệu |
|---|---|---|---|
| Chỗ yếu có bằng chứng | Mạnh | Mạnh (giá, công cụ miễn phí khó dùng) | Vừa |
| Người bị khổ có bằng chứng | Vừa (moderator thật) | Yếu–vừa (thread cũ) | Yếu |
| Rủi ro kỹ thuật | Thấp | **Cao** | Vừa |
| Hợp Resurrection | 3/5 | 4/5 | 5/5 |
| Sức demo | Vừa | **Cao** | Cao |
| Cần thiết bị | Không | Không | Không |
