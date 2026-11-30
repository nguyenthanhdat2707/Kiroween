# A2 — Technical Feasibility Inside the Current Architecture

**Scope:** Evaluate speech recognition, language understanding, and shape generation options against Vocal Joystick Web's architecture (`docs/spec/03-kien-truc.md`, `.kiro/specs/vocal-joystick/design.md`, `docs/interaction-research/BAO-CAO.md`) before the 2026-12-05 deadline and post-hackathon.  
**Evidence labels:** **VERIFIED** (primary docs/spec/repo code read directly) · **REPORTED** (benchmark/doc cited via search summary) · **INFERENCE** (engineering deduction from verified constraints) · **UNKNOWN** (unmeasured on target hardware).

---

## 0. Architectural Constraints Baseline

From `docs/spec/03-kien-truc.md` and `.kiro/specs/vocal-joystick/design.md` (**VERIFIED**):
- **Static, zero-backend:** Deployed on Vercel static hosting; no server, no AWS services.
- **Zero browser runtime dependencies:** 0 runtime packages (6 dev dependencies); any new runtime dependency requires justification and a decision record (`D-xx`).
- **Strict audio privacy (R12.2):** No network request may carry audio-derived data; enforced by Playwright tests.
- **Audio & latency budget (R3.7):** One `MediaStream` (`echoCancellation/noiseSuppression/autoGainControl: false`), one `AudioContext({ sampleRate: 16000 })`, AudioWorklet posting 128-sample blocks to main-thread `FrameSource` → `@vj/dsp` (25 ms frame / 10 ms hop, MFCC c1–c12, diagonal Gaussian). Gate requires p95 total latency ≤ 100 ms (spike measured ~43 ms, worst single-frame 48.8 ms).
- **State & Canvas:** Pure `AppMode` reducer (`apps/web/src/core/mode.ts`); `DrawState` holds `strokes: readonly Stroke[]` (`points: readonly Point[]`) and `undo()` pops one operation (`design.md` L493–501; `BAO-CAO.md` §5, D-18/D-19/D-20).
- **Schedule:** ~3–5 days remaining before 2026-12-05 05:00 VN; P0 VoiceDraw MVP is already estimated at ~20 hours (`BAO-CAO.md` §7).

---

## 1. Speech Recognition (ASR) in the Browser

### 1.1 Option Evaluation

| Option | Model / Download | Latency (short 1–3 s cmd) | Privacy (R12.2) | Runtime Deps | Coexistence & Constraints |
|---|---|---|---|---|---|
| **Web Speech API (default)** | 0 MB | ~300–800 ms (**REPORTED**) | **FAILS R12.2:** Chrome streams mic audio to Google servers by default (**REPORTED**, MDN 2025/2026 [1]). | 0 | Unusable under R12.2. |
| **Web Speech API (`processLocally = true`)** | 0 MB app bundle; OS/browser downloads language pack via `install()` | ~150–400 ms (**INFERENCE**; on-device) | **PASSES R12.2** *only* if `processLocally = true` with **no cloud fallback** (**REPORTED**, MDN / WICG 2025–2026 [1][2][3]). | 0 | Chrome/Edge ≥ 139, Firefox ≥ 160; **Safari unsupported** (**REPORTED**, CanIUse/MDN 2026 [3]). Needs `available()` + `install()` + `on-device-speech-recognition` Permissions-Policy. Chrome 150+ adds `quality: 'command'` (**REPORTED** [4]). |
| **Moonshine Tiny ONNX** (`@huggingface/transformers` or `@moonshine-ai/moonshine-js`) | ~32–50 MB quantized ONNX (27M params), cached in browser (**REPORTED** [5][6]) | ~50–250 ms on laptop CPU/WebGPU (**REPORTED**: ~237 ms on RPi 5; Moonshine v2 ~50 ms on consumer HW [5][7]) | **PASSES R12.2** (100% local; model fetched once from CDN/Vercel static). | Heavy (`@huggingface/transformers` + `onnxruntime-web` WASM/WebGPU) | Variable-length RoPE encoder avoids Whisper's 30 s zero-padding (~5× less compute on 10 s clips, larger win on 1–3 s commands; competitive/better WER than `whisper-tiny.en`, **REPORTED**, arXiv:2410.15608, 2024 [7]). Must run in a **Web Worker**. |
| **Whisper Tiny.en (Transformers.js)** | ~75–80 MB quantized ONNX (**REPORTED** [8]) | ~0.5–1.5 s WebGPU; ~1.5–4 s WASM CPU (**INFERENCE** from 30 s fixed window) | **PASSES R12.2** (local inference). | Heavy (`@huggingface/transformers` + `onnxruntime-web`) | Fixed 30 s zero-padded window wastes compute on 1–2 s commands (**REPORTED** [7]). Known silence/short-clip hallucinations ("Thank you for watching") require VAD gating + `condition_on_previous_text=false` (**REPORTED**). Must run in a **Web Worker**. |
| **`whisper.cpp` WASM** | ~31–32 MB (`ggml-tiny.en-q5_1.bin`) (**REPORTED** [9]) | ~0.8–3 s WASM SIMD+threads (**INFERENCE**) | **PASSES R12.2** (local inference). | WASM binary + glue | Multi-threaded WASM requires `SharedArrayBuffer` → **`COOP: same-origin` + `COEP: require-corp`** headers on Vercel (**REPORTED** [9]). Same 30 s window & hallucination caveats as Whisper. |
| **`vosk-browser` (Kaldi WASM)** | ~40–50 MB `.tar.gz` (`vosk-model-small-en-us-0.15`), ~300 MB RAM (**REPORTED** [10]) | ~100–300 ms streaming (**INFERENCE**) | **PASSES R12.2** (local inference). | `vosk-browser` WASM | Supports constrained grammar/vocabulary (strong for short commands, **REPORTED** [10]). Older community port (`ccoreilly/vosk-browser`), large RAM footprint, lower open-vocab accuracy than Moonshine. |

### 1.2 Coexistence with 16 kHz AudioWorklet + 4-Sound Classifier

- **Simultaneous operation is invalid (INFERENCE):** Spoken command words contain vowel formants and energy bursts that will trigger the 4-sound diagonal Gaussian classifier (`@vj/dsp`), causing unwanted cursor drift. Conversely, sustained joystick vowels ("ee", "ah", "oo", "er") cause ASR false triggers or hallucinations.
- **Required pattern — explicit mode switching (`joystick` ↔ `command`):**
  1. Add `inputChannel: 'joystick' | 'command'` to `AppMode` (`core/mode.ts`).
  2. Enter `command` mode via a dedicated dwell target (600 ms when silent, reusing D-01) or helper hotkey. While in `command` mode, `FrameProcessor` output is suppressed (cursor frozen, pen lifted).
  3. Capture a single short utterance (bounded by silence timeout, e.g., 1.0 s, or max 5 s), transcribe, execute/preview, and **auto-return to `joystick` mode** (consistent with D-18's auto-return to Move).
- **Microphone sharing mechanics:**
  - **WASM/ONNX ASR (Moonshine / Whisper / Vosk):** Zero mic contention (**INFERENCE**). Our existing `AudioWorklet` already captures 16 kHz mono Float32 PCM (`design.md` L411) — the exact input format expected by Whisper, Moonshine, and Vosk. When `inputChannel === 'command'`, `FrameSource` tees blocks into an in-memory buffer and transfers the `Float32Array` to a dedicated **ASR Web Worker** (preventing main-thread stalls that would break R3.7's 100 ms budget). Note: `AEC/NS/AGC: false` is kept; in quiet rooms this is acceptable for ASR, though untested on noisy mics (**UNKNOWN**).
  - **Web Speech API (`SpeechRecognition`):** Historically opened a second OS mic handle, risking sample-rate/AGC conflicts or exclusive-device errors on Linux/Windows (**INFERENCE**). Chrome 135+ supports `recognition.start(mediaStreamTrack)` (**REPORTED**, WICG spec [2]), allowing reuse of the existing `MediaStreamTrack`. Fallback without `start(track)` requires stopping `FrameSource`, running `SpeechRecognition`, and restarting `FrameSource` (adds ~200–500 ms restart latency and triggers `stalled` state unless suppressed).

---

## 2. Language Understanding (NLU)

| Option | Download / Infra | Latency | Cost | Privacy (R12.2) | Accuracy & Scope |
|---|---|---|---|---|---|
| **Deterministic grammar / keyword parser (pure TS)** | 0 MB, 0 deps | < 1 ms (**INFERENCE**) | $0 | **PASSES** (100% local) | High reliability on closed command vocabulary (`"circle 60"`, `"orange"`, `"undo"`, `"crescent here"`, `"star 5"`); zero hallucination; unit-testable with Vitest/fast-check. Fails on open-ended phrasing ("make it spookier"). |
| **On-device LLM — WebLLM (`@mlc-ai/web-llm`, WebGPU)** | SmolLM2-360M: ~250–376 MB (<1 GB VRAM); Qwen2.5-0.5B: ~335–945 MB (~1–1.4 GB VRAM); Llama-3.2-1B: ~695–880 MB (~0.9–1.1 GB VRAM) (**REPORTED** [11]) | ~1–5 s/cmd in Web Worker + 15–120 s first-load (**INFERENCE**) | $0 | **PASSES** (100% local) | Requires WebGPU + ≥1–2 GB free VRAM; fails on older/headless/non-WebGPU machines. Sub-1B models frequently emit invalid JSON/SVG geometry (**INFERENCE**). |
| **Chrome Built-in Prompt API (`LanguageModel` / Gemini Nano)** | 0 MB app bundle; ~2–4 GB one-time browser model (**REPORTED** [12]) | ~0.5–2 s (**INFERENCE**) | $0 | **PASSES** (100% local) | Chrome Desktop ≥ 148 only; experimental / origin trial; requires **22 GB free disk, 16 GB RAM, ≥4 GB VRAM** (**REPORTED**, developer.chrome.com 2026 [12]). Unreliable for hackathon judges' machines. |
| **Cloud LLM API (BYOK direct-from-browser)** | 0 MB; user pastes own key (Anthropic requires `anthropic-dangerous-direct-browser-access: true` header; OpenAI/Gemini allow CORS, **REPORTED** [13]) | ~0.5–3 s network + inference (**INFERENCE**) | User pays (~$0.0001–$0.002/cmd) | **CONFLICT with R12.2** if input is voice-transcribed (transcript is audio-derived data leaving device). **PASSES R12.2** *only* for typed text not derived from audio (**INFERENCE**). | High NLU & SVG quality. Poor UX: hands-free user cannot paste an API key; hackathon judges will not enter personal keys; Playwright network-zero test fails unless scoped. |
| **Cloud LLM API (backend proxy)** | Requires serverless/API backend | ~0.8–3.5 s | Owner pays + abuse/rate-limit risk | **FAILS** no-backend rule & R12.2 (if voice-derived) (**VERIFIED** `03-kien-truc.md` §1, §5). | Ruled out by architecture principles. |
| **Typed text by a helper (co-pilot input)** | 0 MB, 0 deps | 0 ms ASR; < 1 ms with grammar parser | $0 | **PASSES** (no audio leaves device) | Reliable input channel; pairs with grammar parser today. **Usability caveat:** Motor-impaired users strongly prefer autonomy ("I want to get to stuff on my own", EyeDraw 2005; CHI'09 P04, **VERIFIED** in `i1-lineage.md` §9). Must be strictly optional, never required for core drawing. |

---

## 3. Shape Generation & Canvas History (Undo)

### 3.1 Parametric Primitives (Command Grammar) vs. LLM → SVG

- **Parametric primitives (pure TS):** A small library of deterministic generators (`line`, `circle`, `ellipse`, `arc` / quadratic & cubic Bézier curve, `polygon`, `star`, `crescent`, `rect`) anchored at the current Vocal Joystick cursor `(x, y)` (or 2-point anchors). Output is sampled `Point[]` polylines with current palette color and stroke width.
  - *Pros:* 0 deps, < 1 ms, guaranteed bounded coordinates inside stage, predictable visual style matching hand-drawn strokes, directly solves curves/complex shapes that 4-direction motion struggles with (`BAO-CAO.md` §2).
  - *Cons:* Limited to predefined shape templates and parameter ranges.
- **LLM → SVG:** LLM outputs `<svg>` containing `<path d="...">`, `<circle>`, `<polygon>`, etc.
  - *Required pipeline to become editable Canvas strokes:*
    1. **Sanitize:** Never inject raw LLM SVG into live DOM (XSS via `<script>`, `onload`, external `<use>`). Parse via `DOMParser` (`image/svg+xml`) and allowlist only geometric elements (`path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`) and safe attributes (`d`, `stroke`, `stroke-width`, `fill`, coordinates).
    2. **Flatten to `Stroke[]`:** Convert each primitive/curve (`M/L/H/V/C/Q/A/Z`) into `Point[]` polylines (either via offscreen `SVGGeometryElement.getPointAtLength()` in browser, or a pure-TS Bezier/arc sampler testable in Node).
    3. **Normalize & anchor:** Fit bounding box into a target region around the cursor so LLM coordinates do not clip off-canvas.
  - *Cons:* Fragile on small local LLMs; flattens semantic shapes into polylines (no post-hoc vertex/handle editing, which `BAO-CAO.md` §7 already defers).

### 3.2 Integration with Canvas Undo History

In `design.md` (L494–500, **VERIFIED**), `DrawState` is:
```ts
interface Stroke { readonly points: readonly Point[]; }
interface DrawState { readonly strokes: readonly Stroke[]; readonly current: readonly Point[] | null; }
```
To keep **1 Undo = 1 user operation** (`BAO-CAO.md` §5, D-18) for both multi-stroke parametric shapes (e.g., a 2-stroke crescent or house) and future flattened SVG imports:
- Generalize `DrawState.strokes` (or add a thin `DrawOp` wrapper):
  ```ts
  interface StyledStroke { readonly points: readonly Point[]; readonly color: string; readonly width: number; readonly closed?: boolean; }
  interface DrawOp { readonly source: 'freehand' | 'line' | 'circle' | 'command'; readonly strokes: readonly StyledStroke[]; }
  ```
- Every freehand stroke, 2-point Line/Circle, parametric command shape, or flattened SVG becomes **one `DrawOp`** pushed onto `ops: readonly DrawOp[]`.
- `undo(state)` pops one `DrawOp` atomically; Canvas 2D replays `ops` in order; `exportCanvasPng` works unchanged. Pure TS, deterministic, zero DOM coupling.

---

## 4. Option Matrix & Impact on `docs/spec/03-kien-truc.md`

*Implementation hours are engineering estimates (**INFERENCE**) assuming existing TypeScript + Vitest + Playwright gate discipline.*

| Option | Size / Download | Latency | Cost | Privacy (R12.2) | Impl. Hours | Risk | Required Changes to `docs/spec/03-kien-truc.md` |
|---|---|---|---|---|---:|---|---|
| **A. Helper/Keyboard Command Bar + Pure-TS Grammar + Parametric Shapes** | 0 MB | < 1 ms | $0 | Pass | 4–6 h | Low | **§2:** add `core/commands.ts` (pure TS parser + shape generators); **§4:** optional `commandBarOpen` UI state; **§5:** unchanged; **§6:** unchanged (0 deps). |
| **B. Web Speech API (`processLocally = true` only) + Grammar** | 0 MB app (browser lang pack) | ~150–400 ms | $0 | Pass (if no cloud fallback) | 4–7 h | Medium–High (browser/OS availability, mic sharing) | **§1/§2:** add `audio/speechCommand.ts` adapter; **§4:** add `inputChannel: 'joystick' \| 'command'` to `AppMode`; **§5:** document browser-managed lang pack download (non-audio); **§6:** note Chrome ≥139 / Edge ≥139 / Firefox ≥160 requirement. |
| **C. Moonshine Tiny ONNX (Web Worker) + Grammar** | ~32–50 MB model + ONNX runtime | ~100–300 ms + 3–10 s first load | $0 | Pass | 14–22 h | High (bundle/WASM/Worker, Playwright fake-mic testing) | **§1:** add ASR Web Worker off `FrameSource`; **§2:** new `audio/asrWorker.ts`; **§3:** document Worker isolation from 100 ms budget; **§4:** `command` mode + `modelLoading` state; **§5:** Cache API/IndexedDB model storage; **§6:** **breaks 0-dep rule** (requires D-xx for `@huggingface/transformers` / ONNX runtime). |
| **D. Whisper Tiny.en (Transformers.js or `whisper.cpp` WASM) + Grammar** | ~31–80 MB | ~0.8–4 s + first load | $0 | Pass | 16–24 h | High (slow 30 s window, hallucinations, COOP/COEP for `whisper.cpp`) | Same as C, plus for `whisper.cpp`: **§6:** Vercel `COOP`/`COEP` headers for `SharedArrayBuffer`. Strictly dominated by Moonshine for short commands. |
| **E. `vosk-browser` + Grammar** | ~40–50 MB (~300 MB RAM) | ~100–300 ms | $0 | Pass | 14–20 h | High (RAM, legacy port, Worker setup) | Same as C (breaks 0-dep rule, adds Worker + IndexedDB/Cache storage). |
| **F. On-device LLM (WebLLM / Chrome Prompt API) + SVG Flattener** | 250 MB–4 GB | 1–5 s + long cold load | $0 | Pass | 20–35 h | Very High (WebGPU/VRAM failures, small-LLM SVG errors) | Same as C + **§2:** SVG sanitizer/flattener (`draw/svgImport.ts`); **§6:** breaks 0-dep rule (WebLLM) or Chrome 148+ experimental/22 GB disk lock-in (Prompt API). |
| **G. Cloud LLM API (BYOK or Backend) + SVG Flattener** | 0 MB | 0.5–3.5 s | User or Owner | **Fails R12.2** on voice transcripts | 12–20 h | Very High (violates core rules + judge UX) | **§1:** backend (if proxy) breaks static-only; **§5:** **must weaken R12.2** & relax Playwright zero-network test; **§6:** add API key management / CORS handling. |

---

## 5. Verdict: Before 2026-12-05 vs. Post-Hackathon

### (a) Feasible before 2026-12-05 without breaking principles
1. **Protect P0 first.** The approved VoiceDraw MVP (`BAO-CAO.md` §7: 4-sound calibration, fixed-speed cursor, silence-gated dwell, per-stroke Freehand, 2-point Line/Circle, palette, Export PNG, real-mic validation H1–H4) already consumes ~20 hours across the remaining ~3–5 days. Do not risk P0 for AI features.
2. **Only one addition fits cleanly if P0 finishes early (P1 stretch, 4–6 h): Option A — Optional Command Bar + Pure-TS Parametric Grammar Parser.**
   - Zero runtime dependencies, zero backend, zero audio leaving the device, < 1 ms latency, 100% unit-testable in `@vj/dsp` or `apps/web/src/core/`.
   - Adds genuine drawing capability for curves and Halloween card shapes (`"arc"`, `"crescent"`, `"star"`, `"triangle"`, `"orange"`, `"undo"`) anchored at the Vocal Joystick cursor, committing atomic `DrawOp` entries to Undo history.
   - Accessible to a helper typing or a user's existing OS dictation/switch keyboard, without making the core hands-free flow depend on a helper.
3. **Conditionally possible only as a zero-risk progressive enhancement (not recommended unless P0 + Option A are green): Option B — strict `SpeechRecognition.processLocally = true` (no cloud fallback).** Only if `SpeechRecognition.available()` confirms on-device support on the demo laptop's Chrome ≥ 139 and `start(track)` coexists cleanly with `AudioWorklet` without mic stalls. Do **not** depend on it for the demo video.
4. **Do NOT attempt before 2026-12-05:** Any WASM/ONNX ASR (Moonshine/Whisper/Vosk), any local LLM (WebLLM/Prompt API), or any cloud LLM API. They either violate architectural principles (0 runtime deps, no backend, R12.2) or introduce 14–35 hours of Worker/model/testing risk.

### (b) Only makes sense after the hackathon
1. **Phase 2 (On-device voice commands, ~2–3 weeks):** Integrate **Moonshine Tiny ONNX** in a dedicated Web Worker fed directly from the existing 16 kHz `FrameSource` ring buffer, with an explicit `joystick` ↔ `command` mode switch in `AppMode` and our deterministic parametric grammar parser. This gives cross-browser, 100% private, low-latency (~100–300 ms) voice shortcuts without cloud servers or Whisper's 30 s padding penalty.
2. **Phase 3 (Generative / natural-language shape editing, post-Phase 2):** Pair the sanitized **SVG-to-`DrawOp` flattener** with either (a) **Chrome Prompt API / WebGPU local LLM** once 1B–3B structured-SVG models and WebGPU/Prompt API browser support mature, or (b) an explicitly opt-in BYOK cloud LLM mode gated behind a clear privacy toggle (separating offline private mode from opt-in cloud mode).

---

## Sources
1. MDN Web Docs, *Using the Web Speech API* & `SpeechRecognition.processLocally` (2025–2026): https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally
2. W3C WICG, *Web Speech API Draft Specification* (`processLocally`, `available()`, `install()`, `start(MediaStreamTrack)`, 2025–2026): https://wicg.github.io/speech-api/
3. Can I Use / MDN compatibility for `SpeechRecognition.processLocally` (Chrome 139, Edge 139, Firefox 160, Safari unsupported, 2026): https://caniuse.com/
4. Chrome for Developers, *Release Notes / Web Speech API on-device updates* (Chrome 139–150, 2025–2026): https://developer.chrome.com/
5. Moonshine AI / `onnx-community/moonshine-tiny-ONNX` & `@moonshine-ai/moonshine-js` (2024–2026): https://huggingface.co/onnx-community/moonshine-tiny-ONNX
6. Hugging Face, *Transformers.js* (`@huggingface/transformers`, WebGPU/WASM ASR, 2024–2026): https://huggingface.co/docs/transformers.js
7. Jeffries et al., *Moonshine: Speech Recognition for Live Transcription and Voice Commands*, arXiv:2410.15608 (2024): https://arxiv.org/abs/2410.15608
8. Hugging Face, `onnx-community/whisper-tiny.en` quantized ONNX artifacts (2024–2026): https://huggingface.co/onnx-community/whisper-tiny.en
9. `ggerganov/whisper.cpp` WASM documentation (`ggml-tiny.en-q5_1.bin`, `SharedArrayBuffer` COOP/COEP, 2024–2026): https://github.com/ggml-org/whisper.cpp
10. `ccoreilly/vosk-browser` & Alpha Cephei Vosk Models (`vosk-model-small-en-us-0.15`, 2021–2025): https://github.com/ccoreilly/vosk-browser · https://alphacephei.com/vosk/models
11. MLC AI, *WebLLM* (`@mlc-ai/web-llm`, WebGPU VRAM/model tables, 2024–2026): https://github.com/mlc-ai/web-llm
12. Chrome for Developers, *The Prompt API (`LanguageModel` / Gemini Nano)* (Chrome 148+, hardware requirements, 2026): https://developer.chrome.com/docs/ai/prompt-api
13. Anthropic / Simon Willison, *CORS support with `anthropic-dangerous-direct-browser-access`* (2024): https://simonwillison.net/2024/Aug/23/anthropic-dangerous-direct-browser-access/
