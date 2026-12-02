# Voice Coverage Audit — Top & Bottom Rows (v8)

Audit of every head-pointer control in the Voice Studio top row (`STUDIO_TOOLBAR` + `Stop`) and bottom row (`PALETTE.colours`, `PALETTE.widths`, `Tô màu`, `Tẩy hình`, `Tẩy nét`) against `apps/web/src/model/voiceIntent.ts` and `apps/web/src/core/session.ts`.

## Top row

| Control ID | Label | Vietnamese phrases | English phrases | Status |
|---|---|---|---|---|
| `control:recentre` | Căn giữa | `căn giữa` | `recenter`, `recentre`, `center`, `centre` | Existing |
| `control:tool:Move` | Di chuyển | `di chuyển` | `move`, `move tool` | **Added** (`move` intent) |
| `control:line` | Đường | `đường thẳng`, `đoạn thẳng` | `line`, `straight line` | Existing (`đường` alone stays excluded by anti-chatter test) |
| `control:tool:Circle` | Tròn | `hình tròn`, `vòng tròn` | `circle` | Existing (`tròn` alone stays excluded by anti-chatter test) |
| `control:tool:Rect` | Chữ nhật | `hình chữ nhật`, `chữ nhật` | `rectangle`, `rect` | Existing + **Added** `chữ nhật` |
| `control:tool:Free` | Bút chì | `bút chì`, `vẽ tự do`, `bút vẽ` | `pencil`, `freehand`, `draw freehand` | Existing |
| `control:shapes` | Hình mẫu | `hình mẫu` (+ all 14 shapes inside) | `shapes`, `shape menu`, `preset shapes`, `more shapes` | Existing |
| `control:undo` | Hoàn tác / Hủy | `hoàn tác`, `quay lại` / `hủy`, `huỷ` | `undo`, `go back` / `cancel` | Existing |
| `control:redo` | Làm lại | `làm lại` | `redo` | Existing |
| `control:clutch` | Giữ trỏ / Thả trỏ | `giữ`, `giữ trỏ`, `khóa con trỏ`, `khoá con trỏ` / `thả`, `thả trỏ`, `mở khóa`, `mở khoá` | `hold`, `lock`, `lock cursor` / `release`, `unlock`, `unlock cursor` | Existing + **Added** `giữ trỏ`, `thả trỏ`, `khóa/khoá con trỏ`, `mở khóa/khoá` |
| `control:export` | Xuất PNG | `xuất ảnh`, `lưu ảnh`, `xuất hình` | `export`, `export png`, `save image`, `export image` | **Added** (`export` intent) |
| `control:pause` | Nghỉ / Tiếp tục | `tạm nghỉ` / `tiếp tục` | `rest`, `pause` / `resume` | Existing |
| `control:help` | Hướng dẫn | `bật hướng dẫn`, `tắt hướng dẫn` | `guide on`, `show guide`, `turn on guide`, `guide off`, `hide guide`, `turn off guide` | Existing |
| `control:stop-camera-mic` | Stop | — (mouse-only by rule) | — (mouse-only by rule) | Excluded per `INTERACTION-FROZEN.md` |

## Bottom row

| Control ID | Label | Vietnamese phrases | English phrases | Status |
|---|---|---|---|---|
| `control:colour:#EA580C` | Cam | `màu cam` | `color orange`, `colour orange` | Existing |
| `control:colour:#7C3AED` | Tím | `màu tím` | `color purple`, `colour purple` | Existing |
| `control:colour:#16A34A` | Xanh lá | `màu xanh lá`, `màu xanh lá cây`, `màu lục` | `color green`, `colour green` | Existing |
| `control:colour:#1B1B1F` | Đen | `màu đen` | `color black`, `colour black` | Existing |
| `control:colour:#DC2626` | Đỏ | `màu đỏ` | `color red`, `colour red` | Existing |
| `control:colour:#2563EB` | Xanh dương | `màu xanh`, `màu xanh dương`, `màu xanh nước biển`, `màu xanh da trời`, `màu lam` | `color blue`, `colour blue` | Updated (`màu xanh` → `blue`, `màu xanh lá` stays `green`) |
| `control:colour:#CA8A04` | Vàng | `màu vàng` | `color yellow`, `colour yellow` | Existing |
| `control:colour:#DB2777` | Hồng | `màu hồng` | `color pink`, `colour pink` | Existing |
| `control:width:3` | Mảnh | `nét mảnh`, `nét nhỏ` | `thin line`, `thin stroke`, `thin width` | Existing |
| `control:width:8` | Vừa | `nét vừa` | `medium line`, `medium stroke`, `medium width` | Existing |
| `control:width:16` | Đậm | `nét đậm`, `nét to`, `nét dày` | `thick line`, `thick stroke`, `thick width` | Existing |
| `control:width:32` | Rất đậm | `nét rất đậm`, `nét rất to` | `extra thick line`, `extra thick stroke`, `extra thick width`, `very thick line`, `very thick stroke` | Existing |
| `control:tool:Fill` | Tô màu | `tô màu`, `đổ màu` | `fill`, `paint bucket` | **Added** (`fill` intent) |
| `control:tool:EraseShape` | Tẩy hình | `tẩy hình` | `erase shape`, `delete shape`, `shape eraser` | Existing |
| `control:tool:ErasePen` | Tẩy nét | `tẩy nét` | `erase stroke`, `eraser pen`, `pen eraser`, `eraser` | Existing |
