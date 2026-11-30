# CD · Thiết kế khóa con trỏ, lịch sử hình và phân đoạn âm H4

1. **SUY LUẬN** · Dùng dịch chuyển tương đối theo góc đầu với gain của H4. `ee` khóa ở điểm đã chốt, rồi `ee` nhả khi đầu ổn định ở tư thế mới. `oo` cũng hủy khóa, giữ nguyên phần vẽ.
2. **SUY LUẬN** · Giữ ba âm `ah/ee/oo` và một cử chỉ mở–khép hàm. Menu chuyển sang nút cố định. Khi khóa, dấu neo ở yên và hình đang xem trước còn nguyên ngay cả khi mất mặt.
3. **SUY LUẬN** · Undo xóa một hình đã lưu khi Move. Lịch sử cho xem trước và xóa nhiều hình bằng một xác nhận. Làm lại khôi phục đúng thao tác trước, kể cả một lô.
4. **ĐÃ XÁC MINH** · H4 mở và đóng burst theo năng lượng. Bước dạy nhận burst trước ngưỡng SFM 0,5. Hai lần dạy 0/5 chặn lệnh trước khi runtime kịp xét SFM.
5. **GIẢ THUYẾT** · Phân đoạn theo chuỗi có cao độ, đo SFM so với nền và cho thấy nhãn đang nghe độc lập với kết quả lệnh. Chốt ngưỡng sau bài thử mưa/quạt tối đa 10 phút.

## Quyết định chính

| Vấn đề | Quyết định | Căn cứ và đánh đổi |
|---|---|---|
| Quay về nhìn màn hình làm con trỏ chạy theo đầu | Tách mặt phẳng điều khiển khỏi vị trí tuyệt đối màn hình. Dùng delta tư thế đã lọc, đặt lại delta tại điểm giữ. | **TRẢI NGHIỆM NGƯỜI DÙNG** · Quay sang phải đến mức khó thấy màn hình. **ĐÃ XÁC MINH** · Tracky Mouse cộng delta vào vị trí khi điều khiển trực tiếp và không pause. **SUY LUẬN** · Giữ gain và bộ lọc cũ trong vòng thử đầu giúp cô lập thay đổi. Cần đo số lần phải khóa khi đi qua cả chiều rộng. [Tracky Mouse](https://github.com/1j01/tracky-mouse/blob/main/core/src/tracky-mouse.js#L1290-L1304) · [cập nhật khi không pause](https://github.com/1j01/tracky-mouse/blob/main/core/src/tracky-mouse.js#L1418-L1427) |
| Khóa trước khi quay đầu, vẫn cần mở Menu | Dành `ee` cho khóa/nhả. `ah` xác nhận nút **Menu** luôn hiện, rồi chọn mục như cũ. Chuột và bàn phím có nút **Khóa/Nhả** và **Menu** cố định. | **SUY LUẬN** · Khóa trong một âm ở mọi vị trí canvas, tránh phải rê ra nút để khóa ở mép. Đường Menu bằng nút đã có trong thiết kế câm. Trade-off là mất phím tắt giọng để mở Menu cạnh con trỏ. [Thiết kế R2](../../2026-11-30-multimodal-vj/r2/final-design.md#L9-L20) |
| Mất mặt trong lúc người dùng cố ý khóa | Held giữ điểm neo và A, chỉ cập nhật khả năng nhả. Mất mặt hoặc quay ra ngoài khi đang Tracking vẫn kích hoạt bảo vệ và Nghỉ. | **SUY LUẬN** · Tách việc giữ chủ động khỏi mất theo dõi tránh hủy nét khi người dùng chỉ đổi tư thế. Vẫn chặn lệnh ở thời điểm thiếu mặt. [H4 hiện tại](../../../../docs/experiments/h4/app.js#L315-L334) |
| Xóa quá nhiều hoặc xóa nhầm | Cancel theo lớp, mỗi lệnh đúng một hành động. Lịch sử theo giao dịch, có danh sách xem trước và redo. | **ĐÃ XÁC MINH** · tldraw dùng marks để gom một tương tác thành một undo và cặp stack, xóa redo khi phát sinh chỉnh sửa mới. **SUY LUẬN** · H4 chỉ thêm hình, nên tận dụng danh sách hình có thứ tự cùng lô redo; không cần nhập SDK. [tldraw](https://tldraw.dev/sdk-features/history#marks-and-stopping-points) |
| Nền mưa kéo dài, nhận `ah` thất bại | Năng lượng kiểm tra SNR để bắt đầu/giữ tiếng, YIN xác định biên burst. SFM so với trung vị nền; chỉ xét nếu nền có đủ bằng chứng. | **ĐÃ XÁC MINH** · SFM benchmark là trung bình nhân/chia trung bình cộng phổ **biên độ**, dù hàm tính từ FFT power qua căn bậc hai. **GIẢ THUYẾT** · Chênh lệch nền–burst hữu ích khi nền mưa phẳng; cần đo ngay cả khi dạy qua. [H4 voice và SFM](../../../../docs/experiments/h4/voicing.js#L49-L84) |

## Con trỏ và bộ giảm trạng thái

Hai nhóm trạng thái độc lập. `Draw = Move | Armed(tool) | Preview(tool,A)`. `Pointer = Tracking | Held | Reanchor(from) | SafetyHold | Rest(reason) | Inactive`. `Overlay = None | Menu | History(n, revision)` chỉ mở khi Tracking. `Voice` và `VoiceRest` là nguồn lệnh người dùng chọn, độc lập với `Rest` là trạng thái an toàn. Khi `Held` hoặc `Reanchor`, giữ `Draw` nguyên và đóng băng điểm B của Preview tại điểm giữ. `Rest` ngoài Held hủy A và overlay, về Move, giữ hình đã lưu. Pause thủ công luôn hủy A và buộc chọn nút **Tiếp tục** mới thoát Rest. Tự vào Rest vì mất mặt/quay đầu có thể tự thoát qua cửa sổ ổn định 1 s tại vị trí cuối.

Tách **tâm kiểm tra mặt** (pose hiệu chỉnh, chỉ đổi bằng hiệu chỉnh rõ ràng) khỏi **góc trước của chuỗi delta** (đổi lúc nhả). Nếu dùng một tâm cho cả hai, việc nhả có thể dịch cả vùng an toàn. Dùng gain `W/(2*22°)` và `H/(10°+14°)`. Các delta là chênh lệch tư thế lọc, không cộng lượng quay khỏi tư thế trung tính mỗi frame. Giữ đầu yên không tạo chuyển động liên tục. Giá trị đích nội bộ bị kẹp ở mép ngay mỗi bước và vẫn ghi mẫu góc mới, tránh tích lũy vượt biên khiến lần quay ngược phải trả nợ. Giữ leash 4 px; không cộng delta từ vị trí bị magnet dịch. Lúc nhả, dùng cùng hệ tọa độ với điểm hiển thị đã khóa, reset leash, reset One Euro cả đạo hàm, và bỏ magnet trong mẫu khởi tạo. Khi head mapper bắt đầu cập nhật lại, chỉ snap trên mục tiêu hiện hợp lệ, sau khi rời điểm neo hơn leash.

**Dòng thao tác** · Nói `ee` tại điểm mong muốn → chờ thấy dấu khóa → quay trở lại tư thế nhìn rõ và nhìn vào điểm đã khóa → nói `ee` → giữ yên đến khi nhả. Ứng viên khóa lấy `latch(onset−100ms)`. Nếu ra ngoài vùng hợp lệ trước khi lệnh kết thúc, ứng viên hết hiệu lực và bảo vệ đóng băng vị trí cuối. Khi nhả, chỉ cần evidence mặt/miệng mới hợp lệ và không cần hit-test tại điểm khóa. `Reanchor` thu tư thế **sau** khi settle và khi miệng đã khép, để chuyển động hàm trong `ee` không dịch điểm bắt đầu. Hết 7 s hoặc `oo` trong Reanchor trả về Held nếu bắt đầu từ Held. Không tự nhả Held. Khi chờ nhả, việc mất mặt xóa cửa sổ ổn định; giữ nguyên điểm neo.

Trong VoiceRest, hàm câm dùng cùng ý nghĩa **Xác nhận**. Khi đã Held bằng nút gốc, nhãn duy nhất cho xác nhận là **Nhả khóa**, dưới cùng gate câm. Bản đầu chưa có cử chỉ câm để **bắt đầu** khóa ở bất kỳ điểm nào. Nếu đây là điều kiện demo, thử sau khi đo nhánh giọng: nút hiển thị **Khóa ở điểm kế tiếp**, xác nhận bằng hàm câm để arm, thao tác hàm câm kế tiếp khóa đúng tại latch thay vì đặt A/B. Nhánh đó cần trạng thái chờ và cổng hủy riêng, nằm ngoài bảng v1.

### Bảng phân giải lệnh

Mỗi ô là kết quả tối đa của một lệnh đã qua fusion. Khi Voice, bỏ qua hàm câm. Khi VoiceRest, bỏ qua ba nhãn có tiếng. Dấu “—” giữ nguyên trạng thái và hình. Menu, History, Held và Reanchor đều bật chỉ dẫn tại chỗ. “Xác nhận” trong bảng chọn đúng `targetId` latched; mọi mục tiêu nền vô hiệu khi có overlay. Khi mất mặt, ngoài vùng an toàn, hoặc có gián đoạn audio, đường giọng/câm ngừng settle; chuột/bàn phím luôn có hành động UI tương ứng khi nút khả dụng.

| Trạng thái hiện tại | `ah` · Xác nhận | `ee` · Khóa/Nhả | `oo` · Hủy/Undo | Hàm câm · Xác nhận |
|---|---|---|---|---|
| Tracking / Move | Chọn nút trúng. Canvas trống → Move. | Held tại latch | Undo 1 hình; trống thì báo “Chưa có hình”. | Như `ah` |
| Tracking / Armed | Canvas hợp lệ → Preview(A); nút trúng → hành động nút. | Held / Armed | Move | Như `ah` |
| Tracking / Preview | Canvas B hợp lệ → lưu 1 hình rồi Move; B lỗi giữ A; nút trúng → hành động nút. | Held / Preview(A) | Move, hủy A | Như `ah` |
| Tracking / Menu | Chọn công cụ, kiểu nét, Lịch sử hoặc Đóng. Chọn kiểu nét giữ A; đổi công cụ đặt Armed mới hoặc Move. | — | Đóng Menu, giữ Draw | Như `ah` |
| Tracking / History | Ở mục trúng, đổi N, xác nhận Undo N/Làm lại, hoặc đóng. | — | Đóng History, giữ hình | Như `ah` |
| Held | — | Reanchor(Held) | Reanchor(Held), giữ A và lịch sử | Reanchor(Held) |
| Reanchor(Held) | — | — | Trả về Held | — |
| SafetyHold, Rest, Reanchor từ Rest, Inactive | — | — | — | — |

History chỉ mở khi Move. Nút **Undo** cố định vẫn phản ánh ưu tiên hiện tại, đổi nhãn thành **Hủy khóa**, **Hủy menu** hoặc **Hủy hình đang tạo** khi cần. Với nút native, Hủy ở Reanchor(Held) quay về Held, Hủy ở Reanchor(Rest) quay về Rest. Với Menu/History, đóng đi về lớp canvas tương ứng; không mở lại Menu sau History. Không thể đồng thời Held và có Overlay. Một lệnh có đúng một nguồn, một ID, một snapshot của state/target, và một nhánh trong bảng. Dispatch ưu tiên invalidation cùng thời điểm trước settlement, lưu ID đã tiêu thụ trước khi phát hiệu ứng, advance context trước khi nhận thêm lệnh. Không chạy cùng một event qua lớp dưới khi lớp ưu tiên vừa đổi.

Nút **Khóa/Nhả** gốc dùng tọa độ hiển thị cuối để khóa, kể cả khi bàn phím kích hoạt nút và focus ở dock. Nút chỉ khóa khi Tracking, đủ dữ liệu vị trí và không có overlay. Trong Held, nút Nhả cho phép bắt đầu Reanchor dù lúc bấm chưa có mặt, sau đó chờ mẫu hợp lệ hoặc hết hạn. Nút **Tạm dừng** luôn ưu tiên khi đã khởi động, còn **Tiếp tục** trong Rest thủ công dùng Reanchor từ vị trí cuối. Nút gốc dành cho điều khiển native; con trỏ đầu/hàm chỉ được route theo bảng.

Fusion hiện gộp nhiều khóa vào `lockReason` và đòi `b.latch`. Khi thêm Held, cho phép lệnh điều khiển không cần tọa độ theo nguồn và hàng hiện tại, nhưng giữ bắt buộc kiểm tra mặt, mouth evidence, audio, context và lockout. Held có thể dùng một đích điều khiển `ResumeClutch` trong snapshot, không lấy tọa độ từ cursor đang đóng băng để chọn nút dưới nó. Khi Tracking, cả `ah` và `ee` lấy mẫu con trỏ causal; `ee` cần điểm hợp lệ chứ không đòi target UI. [Điểm tích hợp H4](../../../../docs/experiments/h4/app.js#L534-L543)

### Reducer phác thảo

`video` chuyển mẫu pose có timestamp đã kiểm tra vào mapper thuần. `command` chỉ nhận quyết định fusion đã kiểm tra generation/context/layout, ID, onset, nguồn và gate. Chỉ các thay đổi ngữ nghĩa tăng context, giữ nguyên trong khi con trỏ chạy hoặc HUD thay đổi. Timer có tag và đo trên một đồng hồ đơn điệu. Khi `layout` thực sự đổi, hủy ứng viên, dùng phép đổi từ tọa độ stage chuẩn hóa cho vị trí đang giữ, rồi lập lại cửa sổ re-anchor nếu đang có. So sánh tọa độ chuẩn hóa thay vì CSS px nếu layout đổi trong lúc giữ.

```ts
function reduce(s: State, e: Event): Transition {
  if (stale(e, s)) return same(s)

  switch (e.type) {
    case "pose":
      return stepPose(s, e)
    case "face-watchdog":
    case "work-zone-deadline":
      if (s.pointer.kind === "Held" || fromHeld(s.pointer)) {
        return suspendResumeEvidence(s, e)
      }
      return updateSafetyOrEnterRest(s, e)
    case "manual-pause":
      return enterRest(s, "manual") // preserve ink, clear overlay and draft
    case "manual-resume":
      return startReanchor(s, "Rest", e.t)
    case "reanchor-deadline":
      return fromHeld(s.pointer) ? toHeld(s) : toRest(s)
    case "command": {
      if (consumed(s, e.id) || !consumeEligible(s, e)) return same(s)
      const state = consume(s, e.id)
      return route(state, e.intent, e.target, e.t)
    }
    case "native":
      return routeNative(s, e) // same semantic mutations, no mic/face gate
    case "layout":
      return syncLayoutAndInvalidate(s, e)
    case "stream-gap":
      return handleGapAndInvalidate(s, e)
  }
}

function stepPose(s: State, e: PoseEvent): Transition {
  if (s.pointer.kind === "Inactive") return same(s)
  if (s.pointer.kind === "Rest" && s.pointer.reason === "manual") {
    return same(s)
  }
  if (!freshInsideWorkZone(e, s.frontCalibration)) {
    if (s.pointer.kind === "Held" || s.pointer.kind === "Reanchor"
        || s.pointer.kind === "Rest") {
      return clearStableEvidenceAndDisableInput(s)
    }
    return holdForSafety(s, e) // tagged timer may later enter Rest
  }

  if (s.pointer.kind === "Reanchor") {
    const window = accumulateContiguousQuietPoses(s, e)
    if (!stableEnough(window)) return waitAtLockedPoint(s, window)
    // Seed at the newest pose in the stable window. Zero derivative and delta.
    return beginTrackingAt(s, s.pointer.anchor, e.pose, e.t)
  }
  if (s.pointer.kind === "Held") return recordFaceReadiness(s, e)
  if (s.pointer.kind === "Rest") return maybeAutoResumeAtLastPoint(s, e)
  if (s.pointer.kind === "SafetyHold") {
    return beginTrackingAt(s, s.pointer.anchor, e.pose, e.t)
  }
  if (s.pointer.kind !== "Tracking") return same(s)

  const angle = oneEuroStep(s.pointer.filter, e)
  const delta = gain(angle.value.minus(s.pointer.previousAngle))
  const target = clampToStage(s.pointer.internalTarget.plus(delta))
  const cursor = leash(s.pointer.unsnapped, target)
  return recordTracking(s, cursor, target, angle, e.t)
}

function route(s: State, intent: Intent, target: LatchedTarget, t: MonoMs) {
  if (intent === "cancel") {
    if (fromHeld(s.pointer)) return toHeld(s)
    if (s.pointer.kind === "Held") return startReanchor(s, "Held", t)
    if (s.pointer.kind !== "Tracking") return same(s)
    if (s.overlay.kind !== "None") return closeOverlay(s)
    if (s.draw.kind !== "Move") return clearDraft(s)
    return undoSuffix(s, 1)
  }
  if (intent === "clutch") {
    if (s.pointer.kind === "Held") return startReanchor(s, "Held", t)
    if (s.pointer.kind !== "Tracking" || s.overlay.kind !== "None") return same(s)
    return holdAt(s, target.point) // valid pointer sample even over empty canvas
  }
  if (intent === "confirm-silent" && s.pointer.kind === "Held") {
    return startReanchor(s, "Held", t)
  }
  return s.pointer.kind === "Tracking" ? confirmTarget(s, target) : same(s)
}
```

Ở `holdAt`, đóng băng chính tọa độ hiển thị trong mẫu latch; xuất marker mục tiêu lúc onset để giải thích nếu có sai khác nhỏ do người dùng di chuyển sau phát âm. `beginTrackingAt` gán `internalTarget = unsnapped = cursor = anchor` và phát mẫu đầu đúng pixel. `confirmTarget` kiểm target hợp lệ cùng context/layout, giữ B ngoài canvas là no-op, và gọi `commitShape` đúng một lần khi đạt khoảng cách hình tối thiểu hiện hành. Khóa và nhả chỉ đổi con trỏ; hình, A và kiểu nét không đổi. Candidate cũ không thể tự nhả vì epoch mới. Watchdog mất mặt chỉ phát sau mẫu hợp lệ đầu tiên. Mỗi chuyển trạng thái bị block vì tuột mặt/zone đều xóa latch và khóa settle; khoảng mất mặt dưới ngưỡng không được cộng delta qua gap đã biết.

## Undo và feedback người dùng

- **Mỗi bước** · `oo` khi Move, hoặc nút Undo, gỡ đúng hình cuối đã commit. Một Line, một Circle, hoặc một nét Freehand hoàn tất nếu sau này được hỗ trợ là một mục. A/B tạm, khóa, menu, đổi màu, đổi độ dày và di chuyển con trỏ không chiếm mục. Undo khi bảng vẽ trống giữ ink. Cancel lớp đang hoạt động khi chưa về Move xử lý một lớp theo bảng.
- **Độ sâu và thời hạn** · Undo đến đầu phiên vẽ hiện tại, không có hạn theo giây. Dùng mảng thao tác hình đang hiện có làm stack nguồn. Redo giữ các lô đã gỡ, lưu đúng IDs và z-order; undo ba hình bằng ba lệnh quay lại từng hình, undo ba hình bằng một lần xác nhận thì một redo hồi đúng lô ba hình. Commit hình mới xóa toàn bộ redo; khóa, hover, đổi kiểu, chọn N và hủy dialog giữ redo. Nút **Làm lại** dùng `ah`/hàm câm hoặc native trong History, dùng chung bộ lệnh. Tải lại phiên chỉ có lịch sử của phiên mới; PNG không lưu lịch sử.
- **Undo dài** · Thanh hiển thị năm hình gần nhất (hình nhỏ, loại và thứ tự), đánh dấu hình sau cùng sẽ mất khi Undo 1. Nhấn **Lịch sử** từ Move: mặc định N=1, có `−/+`, `+5`, `+10` và `Tất cả`, kẹp vào số thực có thể undo. Tô viền trên canvas cho đúng N mục cuối và ghi tổng số kể cả khi chỉ năm thumbnail xuất hiện. Người dùng xác nhận **Hoàn tác N hình** một lần trong panel. `oo` hoặc Đóng trước xác nhận chỉ bỏ highlight. Nhấn giữ/nói kéo dài không lặp. Có thể nói `oo` từng burst để undo nhanh từng hình. Không đặt hộp xác nhận với Undo 1 vì có redo và lệnh có đúng một bước.
- **Giao dịch** · Khi số N đang xem và revision trùng, reducer lấy đoạn `ink.slice(ink.length - n)`, gỡ khỏi đuôi, push lô vào redo, tăng revision và cập nhật panel. Native/voice cùng hàm. Revision sai đóng hoặc làm mới preview và yêu cầu xác nhận mới. Redo pop lô rồi nối lại nguyên thứ tự. Hình bị gỡ và vùng tô viền không xuất hiện trong PNG.
- **Trạng thái** · Dock cố định hiện “Đang trỏ”, “Đã khóa · ee hoặc oo để nhả”, “Giữ đầu yên để nhả”, “Chưa thấy mặt · vẫn khóa” hoặc “Nghỉ”. Đồng thời đánh dấu điểm neo bằng biểu tượng và vòng nét có độ tương phản, không dựa vào màu. Nhãn nhả phản ánh chế độ đang dùng. Khi `Preview`, A luôn còn dấu; đoạn tới B giữ nguyên khi khóa. Khi quay về mặt chưa ổn định, chỉ hiển thị ring tiến độ. Thông báo trạng thái/Undo bằng `aria-live="polite"` một lần mỗi chuyển, không phát ở mỗi hop.
- **Âm đang nghe** · Một ô luôn thấy gồm tín hiệu (`Im`, `Nền ồn`, `Có tiếng`), nhãn (`ah/ee/oo?`, `Không rõ`, `Đang dạy ah`, `Chưa có mẫu âm`) và kết quả riêng (`Đã khóa`, `Đặt A`, `Không nhận: âm quá dài`, v.v.). Cập nhật bản hiển thị theo animation frame, dùng majority/posterior trên 5 hop có voicing gần nhất và đổi nhãn sau hai cập nhật hop liên tiếp đồng thuận. Hiển thị chữ “tạm đoán”; gate vẫn quyết định sau burst và fusion. Nhãn kết quả lưu 1,5 s hoặc đến lệnh mới. Trong hiệu chỉnh chưa có classifier, hiển thị phát hiện tiếng, thời lượng, số lần đạt và nhãn đang dạy; phân biệt nhãn được yêu cầu với nhãn suy đoán. Diagnostic mở rộng có dB/threshold, YIN, SFM nền/mẫu và lý do loại.

## Âm thanh trong mưa

**ĐÃ XÁC MINH** · Hai sự kiện `cal-fail` ở bước 3 ghi 0/5, `calibration.floorDb≈−43,3`. H4 mở burst tại hop đầu có năng lượng, cập nhật `lastOpenT` và thu SFM/MFCC kể cả khi YIN mất, chỉ kết thúc sau 60 ms mất năng lượng hoặc ép đóng 1.500 ms. `calSound` nhận kết quả từ `nextBurst`, xét độ dài, phần khung hữu thanh và số đặc trưng. Do `finalizeBurst` gọi hook dạy trước SFM, veto SFM 0,5 không thể trực tiếp làm dạy 0/5. Phát hiện đỉnh voicing cao chứng minh đã có tín hiệu tuần hoàn, nhưng log không gán nhãn từng lần nói nên chưa chứng minh đó là `ah` hay có thể tách `ah` khỏi âm khác. [H4 onAudioFrame](../../../../docs/experiments/h4/app.js#L469-L509) · [finalizeBurst](../../../../docs/experiments/h4/app.js#L513-L539) · [calSound](../../../../docs/experiments/h4/tests.js#L220-L243)

**SUY LUẬN** · Hai kiểu lỗi cần xử lý riêng. Một gate năng lượng mở dai làm cửa sổ quá dài hoặc pha loãng tỷ lệ voiced, cản thu mẫu. Sau khi dạy thành công, chạy mới còn có thể vấp veto tuyệt đối 0,5. Cần thống nhất segmenter, kiểm tra thời lượng và khung huấn luyện giữa dạy và chạy. Giữ các cửa posterior/phiếu/d²/mặt/latch sau khi dạy. Đo thêm đường câm vì veto năng lượng H4 cũ cập nhật `lastEnergyT` cho cả nền mưa và làm hàm câm hỏng. [H4 hàm câm](../../../../docs/experiments/h4/app.js#L573-L606)

### Pseudocode âm thanh

```ts
function audioHop(s: AudioState, f: Hop): AudioStep {
  if (!f.warm || !f.contiguous || f.epoch !== s.epoch) {
    return clearUtteranceAndRequireFreshSilence(s)
  }

  const floor = s.run?.floorAtOnset ?? s.floor
  const loud = f.db >= floor + ENERGY_OPEN_DB
  const keepsEnergy = f.db >= floor + ENERGY_HOLD_DB
  const strong = loud && f.yinOpen >= YIN_OPEN
  const holds = keepsEnergy && f.yinHold >= YIN_HOLD

  // Snapshot last eligible voiced hop before the first hop of each new streak.
  // Silence depends on voiced evidence, including notes rejected as too long.
  const onset = updateConsecutiveStrongStreak(s, f, strong)
  const voiceSilence = updateVoiceSilenceClock(s, f, holds)
  const veto = updateSilentGestureVeto(s, f) // independent of classifier

  if (s.quarantined) {
    return stayQuarantinedUntilVoiceDrops(s, f, holds, voiceSilence, veto)
  }
  if (s.run === null && onset.count === ONSET_HOPS) {
    // If PRE_SILENCE fails, reject once and quarantine this entire utterance.
    return startAtFirstStrongHop(s, onset, voiceSilence, veto)
  }
  if (s.run !== null && holds) {
    const span = f.index - s.run.firstHop + 1
    if (span > BURST_MAX_HOPS) return rejectAndQuarantine(s, "too-long")
    return appendVoicedFeatures(s, f, span)
  }
  if (s.run !== null && hopsSinceLastVoiced(s, f) >= END_CONFIRM_HOPS) {
    return finishBurst(s.run, voiceSilence, veto)
  }
  return updateNoiseIfEligible(s, f, onset, voiceSilence, veto)
}
```

`startAtFirstStrongHop` giữ cả hai hop đầu, lấy latch ở timestamp hop thứ nhất, đóng băng floor và SFM nền hiện có. Hai hop strong liên tiếp bắt đầu đúng một run; hold dưới ngưỡng đến năm hop vẫn có thể nối lại. Offset là tâm hop giữ tiếng cuối, thời lượng là `(last-first+1)*10ms` kể cả đoạn hụt bên trong; 60 ms chờ kết thúc không tính vào burst. Đo voiced fraction bằng số hop giữ / số hop trong span. Dùng chỉ các hop giữ để tính SFM, MFCC dạy, majority, posterior và d². Ở hop 41 chỉ loại khi lại xuất hiện hop giữ, vì một âm đúng 400 ms vẫn cần 60 ms đợi. `quarantine` sau quá dài hoặc thiếu pre-silence chờ 60 ms liên tục không giữ tiếng và áp đủ pre-silence 300 ms ở lần bắt mới. Không đợi mưa giảm dưới ngưỡng mới reset. Mọi nhánh đều lưu đồng hồ hữu thanh, veto và trạng thái tiến trình đã cập nhật. Run và streak có bộ nhớ giới hạn.

**Nền** · Dạy bằng cửa sổ im 2 s, chỉ lấy frame warm, không clip, YIN hold dưới 0,72. Giữ vòng 200 hop theo thời gian thực, chỉ thêm mẫu khi không active/pending/quarantine, YIN dưới hold và đã qua 60 ms từ tiếng cuối. Mẫu quá 2 s bị loại theo dấu thời gian dù đang có ứng viên. Mỗi 100 ms, lấy p70 dB từ ít nhất 100 mẫu hợp lệ, làm mượt tăng với EMA 1 s và theo p70 mới ngay khi giảm. Giữ floor mới nhất nếu tạm thời thiếu mẫu. Khởi tạo thiếu mẫu thì hướng dẫn im lại 2 s. Không tích lũy khung hữu thanh đang dạy vào nền.

**SFM tương đối** · `B = median(SFM nền)`, `M = median(SFM các hop giữ)`. Lúc onset, chốt nền nếu cửa sổ có ≥100 mẫu SFM, `B ≥ 0,55` và `MAD(SFM nền) ≤ 0,15`. Khi tổng kết, xét SFM nếu có giá trị hợp lệ cho ≥80% hop giữ và đã có nền đạt điều kiện. **Loại nếu `M >= B - 0.10`**. Ví dụ B=0,75 → ngưỡng 0,65. Nếu dữ liệu không đủ điều kiện, dùng các gate còn lại và hiện trạng thái SFM tương ứng. Ghi `B`, `M` và lý do `flat-spectrum-relative` hoặc `sfm-skipped` khi phù hợp. [H4 seed/gate trước thay đổi](../../../../docs/experiments/h4/PROMPT-v2.md#L19-L28)

**Dạy** · Bấm bắt đầu từng âm; đếm 5 lần theo nhãn gợi ý, âm nhẹ ~250 ms. Mỗi lần chỉ thu sau khi mic warm và im có tiếng 300 ms. Dùng ngay kiểm tra chất lượng 120–400 ms, voiced fraction ≥0,60, SFM tương đối ở trên, MFCC hữu hạn và ≥6 hop usable / burst; bộ giá trị này có thể trả lỗi ngay khi run kết thúc. Khi chưa có model, bỏ kiểm posterior/phiếu/d²/latch, không phát lệnh trong lúc dạy. Sau đủ 5 lần/âm, đòi ≥50 hop hữu hạn/âm, kiểm độ tách theo spec rồi công bố cả ba nhãn cùng lúc. Với cấu hình cũ, giữ phiên bản model riêng và yêu cầu dạy lại trước khi kích hoạt gate mới vì tập đặc trưng huấn luyện đã đổi. Thông báo “thấy tiếng nhưng quá dài” hoặc “có năng lượng nhưng chưa thấy cao độ”, thay vì chỉ “không nhận”. Nếu ba lần liên tiếp trượt cùng lý do, hiện lý do và cho thử âm đang dạy thêm trong giới hạn bài thử. Không hạ ngưỡng riêng cho dạy, vì sẽ tạo mẫu dùng được khi thu nhưng không đi qua gate khi chạy.

**Veto hàm câm** · Dùng chuỗi độc lập gồm ba hop liên tiếp `YIN hold ≥0,72`, `dB ≥ nền +3`; lưu thời điểm chuỗi đầu chồng qua cửa `jaw onset−300 ms → hết giữ khép`. Không cần vượt 120 ms, thắng nhãn, hay qua SFM. Theo dõi cả tiếng quá dài. Nếu stream gap/stall hoặc thiếu coverage, không settle cử chỉ. Ba hop là giả thuyết chống xung mưa; nếu đọc thành tiếng vẫn click nhầm, giữ gate cũ ở chế độ câm hoặc bỏ demo câm cho đến khi kiểm riêng.

## Hằng số cho lượt thử đầu

| Nhóm / hằng số | Giá trị | Nguồn hoặc cách chốt |
|---|---|---|
| Gain ngang, dọc; `ONE_EURO_MIN_CUTOFF_HZ / BETA`; leash | `W/44°`, `H/24°`; 0,5 Hz / 0,05; 4 CSS px | H4 hiện hành. Gain giữ slope bản đồ cũ, hướng pitch đảo sang tọa độ y tăng xuống. |
| `TURN_LOCK_DEG`; `FACE_LOST_LOCK_MS / FACE_LOST_REST_MS`; `TURN_REST_HOLD_MS` | 28°; 120/500 ms; 1.000 ms | H4. Ra ngoài zone hoặc khung mặt báo invalid chặn ngay; watchdog cho trường hợp không có frame. |
| `REANCHOR_STABLE_MS / REANCHOR_SWING_DEG / REANCHOR_MIN_SAMPLES / REANCHOR_TIMEOUT_MS` | 250 ms / 3° từng trục / 5 / 7.000 ms | 250 ms, 5 mẫu **GIẢ THUYẾT** để thấy đáp ứng sớm; 3° H4, 7.000 ms Architecture-v2. Reset cửa sổ khi có giọng, mất mẫu mặt hoặc pose vượt biên độ. Rest tự trở lại dùng 1.000 ms. |
| Latch / marker / lockout / pre-silence | 100 / 100 / 400 / 300 ms | H4 + thời điểm fusion như Architecture-v2. Latch khóa cần mẫu có vị trí, nhả không cần hit-test. |
| `ENERGY_OPEN_DB / ENERGY_HOLD_DB`; `YIN_OPEN / YIN_HOLD` | +8/+5 dB; 0,82/0,72 | H4 giữ nguyên mức, tách điều kiện start/hold khỏi tuổi gate năng lượng. YIN 40 ms, 16 kHz, hop 10 ms, lag 40–200. |
| `ONSET_HOPS / END_CONFIRM_HOPS`; min/max; voiced fraction | 2 / 6; 12/40 hop; ≥0,60 | Hai hop onset mới, tái dùng các mốc H4 còn lại. Bỏ force-close 1.500 ms khỏi segmentation. |
| `NOISE_WINDOW_MS / UPDATE_MS / FLOOR_RISE_MS`; ngưỡng dữ liệu nền | 2.000/100/1.000 ms; ≥100 hop; p70 dB | Dùng lại cửa sổ seed/p70 và EMA H4; cập nhật đoạn nền liên tục và ngưỡng mẫu là **GIẢ THUYẾT**. |
| SFM dải, margin, min nền, MAD max và coverage min | 250–3.500 Hz; 0,10; 0,55; 0,15; 80% | Dải H4. Margin và điều kiện áp dụng **GIẢ THUYẾT**. |
| `LABEL_MAJORITY / MEAN_POSTERIOR_MIN / D2_FACTOR` | 0,60 / 0,75 / 1,5×p95 | H4, đo lại với model mới train trên hop giữ. |
| Veto hàm câm | +3 dB, YIN 0,72, 3 hop, lead 300 ms | Lead và ngưỡng YIN giữ H4, margin/độ dài là **GIẢ THUYẾT**. Giữ mở 250–600 ms và khép 100 ms. |
| Mẫu dạy / kích thước tập | 5 burst/âm, ≥6 hop hợp lệ/burst, ≥50 hop/âm | H4 giữ, phân đoạn và bộ chọn frame mới. |
| UI | 5 hop gợi ý nhãn, 2 hop đồng thuận; 1,5 s giữ kết quả; 5 thumbnail thấy ngay | **GIẢ THUYẾT** kiểm khả năng đọc và độ phản hồi. |

Giá trị H4 và Architecture-v2 có vết tại [H4 constants](../../../../docs/experiments/h4/app.js#L10-L74), [H4 calibrator](../../../../docs/experiments/h4/tests.js#L220-L243) và [Architecture v2, Scheduling constants](../../../../docs/clarification/architecture/ARCHITECTURE-v2.md#L219-L232).

## Bài thử chủ dự án · 9 phút 45 giây

Dùng laptop/camera/mic thật, điều kiện mưa hiện có hoặc cùng vị trí bật quạt. Bắt đầu ở bản tích hợp test với canvas, điều khiển native và log tĩnh cục bộ. Dùng preset năm hình cho bước lịch sử. Mỗi ngưỡng dưới đây là mục tiêu **GIẢ THUYẾT** của bài thử, không phải kết quả thực nghiệm.

| Thời gian | Thao tác | PASS |
|---|---|---|
| 0:00–2:15 | Dạy nhanh đủ ba âm và mặt/hàm, giữ nền mưa/quạt, đọc kết quả từng burst. | 5/5 mỗi âm trong 2:15, có ≥50 hop/âm. Log có floor/SFM nền và không còn `not-calibrated-sound` sau khi báo sẵn sàng. |
| 2:15–3:45 | Nói nhẹ 10 lần mỗi âm, cách khoảng 1 s. Dùng log tách nhãn ứng viên và hiệu ứng (một số âm hợp lệ không có hành động trong state hiện tại). | ≥9/10 đúng từng âm; 9/10 lần thấy nhãn tạm hoặc lý do từ chối theo âm. Nói thêm một âm kéo dài ≥1 s, không phát lệnh lặp. Âm nền không phát lệnh. |
| 3:45–6:15 | Năm chu kỳ nhắm mép phải/đáy, khóa rồi quay lại nhìn, nhả và điều chỉnh. Hai chu kỳ đang Preview(A), một chu kỳ che camera 0,6 s trong Held, một lần hủy khóa bằng `oo`. Sau đó quay ra vùng an toàn ngoài Held. | 5/5 giữ nguyên vị trí khi khóa và ở frame nhả đầu tiên (delta CSS px ≤1), đạt ≥4/5 hiệu chỉnh tới mục tiêu trong 2 s sau nhả; đạt 2/2 giữ A qua Held; 0 hình ngoài ý muốn; ngoài Held vào Nghỉ đúng quy tắc. |
| 6:15–7:45 | Năm hình đánh số, vào Preview/Menu thử `oo`, về Move, undo một, dùng History xem 3 rồi hủy, xem 3 lần nữa và xác nhận, Làm lại, undo một lần nữa rồi commit hình mới. | Lịch sử đổi theo đúng thứ tự: 5 → 5 khi hủy bản nháp/menu → 4 → 4 khi hủy History → 1 → 4 → 3 → 4. Ba ID mất đúng ba ID được tô; redo sau hình mới bị vô hiệu. |
| 7:45–9:45 | 30 s chỉ mưa/quạt, 30 s gõ phím, 30 s đọc tiếng thường trong Voice, 30 s cho bài VoiceRest: đọc 15 s, rồi mở-khép hàm câm 5 lần. | 0 commit, 0 Undo, 0 khóa/nhả ngoài ý muốn trong nền/gõ/đọc. ≥4/5 xác nhận hàm câm khi chọn nút an toàn. Lỗi thử câm không được báo như lỗi dạy Voice. |

Các ca hồi quy cho người triển khai lấy từ thiết kế này gồm cùng ID được dispatch hai lần, layout đổi giữa onset và settle, mặt mất sau onset nhưng trước `ee` settle, và chế độ câm đổi sang giọng trong lúc đóng hàm. Mỗi ca chỉ được tạo tối đa một kết quả đã được phép theo context. Với phân đoạn, tín hiệu giả 40 hop giữ tiếng cộng 6 hop mưa đủ năng lượng nhưng không có YIN chốt đúng 400 ms; hop giữ thứ 41 loại một lần; nhiễu liên tục chưa bao giờ đạt hai hop strong sinh 0 burst.

## Phụ lục bằng chứng và phần chưa xác minh

- **ĐÃ XÁC MINH · Kho lưu trữ 2026-11-30.** Đường xử lý H4 có đồng hồ worklet, raw PCM và code feedback cần chỉnh. Architecture-v2 đã tách reducer, effect tag, lịch sử latch và ưu tiên invalidation. Điểm sửa đề xuất thuộc pointer/availability, semantics R8–R10/R13–R14, segmentation/calibration R1/R3–R4. Bản báo cáo không đổi spec. [H4 app.js](../../../../docs/experiments/h4/app.js#L450-L542) · [Architecture-v2](../../../../docs/clarification/architecture/ARCHITECTURE-v2.md#L207-L217) · [Reducer hiện có](../../../../docs/clarification/architecture/ARCHITECTURE-v2.md#L244-L295)
- **ĐÃ XÁC MINH · Snapshot log đọc 2026-11-30.** SHA-256 `96fbc94c14e6b60063be0cb071ca23afde9659dffd59040bc529958d7f3db30d`, 483.770 byte. Với snapshot đó: 66 sự kiện `gate-stuck-close`, trung bình đơn giản `audioSec[*].gateOpenFrac` 59,7% (611 hàng, không trọng số theo số frame), trung vị `sfmMed` 0,768, `audioTrace` cuối phiên đỉnh YIN **show** 0,95, 1.051 record voice có thời lượng đều `not-calibrated-sound`, 265 record >400 ms. `cal-fail` bước 3 ở 212.649,3 và 423.435,4 ms. Một lỗi mặt bước 1 xảy ra trước đó. Nội dung log thay đổi qua các lần đọc, nên các thống kê trên không thay thế số 54%/37/0,99 của snapshot/phạm vi điều phối viên ghi trong prompt. Dùng trace thời gian cuối phiên không thể định vị âm từng lần dạy hoặc mô phỏng chính xác YIN open/hold. [H4 log](../../../../docs/experiments/h4/h4-log-2026-11-30T06-13-32-816Z.json)
- **ĐÃ XÁC MINH · Nguồn sơ cấp truy cập 2026-11-30.** Tracky Mouse sử dụng `headTrackingSensitivityX/Y`, `headTrackingAcceleration` cho delta và `headTiltYawRange` / `headTiltPitchRange` cho ảnh hưởng góc. Dùng ý tưởng delta, giữ gain H4; không chuyển bộ gia tốc hoặc joystick. [Tracky Mouse, mã nguồn](https://raw.githubusercontent.com/1j01/tracky-mouse/main/core/src/tracky-mouse.js)
- **ĐÃ XÁC MINH · Nguồn sơ cấp truy cập 2026-11-30.** Nancel et al. CHI 2013 §“Two-finger pad-based coarse pointing” cho phép nhấc cả hai ngón, đặt lại gần giữa vùng vật lý rồi đi tương đối tại mép. §“Head-based coarse pointing” mô tả nội suy theo góc cổ thoải mái. Nghiên cứu dùng tường hiển thị và đầu vào ngón tay/đầu theo hai tầng; không xác nhận thao tác giọng hoặc ngưỡng H4. [Bản tác giả, tr. 3](https://www.sfu.ca/~xingdong/papers/headpad.pdf#page=3)
- **ĐÃ XÁC MINH · Nguồn sơ cấp truy cập 2026-11-30.** tldraw mô tả undo theo marks, redo theo stack và `history:'ignore'` cho chuyển động cursor. Dùng mô hình giao dịch, không sao chép mã. [tldraw history](https://tldraw.dev/sdk-features/history#running-operations-with-history-options)

**Thất bại / CHƯA RÕ.** Trang Apple Head Pointer trả HTTP 429 và DOI ACM của Nancel trả 403; dùng bản tác giả của Nancel. Chưa thử mic/camera hoặc đo sai lệnh trên thiết kế mới. Không đủ ground truth trong log H4 để backtest cửa SFM hay chọn gain mới. Chế độ câm chưa có lệnh bắt đầu khóa hands-free ở điểm bất kỳ, dù có thể nhả khóa bằng hàm câm. Nếu `ee` kém tại mép sau khi gate mới đạt bài thử, ghi nhận thất bại thay vì hạ cửa mặt/miệng.
