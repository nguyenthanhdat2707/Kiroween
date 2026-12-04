# Image Prompts

Định dạng theo skill `smixs-image-prompting` (GPT Image, 5 khe: Scene, Subject, Important Details, Use Case, Constraints). Prompt bằng tiếng Anh, hex màu, câu khẳng định. Không dùng từ khen chung chung.
Cập nhật: 2026-12-03. Trạng thái: PROPOSED.

## Khối dùng chung

### STYLE (dán nguyên văn vào mọi prompt)

```
Style: flat editorial illustration in the spirit of contemporary documentary explainer films. Large simplified geometric color blocks with no outlines. Dry-brush streaks only on large planes such as floor, wall and fabric. Fine stipple grain falloff on shaded edges and backgrounds, never smooth blur gradients. Subtle paper grain across the whole image. One directional light, one flat cast shadow on the floor, one shadow layer on figures. Palette: teal #17C7BB, soft coral #D97A6C, warm beige #E8BB8A, deep navy #1E2A3A, off white #F2F0EA, bright cyan #2ED3E8 as a small accent. Figures are slightly elongated with narrow torsos and long limbs. Faces are minimal and alive: one brow stroke per eye, two small dark eye marks, a small nose wedge, a one-line mouth, flat warm skin color with one shade of shadow.
```

### AN_ANATOMY (dán nguyên văn vào mọi prompt có An)

```
Anatomy of An, fixed in every image: a young woman with no hands. Her two arms are short, symmetric, and each ends in one soft rounded tip with no hand, no fingers and no thumb. Both arms are visibly the same length. The short sleeves of her cream shirt leave the rounded arm ends fully visible. She wears no prosthesis, glove or bandage. She stands and moves with ease and confidence.
```

Độ dài đầu chi theo phương án: P1 kết thúc dưới khuỷu, P2 kết thúc ngang khuỷu, P3 kết thúc giữa cẳng tay. Thay vào dòng đầu của `AN_ANATOMY` khi tạo mỗi phương án (đã ghi trong từng prompt dưới).

### AN_OUTFIT

```
Outfit of An: short-sleeve cream shirt #F2F0EA, teal #17C7BB overalls with two straps over the shoulders, deep navy #1E2A3A over-ear headphones resting around her neck, simple off-white shoes with navy soles, a small coral #D97A6C ribbon in her hair.
```

### LINH_OUTFIT

```
Outfit of Linh: long-sleeve cream shirt #F2F0EA with sleeves rolled to the elbow, coral #D97A6C painter's apron, deep navy #1E2A3A trousers, dark canvas shoes, long dark hair in a loose artist bun. Holds a paintbrush in her right hand and a wooden palette in her left hand. Two hands, five fingers each, drawn as simple flat shapes.
```

---

## Round 1: model sheet (6 ảnh, 16:9 hoặc 3:2 ngang)

Mỗi ảnh là một model sheet gồm ba góc nhìn toàn thân: chính diện, ba phần tư, nghiêng. Cùng chiều cao, cùng đường chân, tư thế đứng trung tính. Nền Off White #F2F0EA, không có chữ.

### A1: An, phương án 1 "Long Line"

```
Scene: plain off white #F2F0EA studio background with a faint paper grain and one thin flat floor shadow under each figure.
Subject: model sheet of the same character, An, shown three times from left to right: front view, three-quarter view turned to the right, side view facing right. Same height, same baseline, neutral standing pose with the arms relaxed at her sides.
Important Details: about 8.5 heads tall, slim and long, gently curved shapes. Hair: dark navy, low ponytail with a small coral ribbon at the tie. Face: single brow stroke, two small dark eye marks, small nose wedge, one-line mouth, calm and attentive. Both arms end below the elbow in rounded tips with no hands. {AN_ANATOMY} {AN_OUTFIT} {STYLE}
Use Case: character design reference for an illustrated documentary film.
Constraints: all three views show exactly the same person with identical proportions, outfit and arm length. Each arm ends in a rounded tip with no hand. Image contains only the three figures and the background. No text, no labels, no watermark, no outlines.
```

### A2: An, phương án 2 "Soft Block"

```
Scene: same as A1.
Subject: model sheet of An, three views as in A1.
Important Details: about 7.5 heads tall, broad shoulders, rounded soft blocks. Hair: dark navy short bob with a side part and a small coral ribbon bow beside the hair. Face: arc-shaped calm eyes, thin brows, gentle curved one-line mouth. Both arms end at the elbow in rounded tips with no hands. {AN_ANATOMY} {AN_OUTFIT} {STYLE}
Use Case: as A1.
Constraints: as A1.
```

### A3: An, phương án 3 "Sharp Silhouette"

```
Scene: same as A1.
Subject: model sheet of An, three views as in A1.
Important Details: about 9 heads tall, angular planes, hard single-layer shadows, very long legs. Hair: dark navy short cut with the top swept back and a coral ribbon tied behind the neck. Face: straight sharp brows, two small eye marks, angular nose wedge, short one-line mouth. Both arms end at mid-forearm in rounded tips with no hands. {AN_ANATOMY} {AN_OUTFIT} {STYLE}
Use Case: as A1.
Constraints: as A1.
```

### L1 đến L3: Linh, ba phương án

Cùng cấu trúc A1. Thay `Subject` và `Important Details`:

```
Subject: model sheet of Linh, a painter, three views as in A1, holding a paintbrush in her right hand and a wooden palette in her left hand.
Important Details (L1 "Long Line"): about 8.5 heads tall, slim and long, gently curved shapes. Loose artist bun with a few loose strands. Face: single brow stroke, two small dark eye marks, small nose wedge, one-line mouth, warm and calm. {LINH_OUTFIT} {STYLE}
Important Details (L2 "Soft Block"): about 8 heads tall, rounded soft blocks. Low round bun with short bangs. Face: arc-shaped calm eyes, thin brows, gentle curved mouth. {LINH_OUTFIT} {STYLE}
Important Details (L3 "Sharp Silhouette"): about 9 heads tall, angular planes, hard single-layer shadows. High neat bun with swept bangs. Face: straight sharp brows, small eye marks, angular nose wedge, short mouth. {LINH_OUTFIT} {STYLE}
Constraints: three views show exactly the same person. Each hand has five fingers as simple flat shapes. No text, no labels, no watermark, no outlines.
```

Skin: An `#D9987A`, Linh `#E3AC8C`. Thêm vào `Important Details` nếu ảnh ra màu da quá giống nhau.

---

## Round 2 (sau khi có ảnh round 1): style frame và keyframe

Mỗi keyframe dùng ảnh model sheet đã chọn làm tham chiếu (đính kèm), kèm câu: `Keep the character exactly as in the attached model sheet: same face, hair, proportions, outfit and arm length. Only change pose, expression and setting.`

Danh sách shot: xem `SCRIPT.md` mục "Danh sách keyframe" (K01 đến K10). Prompt từng shot sẽ viết khi round 1 được chọn, theo bảng Style DNA, composition bên dưới.

| Shot | Cỡ cảnh | Máy | Bố cục | Ghi chú |
|---|---|---|---|---|
| K01 | Cận | Thấp, hơi nghiêng xuống | Đầu cọ và nét cọ coral chiếm 60% khung, nhiều khoảng trống bên phải | Nét cọ phải cong có điểm đầu rõ để khớp T1 |
| K02 | Rộng | Ngang tầm mắt, như sân khấu (kiểu anh3) | Linh trái, An phải ở bàn máy, khoảng trống giữa, tường coral lớn | Hai nhân vật nhỏ so với phòng |
| K03 | Cận | Hơi thấp (kiểu anh2) | Mặt An 1/3 khung, mảng navy lớn, nền sáng, hạt chuyển sắc | Ngưỡng mộ, hơi mỉm |
| K04 | POV | Góc nhìn An | Bàn, màn hình trống, con chuột, con trỏ xám đứng im | Không có người trong khung |
| K05 | Trung | Ngang vai, từ bên | An nhìn xuống chính mình, cả hai đầu chi hiện rõ | Bình thản, không buồn |
| K06 | Cận | Ngang tầm mắt | An ngước lên | Quyết định |
| K07 | Trung | Ba phần tư | An quay sang màn hình và hỏi, miệng mở nhẹ | Chừa nửa phải cho chữ |
| K08 | Rộng | Như K02 | An ở bàn, đường teal mảnh nối từ đầu tới con trỏ trên màn hình | Đồ họa bằng teal, không phải hào quang |
| K09 | Rộng | Như K02 | Hai canvas: tranh trên giá của Linh, màn hình bên cạnh đang để trống một khung hình (Remotion chèn bức vẽ thật) | Không để AI tạo ra bức vẽ trên màn hình |
| K10 | Rất rộng | Cao hơn | Hai bóng người nhỏ trước hai canvas, nhiều khoảng trống | Ấm, kết |

## Kiểm tra ảnh trả về (Kiro dùng)

1. Đếm chi trên của An: đúng hai, cân xứng, không bàn tay hay ngón tay. Nếu sai: loại.
2. Có đường viền đen hay gradient trơn không. Nếu có: loại.
3. Mặt có đúng mức tối giản không (không lông mi, không môi tô).
4. Palette trong dải đã duyệt.
5. Có chữ lạ, logo, watermark không.
6. Ba góc nhìn có cùng một người không (tóc, ruy băng, độ dài chi, quần áo).
7. Có giống nhân vật trong ảnh tham chiếu bên thứ ba không. Nếu có: loại.
