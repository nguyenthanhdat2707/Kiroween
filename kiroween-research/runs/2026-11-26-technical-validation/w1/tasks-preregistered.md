# E1 Step 2 — nhiệm vụ đăng ký trước (pre-registered)

Ghi lúc: 2026-11-26 ~05:35Z, **trước** lần chạy đo chức năng (`out-func`). Không sửa sau khi chạy; sai lệch ghi ở phần "Deviation" bổ sung cuối tệp.

## Chọn mẫu (≤ 8, phân tầng)
Triage (Step 1) cho 27/27 SWF load + render khác nền, nên triage không phân tầng được theo pass/fail. Phân tầng theo hai trục quyết định residue:
- **Trạng thái kế nhiệm HTML5:** toàn bộ 6 sim "no" (estimation, lunar-lander, normal-modes, radiating-charge, resonance, stern-gerlach) + 2 sim "partial" (equation-grapher, mass-spring-lab). 19 sim có HTML5 cùng tên không được kiểm chức năng (PhET đã phục vụ chúng).
- **AS version:** 5 AS2 (equation-grapher, estimation, lunar-lander, mass-spring-lab, stern-gerlach) + 3 AS3 (normal-modes, radiating-charge, resonance).
- Số WARN: AS2 ~560–610/sim (chủ yếu `Avm1::pop: Stack underflow`), AS3 11–16.

## Quy trình
- Harness: `scratch/w1/work/player.html` (Ruffle 0.8.0, `allowNetworking:"none"`, FlashVars từ wrapper PhET), Chromium headless trong `run-isolated.sh`, input qua CDP `Input.dispatchMouseEvent`/`dispatchKeyEvent`. Toạ độ = pixel stage (viewport đặt đúng kích thước stage).
- Boot 15 s thời gian thực. Setup (không phải nhiệm vụ): 1 click lấy focus lên vùng chữ của hộp thoại, rồi click "Agree and Continue" (hộp thoại Software Agreement của PhET). Resonance không có hộp thoại: 1 click focus vào vùng trống.
- Mỗi nhiệm vụ: chụp màn hình trước/sau (chờ 1.5 s, trừ khi ghi khác). Đánh giá pass/fail bằng mắt trên cặp ảnh theo tiêu chí dưới đây, kèm `diff_frac` pixel làm bằng chứng phụ.
- **Pass của sim = cả 3 nhiệm vụ pass.** Một nhiệm vụ fail do lỗi harness (toạ độ sai, click không tới) được ghi là `harness-fail`, không tính là Ruffle fail; nếu không phân biệt được → `CHƯA RÕ`.

## Nhiệm vụ

### equation-grapher (780×500) — mô tả PhET: "The shape of the curve changes as the constants are adjusted. View the curves for the individual terms"
- EG1: kéo slider `a` (587,115)→(587,70). **Pass:** ô `a` ≠ 0 và một parabol đỏ xuất hiện.
- EG2: kéo slider `c` (682,115)→(682,145). **Pass:** ô `c` < 0 và đỉnh parabol dời xuống dưới trục x.
- EG3: click checkbox "a x²" (630,420). **Pass:** một đường cong thứ hai (màu của nhãn a x²) được vẽ thêm.

### estimation (640×480) — "Explore size estimation in one, two and three dimensions"
- ES1: click "Play" (50,57). **Pass:** một bài ước lượng (hình/đối tượng so sánh) hiện trong vùng chơi.
- ES2: click ô nhập (70,432), gõ "5", click "Enter" (163,432). **Pass:** màn hình phản hồi (thông báo đúng/sai, điểm hoặc bài mới) khác trước.
- ES3: click "Game Rules" (556,392). **Pass:** văn bản luật chơi hiện ra.

### lunar-lander (800×600) — "Our version of this classic video game accurately simulates the real motion"
- LL1: nhấn phím ArrowUp 5 lần (giữ ~ngắn). **Pass:** ô `thrust(N)` khác 0 **hoặc** fuel giảm nhanh hơn chỉ do thời gian (có lửa động cơ).
- LL2: click checkbox "Vectors" (692,401). **Pass:** checkbox được tick và mũi tên vector hiện trên lander.
- LL3: click "Reset" (760,582). **Pass:** altitude/fuel đặt lại về giá trị khởi đầu (khác giá trị trước) và lander về vị trí đầu.

### mass-spring-lab (720×500) — "Hang masses from springs and adjust the spring stiffness... Transport the lab to different planets"
- MS1: kéo khối 250 g (190,420)→(215,215). **Pass:** khối treo trên lò xo 2 và lò xo 2 dãn ra (dài hơn lò xo 1/3).
- MS2: click radio "Moon" (619,296). **Pass:** chấm radio chuyển sang Moon.
- MS3: click checkbox "Stopwatch" (532,369). **Pass:** đồng hồ bấm giờ hiện ra.

### normal-modes (500×375, AS3) — "Vary the number of masses, set the initial conditions, and watch the system evolve"
- NM1: kéo mass 1 (107,100)→(107,60). **Pass:** mass 1 dịch lên (lệch khỏi đường lò xo).
- NM2: click "Start" (462,44). **Pass:** chữ "PAUSED" biến mất và vị trí các mass khác ảnh trước.
- NM3: kéo slider amplitude mode 1 (136,265)→(136,225). **Pass:** tay nắm slider dời lên và cấu hình mass khác ảnh trước.

### radiating-charge (500×375, AS3) — "Watch radiation propagate outward at the speed of light as you wiggle the charge"
- RC1: kéo điện tích (250,187)→(150,187). **Pass:** điện tích dời sang trái và đường sức có chỗ gấp/bẻ (kink) hoặc tâm đường sức dời theo.
- RC2: click radio "Sinusoidal" (411,113). **Pass:** radio được chọn và đường sức có dạng sóng/gợn.
- RC3: click checkbox "Show velocity" (406,173). **Pass:** checkbox tick và có mũi tên vận tốc trên điện tích.

### resonance (500×375, AS3) — "Vary the driving frequency and amplitude, the damping constant, and the mass and spring constant"
- RS1: kéo slider "Number of Resonators" (410,66)→(450,66). **Pass:** có thêm resonator (>1) trên driver.
- RS2: kéo slider amplitude (260,292)→(300,292). **Pass:** giá trị ô amplitude khác 0.50.
- RS3: click checkbox "Ruler" (435,267). **Pass:** thước đo hiện ra.

### stern-gerlach (800×640) — "The classic Stern-Gerlach Experiment shows that atoms have a property called spin"
- SG1: click "Fire Atom" (91,313), chờ 3 s. **Pass:** một bộ đếm (0 trên/dưới tại ~(400,460)/(400,563)) tăng lên.
- SG2: click "AutoFire" (76,348), chờ 4 s. **Pass:** tổng bộ đếm tăng thêm ≥ 2.
- SG3: click radio "2" magnets (339,98). **Pass:** xuất hiện nam châm thứ hai.

## Curator minutes
Ghi theo đồng hồ: thời gian thiết kế nhiệm vụ (xem UI, chọn toạ độ) + chạy + review ảnh, chia đều theo sim nếu làm theo lô (ghi rõ là ước tính phân bổ).

## Deviation 1 — 2026-11-26 05:45Z (thêm sau lần chạy `out-func`; phần trên không sửa)
- Ghi chú thời gian: tệp này thực tế được ghi ~05:32Z (lần chạy `out-func` bắt đầu 05:32:59Z), không phải "~05:35Z" như dòng đầu.
- Lần chạy `out-func` có 4 nhiệm vụ `harness-fail` vì layout của SWF đổi sau một nhiệm vụ trước (toạ độ đăng ký dựa trên layout ban đầu): ES2 (sau Play, ô nhập/nút Enter dời lên ~y=378), ES3 (màn chơi không có nút Game Rules), NM3 (NM1 đã dời tay nắm slider mode 1 lên y≈247), RC3 (chọn Sinusoidal làm panel mở rộng, "Show velocity" dời xuống y≈229).
- Chạy lại (`out-func2`) toàn bộ chuỗi của 3 sim này với **cùng tiêu chí pass**, chỉ sửa toạ độ:
  - ES2: click ô nhập (80,377), gõ "5", click Enter (176,379).
  - ES3: click "End Game" (295,428), chờ, rồi click "Game Rules" (556,392). Pass như cũ: văn bản luật chơi hiện ra.
  - NM3: kéo (136,247)→(136,215).
  - RC3: click (406,229).
- Kết quả của lần chạy lại được báo cáo tách riêng khỏi lần chạy đầu.
- Sửa thời gian: Deviation 1 thực tế được ghi ~05:39Z (trước lần chạy `out-func2`, kết thúc 05:40:21Z), không phải 05:45Z.

## Deviation 2 — 2026-11-26 ~05:43Z (sau `out-func2`, trước `out-func3`)
- `out-func2`/estimation không hợp lệ vì lỗi harness: click focus của setup (320,283) nằm trên nút "Train" ẩn dưới hộp thoại; Ruffle có lúc nuốt click đầu (focus), có lúc không, nên màn hình sau setup khác nhau giữa các lần chạy (`out-func`: màn Train; `out-func2`: màn tiêu đề).
- `out-func3` (chỉ estimation): setup = click focus (600,450) vùng trống → click "Agree" (320,343) → click "Train" (313,292) để tới đúng màn hình đã dùng khi đăng ký nhiệm vụ. ES1/ES2/ES3 dùng toạ độ của Deviation 1, tiêu chí pass không đổi.

## Deviation 3 — 2026-11-26 ~05:43Z (sau `out-func3`, trước `out-func4`)
- `out-func3`: ES3 không đạt vì màn "Game over" (sau End Game) không có nút Game Rules → lỗi thiết kế nhiệm vụ, không quy cho Ruffle. Lần thử cuối cùng `out-func4`: thêm click "Train" (90,71) trước "Game Rules" (556,392). Nếu vẫn không đạt → ES3 = CHƯA RÕ, không thử thêm.
