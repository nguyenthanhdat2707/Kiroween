# 03 — Kiến trúc

| | |
|---|---|
| Trạng thái | ⏸ Phụ thuộc D-11, D-12, D-13, D-14 (gate G2) |
| Spec kỹ thuật | [design.md · Architecture](../../.kiro/specs/vocal-joystick/design.md#architecture), [Design decisions](../../.kiro/specs/vocal-joystick/design.md#design-decisions), [Components and Interfaces](../../.kiro/specs/vocal-joystick/design.md#components-and-interfaces) |
| Nguồn đề xuất | `docs/clarification/architecture/STACK.md` (Codex gpt-6.2-sol, effort high), ADR-001 → ADR-007, review `architecture/review.json` (Kiro sonnet: 1 block, 7 concern) |
| spec-hash lúc viết | design `1f916d3bcca4` |

## 1. Hình dung toàn hệ thống

Ứng dụng là một **trang web tĩnh**: không có server, không có backend. Mã nguồn chia hai phần:

- **`@vj/dsp`** (`packages/vj-dsp`) là phần toán thuần TypeScript: cắt khung, MFCC, phân loại, gate, tốc độ, hiệu chỉnh, chấm điểm. Không đụng tới trình duyệt, nên chạy được cả trên Node để test.
- **`apps/web`** là phần trình duyệt: thu âm, màn hình, con trỏ, canvas vẽ, lưu hồ sơ.

```mermaid
graph TB
    subgraph Trình duyệt
        MIC[Microphone<br/>AEC/NS/AGC tắt] --> WL[AudioWorklet<br/>luồng âm thanh: chỉ chép mẫu]
        WL -->|khối 128 mẫu + thời điểm| FS[FrameSource<br/>luồng chính]
        FS --> DSP1[@vj/dsp<br/>khung · MFCC · độ to]
        DSP1 --> FP[FrameProcessor<br/>phân loại · 2 gate · vận tốc]
        FP --> APP[App: con trỏ · dwell · vẽ · Fitts]
        APP --> UI[Màn hình DOM + Canvas 2D]
        APP <--> ST[(localStorage<br/>hồ sơ giọng + cài đặt)]
        RED[AppMode reducer<br/>màn hình · mic · Draw/Move · Freeze] --- APP
    end
    subgraph Node - chỉ để test và đo
        WAV[Bản ghi WAV + nhãn] --> DSP2[cùng @vj/dsp]
        DSP2 --> REP[Độ chính xác · tinh chỉnh ngưỡng · verdict]
    end
```

**Điểm then chốt:** trình duyệt và Node gọi **cùng một đoạn code** `@vj/dsp`. Vì vậy con số độ chính xác đo trên Node áp dụng được cho ứng dụng thật (D-13).

## 2. Các khối và ranh giới

| Khối | Đường dẫn | Làm gì | Không được làm |
|---|---|---|---|
| DSP thuần | `packages/vj-dsp/src/` | framer, mfcc, energy, gaussian, gates, velocity, runtime, calibration, separability, profile, wav, labelTrack, evaluation, verdict, tuning, fitts | Gọi DOM, Web Audio, đồng hồ hệ thống |
| Âm thanh | `apps/web/src/audio/` | `createMicFrameSource` (mic thật), `createArrayFrameSource` (mảng mẫu, để test) có cùng giao diện `FrameSource` | Tự phân loại |
| Pipeline, hiệu chỉnh | `apps/web/src/pipeline/`, `calibration/` | Nối `FrameSource` với `@vj/dsp`; nhận đồng hồ qua tham số (`now`) | Giữ trạng thái màn hình |
| Lõi ứng dụng | `apps/web/src/core/`, `draw/`, `fitts/`, `storage/` | Reducer `AppMode`, dwell, con trỏ, nét vẽ, lượt Fitts, lưu hồ sơ | |
| Giao diện | `apps/web/src/ui/`, `theme/` | Màn hình, token màu; `theme/` không import gì ngoài thư mục của nó (R11.9) | Đọc thẳng trạng thái nội bộ của controller |
| Công cụ test | `tools/harness/`, `packages/*/test/`, `apps/web/e2e/` | Ghi âm ngày 1, fixture, property test, Playwright | — chỉ Kiro `vj-test-builder` được sửa |

## 3. Một khung âm thanh đi qua hệ thống

```mermaid
sequenceDiagram
    participant Mic
    participant W as AudioWorklet
    participant S as FrameSource
    participant P as FrameProcessor
    participant A as App
    Mic->>W: mẫu 16 kHz
    W->>S: khối 128 mẫu + thời điểm âm thanh
    S->>S: đủ 400 mẫu → 1 khung (mỗi 160 mẫu = 10 ms)
    S->>P: RawFrame (mẫu gốc, đã nhấn, độ to dB, MFCC, queueMs)
    P->>P: xác suất 4 âm → gate im lặng → gate tin cậy → vận tốc
    P->>A: quyết định + độ trễ từng phần
    A->>A: dịch con trỏ, cập nhật dwell, vẽ
```

**Ngân sách độ trễ** (R3.7):

| Phần | Định nghĩa | Spike đo được (p95) |
|---|---|---|
| Đệm khung | 25 ms, hằng số (400 mẫu ở 16 kHz) | 25 ms |
| Hàng đợi | từ mẫu cuối của khung tới lúc luồng chính nhận | ✅ ~16 ms |
| Xử lý | MFCC + phân loại + vận tốc | ✅ ~2 ms (lớn nhất 48,8 ms) |
| **Tổng** | gate yêu cầu ≤ 100 ms | ✅ ~43 ms (mic giả, headless) |

Không tính độ trễ phần cứng và hệ điều hành (spike không đo; ước 10–40 ms, ❓).

⚠️ Review kiến trúc tìm ra một lỗi block ở đây: contract `RawFrame` thiếu thời điểm nhận, nên phần "xử lý" bị tính thiếu → **D-14**.

## 4. Trạng thái ứng dụng

Một reducer thuần `transition(mode, event)` quyết định màn hình, trạng thái mic, có hồ sơ hay chưa, Draw/Move, Freeze. Trạng thái thay đổi theo từng khung (vị trí con trỏ, tiến trình dwell, nét đang vẽ) nằm trong controller riêng, không đi qua reducer.

```mermaid
stateDiagram-v2
    [*] --> idle
    idle --> micStarting: bấm Start Mic
    micStarting --> calibrating: chưa có hồ sơ
    micStarting --> ready: đã có hồ sơ
    micStarting --> error: bị từ chối quyền / không có mic
    calibrating --> ready: 4 âm đạt
    calibrating --> error: thu lại vẫn hỏng
    ready --> running: vào Voice Studio / Fitts
    running --> stalled: không có âm thanh > 500 ms
    stalled --> running: âm thanh quay lại
    running --> idle: Stop Mic
    ready --> idle: Stop Mic
```

Tại sao không dùng thư viện quản lý state (Redux, XState): ba màn hình và vài sự kiện chưa đủ phức tạp; reducer thuần test bằng property test dễ hơn (ADR-004).

## 5. Lưu trữ và quyền riêng tư

| Dữ liệu | Ở đâu | Tồn tại bao lâu |
|---|---|---|
| Hồ sơ giọng (trung bình, phương sai, mức im lặng, hướng) | `localStorage`, khoá `vj.profile.v1` | Tới khi người dùng xoá |
| Cài đặt giao diện | `localStorage`, `vj.settings.v1` | Tới khi người dùng xoá |
| Mẫu âm thanh, MFCC | Bộ nhớ, chỉ trong đường xử lý | Bỏ ngay sau khi dùng |
| Nét vẽ, log Fitts | Bộ nhớ | Mất khi đóng trang; PNG chỉ tạo khi người dùng chọn Export |
| Log chẩn đoán | Bộ nhớ, có giới hạn, chỉ bật bằng `?probe=1` | Không gửi đi |

Không có request mạng nào mang dữ liệu sinh từ âm thanh (R12.2), và Playwright kiểm tra điều này.

## 6. Công nghệ

| Hạng mục | Chọn | Phương án khác đã xét | Lý do chọn | Đổi khi nào |
|---|---|---|---|---|
| Kiến trúc | App tĩnh + gói DSP thuần | Một file như spike; worker làm trung tâm | Test DSP trên Node, ranh giới rõ | Một màn hình liên tục trễ > 100 ms và tách luồng được chứng minh là sửa được |
| Framework | **Không**: TS + DOM | Web Components, Lit, Preact, React, Svelte, Solid | 3 màn hình không bù được chi phí mô hình lập trình thứ hai | Cần nhúng widget vào trang khác, hoặc UI lớn lên nhiều |
| Component | Nút HTML native + vòng dwell DOM, canvas để vẽ | Radix (cần React); UI toàn canvas | Khả năng tiếp cận có sẵn | Cần widget phức tạp mà native không có |
| Style | CSS custom properties từ một nguồn token | CSS Modules, Tailwind, CSS-in-JS | Không cần build CSS; kiểm tương phản bằng test | Nhiều theme hoặc nhiều app |
| Âm thanh/DSP | AudioWorklet thu âm, DSP port spike chạy luồng chính | DSP trong worklet, Worker, WASM, Meyda | ✅ parity 4,2e-6 với spike; xử lý ~2 ms | p95 > 100 ms trên máy demo sau khi đã loại phần UI |
| State | Reducer thuần + state cục bộ của controller | Store tự viết, XState, Redux Toolkit | Dễ test, không phát mỗi khung tới mọi view | Luồng trạng thái lồng nhau khó kiểm |
| Test | Vitest + fast-check + Playwright (Chromium mic giả) + Node replay | `node:test`; chỉ Playwright | Đủ property test, parity, trình duyệt thật | — |
| Build | Vite + npm workspaces, Node 26, `tsc --noEmit` riêng | pnpm; tự build | Đơn giản, một lockfile | Vercel không build được Node 26 |
| Deploy | Vercel tĩnh | GitHub Pages; S3 + CloudFront (sau) | HTTPS sẵn (mic cần HTTPS) | Sau ngày nộp nếu chuyển AWS |
| Chẩn đoán | HUD trạng thái + probe cục bộ bật bằng `?probe=1` | Log console mỗi khung; SDK telemetry | Không ảnh hưởng nhịp khung, không gửi dữ liệu | — |

**Dependency:** 0 gói chạy ở trình duyệt; 6 gói phát triển (`typescript`, `vite`, `vitest`, `fast-check`, `@playwright/test`, `@types/node`). Thêm gói mới phải có lý do và một D-xx được duyệt.

Điểm số 1–5 chi tiết cho 42 phương án: `docs/clarification/architecture/STACK.md` §2. Review kiến trúc đề nghị bỏ bảng điểm vì các con số đều là ước lượng; ở đây chỉ giữ lý do.

## 7. Quy ước code (đề xuất đưa vào steering và AGENTS.md)

- Mỗi đơn vị việc là một task trong spec, chỉ sửa các đường dẫn trong `Owns:` của task.
- Import gói DSP chỉ qua `@vj/dsp`. `theme/` không import ra ngoài.
- Tên: hàm và file `lowerCamelCase`, kiểu `PascalCase`, hằng `UPPER_SNAKE_CASE`, CSS `kebab-case`. Đơn vị nằm trong tên: `queueMs`, `energyDb`, `startSample`.
- Không dùng `any`. Gate có thêm bước kiểm tra bằng `grep`, theo đề xuất của review.
- Test: `*.test.ts` (Vitest), `*.spec.ts` (Playwright). Mỗi property một test, có chú thích `// Feature: vocal-joystick, Property N`, `numRuns: 100`, `seed: 20261129`.
- Log chẩn đoán có cấu trúc, cục bộ, có giới hạn; không log mỗi khung ra console.

## 8. Việc phải làm thêm theo review kiến trúc

| Mức | Vấn đề | Đề xuất | Quyết định |
|---|---|---|---|
| block | `RawFrame` thiếu thời điểm nhận → độ trễ bị báo thấp | Thêm `receivedAtMs` | D-14 |
| concern | Đo timing song song làm sai số | Khoá (`flock`) bước trình duyệt trong gate | đưa vào G4 |
| concern | Vercel có hỗ trợ Node 26? | Kiểm ngày 1; nếu không, đặt `engines` về bản Vercel nhận | đưa vào G4 |
| concern | Bản ghi giọng có thể bị commit | `.gitignore` cho `tools/harness/fixtures/owner/` và `proxy/` | đưa vào G4 |
| concern | Fixture parity copy từ Hillenbrand (giấy phép ❓) | Sinh PCM tổng hợp, kết quả tham chiếu tính bằng spike | đưa vào G4 |
| concern | Thay đổi spec nằm rải rác | Một bảng "thay đổi spec bắt buộc" | thuộc D-17/G4 |
| concern | `any` không bị chặn | Thêm bước grep vào gate | đưa vào G4 |
| concern | `queueMs` âm | Kẹp về 0 và đếm | D-14 |

## Ý kiến chủ dự án

> _…_
