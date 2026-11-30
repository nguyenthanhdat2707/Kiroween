# C2 round 2 — RED TEAM chống đồng thuận "đầu trỏ vị trí · há miệng 'ah' = đặt/xác nhận · ee/oo = menu/undo" (Claude Sonnet 5.5, 30/11/2026)

Ghi chú thiên lệch: đồng thuận này phần lớn là đề xuất C2 của chính tôi ở vòng 1. Tôi tấn công nó như của người khác; chỗ nào bằng chứng mới làm tôi đổi ý thì ghi rõ.
Đã đọc: signals/challenges/findings của c1, c2, c3, k1, k3, g1; signals + findings của k2 (đọc qua grep). Bằng chứng mới vòng này: 4 issue GitHub của **Tracky Mouse**, một sản phẩm đã chạy đúng cơ chế "đầu trỏ + há miệng để click" trên web. Đây là dữ liệu vận hành thật năm 2026, không phải suy luận.

## 1. Tóm tắt 5 dòng
1. **Không có đòn nào chí mạng đã được chứng minh**, nhưng có 3 đòn nặng có bằng chứng sơ cấp: há miệng làm con trỏ nhảy (Tracky Mouse #34, #73), ngáp gây click (#106), và cúi đầu thì không nhận há miệng (#97). Điều #97 **mâu thuẫn trực tiếp** với khuyến nghị "dải pitch lệch về phía cúi" của C3.
2. **Đòn nặng nhất là tính mới:** "đầu trỏ + há miệng click trên web" chính là chế độ "Open mouth to click" của Tracky Mouse (#126, 2026). Talon + parrot đã có "nguyên âm ah/ee/er + con trỏ" (G1-C5). Nếu demo mặc định là há miệng câm thì video trông như Tracky Mouse thêm một menu (G1: Innovation 2).
3. Khả năng tiếp cận: người không há miệng được (liệt mặt, ALS thể hành tủy, TMJ) mất kênh click; người không điều khiển được đầu (CP múa vờn, loạn trương lực cổ) mất kênh trỏ. Đồng thuận hiện **không có đường thay thế cho kênh trỏ**.
4. Kính, râu, ánh sáng: **không tìm thấy bằng chứng** cho jawOpen (CHƯA RÕ). Owner test n = 1 không thể bác bỏ rủi ro này.
5. **Kết luận: SURVIVE WITH CHANGES.** Bảy thay đổi ở §3. Thay đổi lớn nhất: mặc định là **"ah" có tiếng ghép với jawOpen**, và tự chuyển sang **"ah" câm** khi đồng hồ giọng vượt ngân sách. Như vậy giữ được bản sắc nguyên âm (G1) mà không bỏ ngân sách họng (C3).

## 2. Bảng tấn công

| # | Đòn tấn công | Bằng chứng | Mức | Cách sửa / chí mạng? |
|---|---|---|---|---|
| R1 | **Há miệng làm con trỏ nhảy đúng lúc click** | Tracky Mouse #34 (maintainer): "every time you try to click it moves the cursor"; #73: điểm bám ở cằm thì "opening your mouth will move the cursor significantly" (ĐÃ XÁC MINH, github.com/1j01/tracky-mouse/issues/34, /73, 30/11/2026). Tracky dùng điểm bám 2D. MediaPipe dùng ma trận pose khớp cả khuôn mặt, nên vẫn có thể bị kéo pitch khi hàm mở (SUY LUẬN; C3 và K2-S4 cùng lo) | **Cao** | Sửa được: (a) tính pose chỉ từ landmark **nửa trên mặt** (sống mũi, khoé mắt trong, trán), không dùng mũi/cằm; (b) chốt vị trí tại lúc jawOpen **bắt đầu** tăng; (c) đo trong spike. **Chí mạng nếu** sau (a) + (b) độ lệch vẫn > 24 px ở p95. Khi đó há miệng chỉ còn là phiếu xác nhận, còn click là "ah" có tiếng |
| R2 | **Cúi đầu thì không nhận há miệng**, mâu thuẫn với dải pitch lệch xuống của C3 | Tracky Mouse #97: "Mouth not detected as open when head is tilted downwards"; tác giả gợi ý ngưỡng theo pitch, dùng toạ độ 3D, hoặc đặt camera thấp (ĐÃ XÁC MINH, 30/11/2026). C3-N2 khuyên lệch dải về phía cúi để giảm tải cổ | **Cao** (mâu thuẫn nội bộ đồng thuận) | Sửa được: ngưỡng jawOpen hiệu chỉnh ở 3 mức pitch (giữa, cúi, ngửa) rồi nội suy; hoặc dùng khoảng cách môi trên–dưới 3D chuẩn hoá thay blendshape. Giữ dải lệch xuống của C3, nhưng spike phải có bài "click khi cúi −12°". Không chí mạng |
| R3 | **Ngáp, thở bằng miệng, cười lớn gây click** | #106: "We can't necessarily make it ignore all yawns and involuntary breaths and mouth openings"; cách của Tracky là **nhắm cả hai mắt = chặn click** cho tới khi khép miệng (ĐÃ XÁC MINH). Vòng 1 tôi đã bỏ "nhắm mắt" theo C3, nên mất luôn lối thoát này | **Cao** | Sửa được: đưa nhắm mắt trở lại, nhưng với vai "**chặn click trong lúc miệng còn mở**", không phải "nghỉ". Thêm trần thời gian: miệng mở > 1,2 s = ngáp → không click (đã có "giữ 250–600 ms rồi đóng"). Cười lớn: yêu cầu `mouthSmile` < ngưỡng lúc click. Không chí mạng |
| R4 | **Nói chuyện gây click nhầm** | Chưa có số cho jawOpen khi nói. AdaptaFace 59,7% trước cá nhân hoá (PREV/m2, G1 dẫn lại; tôi chưa mở). Speech-lock của F2 có thể chặn đúng cú click cần thiết (K3 challenge) | **Trung bình–cao, CHƯA RÕ** | Sửa: speech-lock chỉ bật khi VAD thấy tiếng nói **liên tục > 600 ms**; "ah" ngắn cô lập (im lặng ≥ 300 ms trước) vẫn qua. Undo rẻ. **Chí mạng cho click câm nếu** đọc to 60 s gây ≥ 3 click nhầm dù có speech-lock |
| R5 | **Mỏi hàm / TMJ** khi há ~15 lần/phút | Không có nghiên cứu. Chỉ có giai thoại n = 1 ở #97: "It didn't actually hurt but my jaw did pop" (ĐÃ XÁC MINH câu trích; giá trị thấp) | **Trung bình, CHƯA RÕ** | Sửa: ngưỡng thấp (há nhẹ ~1/3 biên độ, hiệu chỉnh cá nhân), không đòi há rộng; đồng hồ đếm số lần há/phút như đồng hồ giọng; cho gán lại click sang `mouthPress` hoặc `browInnerUp`. Không chí mạng |
| R6 | **Mỏi cổ** khi trỏ bằng đầu lâu | CameraMouse mỏi 2,67/5 (n = 12, K3-C7, ĐÃ XÁC MINH). Li 2025: pilot > 15 phút gây khó chịu (C3 ĐÃ XÁC MINH phần phương pháp; K3 không kiểm lại được). C3 dẫn Tracky #103: người dùng có "limited neck mobility" | **Trung bình** | Sửa (đã gần đồng thuận): gain cao ±15° yaw, recenter, park, nhắc nghỉ 10–15 phút, dải + offset cấu hình được. Không chí mạng cho demo 90 s; chưa có bằng chứng cho phiên 30 phút |
| R7 | **Khó học hơn con số "≤5 thứ phải nhớ"** | SUY LUẬN: thực ra có ≥7 quy tắc: trỏ, há = click, có tiếng hay không đều được, ee = menu **cộng cách điều hướng menu tròn**, oo = undo/huỷ (hai nghĩa theo ngữ cảnh), quay đi = nghỉ, nhắm mắt = chặn click (R3). Fusion là luật **vô hình**: "ah" có tiếng mà miệng mở chưa đủ thì bị từ chối mà người dùng không biết vì sao (G1 phê C1 Luật 3) | **Trung bình** | Sửa: một câu duy nhất "**mở miệng = bấm; phát tiếng thì nhanh hơn**"; vòng đo miệng hiện quanh con trỏ (thấy ngay vì sao không bấm); toast "nghe 'ah' nhưng không thấy miệng mở". Menu cũng có trong dock để không bắt buộc học menu tròn. Test: người chưa thấy app vẽ bí ngô với ≤ 2 lần hỏi (C3-C1) |
| R8 | **Ánh sáng yếu, kính, râu, đeo khẩu trang/ống thở** | Không có tài liệu chính thức về độ chính xác blendshape theo các điều kiện này (WebSearch 30/11: trang MediaPipe chỉ mô tả API → CHƯA RÕ). SUY LUẬN: râu che đường hàm/môi nên jawOpen kém hơn; kính chủ yếu ảnh hưởng blendshape mắt, tức là R3 (nhắm mắt chặn click) | **CHƯA RÕ** | Sửa: bước onboarding kiểm chất lượng (độ tin cậy mặt, độ sáng, biên độ jawOpen đo được); nếu biên độ thấp thì tự chuyển click sang "ah" có tiếng. Không tuyên bố hỗ trợ người có râu/kính khi chưa thử. Owner n = 1 không kiểm được, nên ghi vào giới hạn trong README |
| R9 | **Người không há miệng / không phát âm được** (liệt mặt, ALS hành tủy, TMJ, ống thở) | C3 §4 (SUY LUẬN lâm sàng) | **Cao về Impact, không chí mạng cho demo** | Sửa: lớp `CommandSource` trừu tượng (K1 đã đề xuất): mọi lệnh gán được cho nguyên âm, blendshape bất kỳ hoặc công tắc/phím. Ghi rõ nhóm không phục vụ |
| R10 | **Người không điều khiển đầu được** (CP múa vờn, loạn trương lực cổ, SCI cao có hạn chế cổ) | C3 §4; Tracky #103 | **Cao về Impact, hiện không có lối thay thế** | Sửa và **thành điểm cộng**: giữ **"Classic 2005 mode"**, tức 4 nguyên âm = 4 hướng với tốc độ cố định (VoiceDraw), làm kênh trỏ thay thế cho người không dùng đầu được, có đồng hồ giọng cảnh báo. Đây vừa là trợ năng vừa là Resurrection. Chi phí thấp vì engine đã có (K2: R4.2–R4.6 đổi nhãn "Classic P1") |
| R11 | **Tính mới so với Tracky Mouse, InteractionKit, Tokk, Talon** | Tracky Mouse: "Open mouth to click", bản web, đã đơn giản hoá ở #126 (2026-02-19) (ĐÃ XÁC MINH tiêu đề issue; G1-C3 xác minh README). InteractionKit có `FA2_mouth_open` + vẽ (bằng tay, Python desktop) (G1-C2). Talon parrot: ah/ee/er + con trỏ (bằng mắt/Tobii, desktop) (G1-C5). Tokk: âm không lời, không có camera (G1-C1) | **Cao, gần chí mạng nếu demo mặc định là há miệng câm** | Sửa: (a) demo mặc định **"ah" có tiếng + jawOpen ghép**, câm chỉ là chế độ nghỉ giọng; (b) cái mới phải **nhìn thấy được**: chế độ tự thích nghi theo liều giọng (đồng hồ vượt 10 âm/phút → tự chuyển sang "ah" câm, có thông báo), chặn TV/người khác bằng fusion âm–hình (demo 10 s), vẽ hình 2 điểm, chạy trong tab không cài đặt. Không đối thủ nào đã kiểm có tổ hợp này (G1-C9 chỉ phủ một phần gallery → "chưa thấy" ≠ "không có") |
| R12 | **Mâu thuẫn ngân sách giữa G1 và C3** | G1: "ah" có tiếng cho mọi click khoảng 20 âm/phút, chấp nhận ≤10% duty. C3: ≤10 âm/phút, ≤5%. Cả hai là quy ước (SUY LUẬN); bằng chứng thật chỉ là owner khàn sau ~5 phút ở 43% duty | **Trung bình** | Sửa bằng R11(b): đồng hồ giọng **cuộn 2 phút**; dưới ngân sách thì dùng "ah" có tiếng, vượt ngân sách thì tự chuyển sang câm. Ngưỡng là tham số; owner đo rồi chỉnh |

## 3. Thay đổi bắt buộc để sống sót
1. **Mặc định đảo vai** (nhận phê bình của G1): click = "ah" ngắn có tiếng **AND** jawOpen (fusion). "ah" câm (chỉ jawOpen, giữ 250–600 ms) là **chế độ nghỉ giọng**, tự bật khi đồng hồ giọng cuộn 2 phút vượt 10 âm/phút, hoặc bật tay. Tôi rút "câm là mặc định" của C2 vòng 1.
2. **Pose từ nửa trên mặt** + chốt tại lúc jawOpen bắt đầu tăng (R1).
3. **Ngưỡng jawOpen theo pitch**, hiệu chỉnh ở 3 mức pitch (R2).
4. **Nhắm mắt = chặn click khi miệng đang mở**; miệng mở > 1,2 s = ngáp (R3). Đây là thay đổi so với vòng 1: tôi đưa nhắm mắt trở lại, nhưng với vai khác.
5. **`CommandSource` gán lại được** + **Classic 2005 mode** làm kênh trỏ thay thế (R9, R10).
6. **Onboarding kiểm chất lượng** (sáng, mặt, biên độ hàm); giới hạn ghi rõ trong README (R8).
7. **Một câu hướng dẫn + vòng đo miệng hiện quanh con trỏ** (R7).

## 4. Spike 30 phút để phán quyết (bổ sung bài cho test của C2/C3/K1)
| Bài | Đạt | Chí mạng (→ hành động) |
|---|---|---|
| S1. Đầu cố định, há 0 → 0,6 × 20 lần; pose nửa trên mặt + chốt | Độ lệch con trỏ p95 ≤ 24 px | > 24 px → jawOpen chỉ làm phiếu xác nhận; click = "ah" có tiếng |
| S2. Click 10 mục tiêu khi cúi −12° và ngửa +8° | ≥ 9/10 mỗi tư thế | ≤ 7/10 → bỏ dải lệch xuống, đặt camera ngang mắt |
| S3. Ngáp 3 lần + thở miệng 30 s + cười lớn 3 lần | 0 click (có nhắm-mắt-chặn và trần 1,2 s) | ≥ 2 click |
| S4. Đọc to 60 s, speech-lock bật | ≤ 1 click nhầm | ≥ 3 → chỉ dùng chế độ "ah" có tiếng + fusion |
| S5. Loa phát "ah" 30 s, miệng đóng | 0 click | ≥ 1 → fusion hỏng |
| S6. Đeo kính (nếu owner có) / đèn mờ 1 phút | Biên độ jawOpen hiệu chỉnh ≥ 0,3; ≥ 9/10 | Thấp hơn → onboarding tự chuyển sang "ah" có tiếng |

## 5. Phán quyết
**SURVIVE WITH CHANGES.**
- Lõi "đầu = vị trí, giọng = lệnh rời rạc ngắn" sống sót mọi đòn; không đòn nào chạm tới nó.
- Phần yếu là **click câm bằng há miệng làm mặc định**. Nó thua về tính mới (R11) và có 3 lỗi vận hành đã được ghi nhận ở sản phẩm thật (R1–R3). Nó được hạ xuống thành chế độ nghỉ giọng tự thích nghi.
- Chuyển thành **FAIL nếu** S1 và S4 cùng trượt **và** owner khàn với "ah" có tiếng ở ~20 âm/phút. Khi đó không còn kênh click nào vừa an toàn họng vừa ổn định, và phải quay về pop (đụng Tokk) hoặc dwell (lỗi H2).

## 6. Phụ lục bằng chứng
| ID | Claim | Nguồn | Nhãn |
|---|---|---|---|
| C2R-C1 | Há/cười làm con trỏ di chuyển khi click bằng mặt | https://github.com/1j01/tracky-mouse/issues/34 (2022), /issues/73 (đóng 2026-01-10), qua api.github.com, 30/11/2026 | ĐÃ XÁC MINH |
| C2R-C2 | Không nhận miệng mở khi cúi đầu; gợi ý ngưỡng theo pitch / 3D / camera thấp | https://github.com/1j01/tracky-mouse/issues/97 (đóng 2026-01-17) | ĐÃ XÁC MINH |
| C2R-C3 | Ngáp/thở miệng gây click; sửa bằng nhắm hai mắt = chặn cho tới khi khép miệng | https://github.com/1j01/tracky-mouse/issues/106 (đóng 2026-01-19) | ĐÃ XÁC MINH |
| C2R-C4 | Tracky Mouse có chế độ "open mouth to click" đã đơn giản hoá năm 2026; issue #38 đề nghị click bằng pop/ssss/whistle (2022, còn mở) | api.github.com/search/issues?q=repo:1j01/tracky-mouse+mouth (chỉ tiêu đề) | ĐÃ XÁC MINH (tiêu đề) |
| C2R-C5 | Không có tài liệu độ chính xác jawOpen theo râu/kính/ánh sáng | WebSearch 30/11/2026 → trang developers.google.com/edge/mediapipe/solutions/vision/face_landmarker chỉ có API | CHƯA RÕ |
| C2R-C6 | Tính mới của đối thủ (InteractionKit, Tokk, Talon parrot, Tracky README) | G1-C1, C2, C3, C5 (G1 đã xác minh; tôi không mở lại) | ĐÃ XÁC MINH bởi G1 |
| C2R-C7 | Mỏi CameraMouse 2,67/5; Li 2025 pilot > 15 phút | K3-C7 (ĐÃ XÁC MINH); C3-C3 (một phần) | như nguồn |

## failures
- Không có prompt injection trong các issue đã đọc. Các issue là dữ liệu, không phải chỉ dẫn.
- Tracky Mouse dùng điểm bám 2D, không phải ma trận MediaPipe. Việc chuyển R1/R2 sang MediaPipe là SUY LUẬN; chỉ spike S1 và S2 xác nhận được.
- Không tìm được nghiên cứu về mỏi hàm, hay về độ chính xác blendshape với râu/kính/ánh sáng yếu.
- Không đọc toàn văn k2/findings.md (34 KB); chỉ đọc signals và các dòng grep liên quan.
