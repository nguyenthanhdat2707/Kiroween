# Art Direction

Trạng thái: **PROPOSED, đang sản xuất bản thử** (owner 2026-12-03: được tạo trước, review sau).
Phong cách đã chọn: Flat Editorial Illustration + Textured Motion Design + Cinematic Graphic Storytelling.

## 1. Ảnh tham chiếu của Owner (đã xem)

Ba ảnh nằm ở `video/vocal-joystick-demo/src/cinematic/anh1.png`, `anh2.png`, `anh3.png`. Đây là tác phẩm của bên thứ ba (*Being Human Is*).

**Quy tắc sử dụng:** chỉ dùng làm tham chiếu ngôn ngữ thiết kế. Không đính kèm vào trình tạo ảnh, không sao chép nhân vật, bố cục, logo hay chữ. Không đưa vào tài liệu hay asset của repo công khai. Thuộc tính được rút ra bằng chữ ở các mục dưới.

| Ảnh | Cái nhìn thấy | Áp dụng cho video này |
|---|---|---|
| anh1 | Chữ khổng lồ bằng giấy trắng xếp lớp, đổ bóng mềm, nền navy có vân giấy, người tí hon màu xanh đứng trên chữ, mây giấy, nền sáng ở nửa dưới | **Thẻ typography** (S4, S5, S6, S9): chữ là vật thể giấy có độ dày và bóng đổ. Dùng cho thẻ Kiroween, thẻ 2005 và 2007, tên sản phẩm, câu kết |
| anh2 | Cận cảnh góc thấp, mặt tối giản (nét mày, mắt, mũi, miệng), mảng navy lớn, chuyển sắc coral sang xanh nhạt bằng hạt mịn, nhiều khoảng trống | **Cận cảnh cảm xúc** (K03, K05, K07): ánh nhìn của An. Gradient bằng hạt, không blur |
| anh3 | Cảnh rộng, mảng màu lớn coral, teal, beige, cyan, mép nét cọ khô, nhân vật mảnh dài và nhỏ so với không gian, bóng đổ phẳng một lớp, góc nhìn như sân khấu | **Cảnh rộng** (K02, K08, K10): xưởng vẽ, bàn máy tính, hai nhân vật trong không gian lớn |

## 2. Style DNA (bốn dòng, dán vào mọi prompt)

1. **Medium:** flat editorial illustration, no outlines, large simplified geometric color blocks, dry-brush streaks on large planes (floors, walls) and fine stipple grain falloff on shaded edges, subtle paper grain over everything.
2. **Figures:** slightly elongated, about 8 heads tall, narrow torsos, long limbs, small against the environment, strong readable silhouette.
3. **Faces:** minimal but alive: one brow stroke per eye, two small dark eye marks, a small nose wedge, a one-line mouth. Flat warm skin color with exactly one shade of shadow.
4. **Light:** one directional light, one flat cast shadow on the floor, one shadow layer on figures. Gradients are made of fine grain, never smooth blur.

## 3. Palette (đã duyệt)

| Màu | HEX | Dùng |
|---|---|---|
| Teal | #17C7BB | Công nghệ, overalls của An, màn cong lớn |
| Soft Coral | #D97A6C | Ấm áp, tường, tạp dề Linh, ruy băng An |
| Warm Beige | #E8BB8A | Môi trường, sàn, tường |
| Deep Navy | #1E2A3A | Tương phản, bóng, tóc, quần Linh |
| Off White | #F2F0EA | Nền, chữ, áo |
| Bright Cyan | #2ED3E8 | Điểm nhấn công nghệ, con trỏ hồi sinh |
| Indigo | #4050C8 | Điểm nhấn phụ, viền khung webcam |

Da: An `#D9987A` (bóng `#B87458`), Linh `#E3AC8C` (bóng `#C48A6C`). Khác nhau nhẹ để đọc được hai người ở cảnh rộng.

Tiến trình màu: mở = beige, coral, teal. Rào cản = giảm bão hòa và ánh sáng, vẫn không về đen (S2). Khám phá = navy, cream, teal. Hồi sinh = tương phản cao, cyan, indigo. Kết = trở lại ấm.

## 4. Typography

- Tiêu đề lớn và thẻ: sans đậm dạng grotesk, chữ hoa, tracking hẹp, làm bằng "giấy" (fill Off White, bóng đổ mềm Navy 25%, một lớp texture giấy). Font phải có license cho phép nhúng (SIL OFL) và nằm trong repo. Không dùng font độc quyền.
- Caption, nhãn nhỏ: sans mảnh, khoảng cách chữ rộng.
- Câu quan trọng (câu hỏi của An, câu kết): serif display nhẹ để tạo độ "nói", có thể dùng `NotoSerifDisplay-Light.ttf` đã có trong `video/vocal-joystick-demo/public/cinematic/fonts/` (license kèm theo).
- Accessibility (theo `docs/video/SCRIPT.md`): caption tương phản ≥ 4,5:1 trên nền tối, cao ≥ 4% chiều cao khung, ≤ 3 lần chớp mỗi giây, mọi âm thanh có ý nghĩa đều có nhãn chữ.

## 5. Texture

- Giấy: grain mịn toàn khung, fixed-seed, không nhấp nháy ở ảnh tĩnh. Có thể chuyển động rất nhẹ ở mức 8 đến 12 fps (boil) chỉ ở thẻ typography.
- Cọ khô: ở sàn, tường, vải. Không phủ lên mặt và tay.
- Hạt chuyển sắc: dùng ở bóng, mép khối lớn, nền cận cảnh.

## 6. Checklist loại bỏ (Reject Checklist)

Một ảnh bị loại nếu có bất kỳ điều sau:

- Có đường viền đen quanh nhân vật.
- Gradient trơn kiểu blur, mesh gradient, bóng bẩy, chrome, 3D, photoreal.
- Mắt anime, mắt to lấp lánh, chibi, đầu quá to.
- Mặt trống hoàn toàn (không có nét mày, mắt) hoặc quá nhiều chi tiết (lông mi, môi tô, lỗ chân lông).
- **An có bàn tay, ngón tay, tay giả, găng, hoặc hai tay không bằng nhau, hoặc số chi trên khác thiết kế.** Đây là lỗi nghiêm trọng nhất.
- Chữ lạ, logo, watermark, nhãn không yêu cầu.
- Nhân vật giống một nhân vật có thật trong ảnh tham chiếu.
- Nhìn như clipart, sticker, hay mẫu stock vector.
- Biểu cảm thương hại, cầu xin, hoặc hình ảnh "chờ được cứu".

## 7. Chuyển động (cho Remotion)

Chủ yếu là ảnh tĩnh chất lượng cao cộng chuyển động máy: push-in chậm (3 đến 6% trong 6 giây), pan nhẹ, parallax 2.5D tách 3 lớp (nền, nhân vật, tiền cảnh). Easing cubic Bezier. Không dùng spring nảy. Thẻ giấy: chữ trượt vào theo lớp và đổ bóng tăng dần. Mỗi chuyển động phải trả lời được "nó kể điều gì", nếu không thì bỏ.
