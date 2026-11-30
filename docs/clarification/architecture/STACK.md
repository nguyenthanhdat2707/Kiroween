# Vocal Joystick Web architecture and stack

**Proposed for Phase C · W2.1 · 2026-11-29.** Use this as the common baseline after coordinator adoption. The [frozen design][design], [requirements][requirements] and [tasks][tasks] still govern implementation. Recommendations that require a spec change are identified below.

## 1. Architecture and runtime

**Recommendation.** Ship a static Vite app in strict TypeScript. Build the three screens with semantic HTML, plain CSS and small DOM view modules. Keep a single microphone session in the app shell and the deterministic signal and scoring code in the internal package `@vj/dsp`. Use the native Canvas 2D API. Third-party runtime dependencies **0**. **DOC:** [Tech steering][tech], [frozen design][design], [debate S1–S14][synthesis]. **HYPOTHESIS:** This is sufficient for the three-screen, one-user demo on its designated laptop.

```text
First user gesture -> app shell opens one stream + one 16 kHz AudioContext
                         |
Mic -> capture track -> AudioWorklet tap [audio rendering thread]
                         | copied mono PCM + block audio time / sample range
                         | MessagePort; muted graph keeps capture running
                         v
Browser FrameSource [main] -> @vj/dsp framer -> raw RMS + MFCC -> RawFrame
                         |                                 |
            calibration controller                  runtime pipeline
            -> shared trainer                       -> shared FrameProcessor
            -> profile draft                       -> gates / velocity / latency
                         |                                 |
      validated localStorage <--- committed profile        v
      (profile + settings only)                     stage logic [main]
                                                    -> cursor + dwell hit test
                                                    -> draw strokes / Fitts trial
                                                    -> DOM cursor + Canvas 2D paint
                                                          |
       controls (native click or dwell) -> AppMode reducer + effect runner
                                         -> screens / mic / draw commands
                                                          |
       local Node WAV + labels -> same framer, trainer and FrameProcessor
                               -> tuning / deterministic owner score
```

| Boundary | Responsibility and ownership |
|---|---|
| `packages/vj-dsp/src/` | Pure TypeScript, no browser, I/O or host clock. `framer`, `mfcc`, `energy`, `gaussian`, `gates`, `velocity` and `runtime` implement the signal path. `calibration`, `separability`, `profile`, `wav`, `labelTrack`, `evaluation`, `verdict`, `tuning` and `fitts` provide the pure training and scoring paths. Browser and harness import only `@vj/dsp`. |
| `apps/web/src/audio/`, `pipeline/`, `calibration/` | Audio adapter and app-owned lifecycle. `createMicFrameSource` and deterministic `createArrayFrameSource` implement the same `FrameSource`. `createRuntimePipeline` and `createCalibrationController` subscribe with injected clocks. Capture window timing uses sample time. Runtime injects a monotonic clock for commit timing. |
| `apps/web/src/core/`, `fitts/`, `draw/`, `storage/` | Pure `transition(mode, event)` returns the next `AppMode` and effects. One shell executes effects and owns mic, screen and subscriptions. Cursor, dwell, stroke and trial state live with their respective controllers. PNG encoding and storage are browser adapters. |
| `apps/web/src/ui/`, `theme/`, `harness/` | Views mount once per screen and patch text, attributes and transforms. Draw to one canvas and overlay the DOM cursor and targets. Use logical stage points for hit testing and strokes, and scale the canvas backing store for display density. `theme/` supplies tokens and contrast pairs with no imports outside the folder. The probe observes the pipeline and never drives it. |
| `tools/harness/`, `packages/vj-dsp/test/`, `apps/web/e2e/` | Test-builder-owned local recorder, WAV fixture and verdict tools, parity, unit and property tests and browser tests. Run owner accuracy locally in Node. Run browser timing, silence, privacy and end-to-end interaction through actual Chromium capture. |

**DOC:** [Design contracts and error handling][design], [structure and ownership][structure], [debate S1–S5, S7–S10, S12][synthesis].

### Capture, timing and scheduling

- **Audio rendering thread.** After the start control's activation, request mono input with echo cancellation, noise suppression and automatic gain control set to false. Resume the graph from the activated start flow, enforce the actual context rate of **16,000 Hz**, and record effective track settings in local test evidence. The AudioWorklet copies **128 samples** per message under the spec's supported configuration and attaches the block's audio-clock start, with a sample index or equivalent continuity check. Capture only, through a muted output graph. Load project-authored processor text via a Blob URL and revoke it after module initialization. **DOC:** [R3/R12][requirements], [Web Audio][webaudio], [Media Capture][media], [spike worklet][spike-core].
- **Main thread.** Apply sample-continuous Float32 pre-emphasis for the 512-point FFT and MFCC c1–c12. Compute raw frame RMS separately. Produce a **400-sample frame every 160 samples**. Calibration and runtime share framing, training and scoring primitives. Runtime uses the pooled diagonal Gaussian, stable equal-prior softmax, hysteretic voice gate and confidence gate. Apply each valid decision to cursor, dwell and draw logic in order. Integrate movement from consecutive sample positions. Update pen/stroke state on the same gate-close update and coalesce expensive DOM and canvas paint with `requestAnimationFrame`. Dwell advances on valid silence frames while the cursor remains on its target. **DOC:** [Design and spike algorithm][design], [spike core][spike-core]. **HYPOTHESIS:** Cached DOM nodes, incremental stroke rendering and limited status updates should leave the main thread enough time.
- **Dedicated Web Worker.** Keep the first release on the capture-worklet/main split. Chrome's worklet guidance describes the render deadline and separate DSP execution options. If profiling localizes misses to main-thread DSP, spike the same pure TS DSP inside the AudioWorklet first. Try a Worker if DSP cannot meet the audio deadline or needs heavier work, and account for its message path. Either switch requires revising `FrameSource`, timing and fixtures through spec debate before implementation. **MEASURED:** The spike recommends worklet DSP after one contended run. It did not benchmark either alternative. [Spike report §3.2–3.3][spike-report]. **DOC:** [Chrome AudioWorklet design patterns][worklet-guide].

| Timing item | Baseline or budget |
|---|---|
| Framing and cadence | **DOC:** 25 ms frame buffer, one decision per 10 ms of samples, 8 ms per 128-sample block at 16 kHz. [R3][requirements]. |
| Receive/queue time | **MEASURED:** spike worklet-to-main took 8 ms p50 / 16 ms p95. Its estimate reflects the spike's block timing. [Spike report §3.3][spike-report]. **HYPOTHESIS:** plan for up to 40 ms of closing-block remainder and queueing. |
| Main-thread processing and commit | **MEASURED:** spike DSP was 2.0 ms p95 / 4.3 ms p99, with a 48.8 ms maximum on headless Chromium. [Spike report §3.3][spike-report]. **HYPOTHESIS:** plan for 10 ms from receipt to velocity commit, including the app pipeline. |
| Release target | **DOC:** p95 of per-frame totals through velocity commit ≤100 ms (R3.7–R3.8). **HYPOTHESIS:** 25 ms framing + 40 ms queue + 10 ms processing allocates 75 ms and leaves 25 ms headroom. **MEASURED inputs / HYPOTHESIS estimate:** the spike's ≈43 ms is 25 + 16 + 2, an estimate from component percentiles for the proxy run. Hardware/OS capture, display refresh and perceived onset belong to separate measurements. [Design latency definition][design], [spike report §3.3][spike-report]. |

For each frame, keep the last sample's offset `j` in its closing block. Compute `queueMs = (contextTimeAtReceiptSec − (closingBlockStartSec + (j + 1)/16000)) × 1000` on the audio clock. Measure `processingMs = commitPerfMs − receiptPerfMs` on the performance clock and add the three durations **per frame** before taking p95. Sample receipt before framing/MFCC, so DSP time is included. Separately report sample gaps, stale/discarded frames and time-to-first-correct-motion diagnostics with misses. A suspended or inconsistent clock invalidates the affected measurement. The harness must report the invalid interval and coverage before using the run as evidence. **DOC:** [Design latency and S5][design], [Web Audio clock][webaudio]. **HYPOTHESIS:** Recording gaps and invalid samples prevents a heavily stalled run from passing on only its fastest frames.

### Persistence and stopping

- **Storage.** Guard two versioned localStorage keys: `vj.profile.v1` and `vj.settings.v1`. Validate on read and write. Keep only labels, direction mapping, model parameters, silence level, training frame counts and warning flag in the profile, plus interface settings in their own key. Clear an invalid or unsupported profile and surface recalibration. If storage throws or is unavailable, report that the profile could not be saved and use the session's in-memory profile. Retain transient PCM only for framing. Keep temporary calibration features through re-record or finalization, then discard them. Drawings and Fitts records stay in memory. PNG export is an explicit local file action. **DOC:** [Design storage schema][design], [R1/R9/R12][requirements], [HTML Web Storage][web-storage].
- **Failure and cleanup.** Use typed mic failures and text for permission denial, missing device, unsupported context rate and other capture/setup failures. Dispose of partial setup on any failure. Stop Mic, track end, worklet `processorerror` and page exit clear the active session, velocity, pen and dwell, release tracks, close ports/context and unsubscribe. Ignore completion callbacks from cancelled or superseded mic starts and stop any late-arriving tracks. Use a single idempotent teardown path. **DOC:** [Design error handling][design], [Web Audio processor error][webaudio], [Media Capture][media]. **HYPOTHESIS:** A session token is a small way to enforce cancellation.
- **Stall.** With the proposed **500 ms** timeout, zero velocity, close the voice gate, finish the current stroke without bridging the gap, reset dwell and show the stalled-input message. The first fresh contiguous sequence can resume voice control per the design. **HYPOTHESIS:** reject stale queued blocks after suspension/stall and start a fresh framer segment after a discontinuity. Check block age and continuity upon receipt as well as running the watchdog, since a blocked main thread also blocks its timers. Report discontinuities to the harness. R3.10 specifies stop and reset. Exact policies for discontinuities, age and calibration invalidation need the coordinator to accept them in the design. [Design R3.10 handling and parameters][design].

## 2. Decision matrix

All numeric scores are **HYPOTHESIS** for this release, informed by the cited evidence. Columns are **F** fit, **P** performance/latency, **C** compatibility with the demo browser, existing contracts and toolchain, **M** maintainability, **O** low complexity/dependency overhead, **A** accessibility, **T** testability, **I** implementation speed and **E** extensibility. **1** poor, **3** adequate with trade-offs, **5** strong. A **3** in accessibility for infrastructure/DSP-only options indicates broadly neutral impact on access. Hard requirements and the deadline take precedence over summed scores.

| Area | Option | F | P | C | M | O | A | T | I | E |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Application architecture | **Layered, static app shell + pure workspace DSP** | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 4 |
| | Single script as in spike | 2 | 4 | 4 | 2 | 5 | 3 | 2 | 5 | 2 |
| | Worker-first, message-driven shell | 3 | 4 | 3 | 3 | 2 | 4 | 4 | 2 | 5 |
| Frontend framework | **None · vanilla TS + light DOM views** | 5 | 5 | 5 | 4 | 5 | 5 | 5 | 5 | 3 |
| | Vanilla TS + custom elements / Web Components | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 3 | 5 |
| | Lit | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 5 |
| | Preact | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 4 | 4 |
| | Svelte | 4 | 4 | 4 | 4 | 3 | 4 | 4 | 3 | 5 |
| | React | 3 | 3 | 5 | 4 | 2 | 4 | 5 | 3 | 5 |
| | Solid | 3 | 4 | 4 | 3 | 3 | 4 | 4 | 3 | 4 |
| UI component system | **Native controls + DOM dwell ring, canvas for ink** | 5 | 5 | 5 | 4 | 5 | 5 | 5 | 5 | 4 |
| | Headless library primitives (e.g. Radix with React) | 3 | 4 | 3 | 4 | 2 | 4 | 4 | 3 | 5 |
| | Canvas-only UI with mirrored controls | 2 | 4 | 3 | 2 | 3 | 2 | 2 | 2 | 3 |
| Styling and tokens | **CSS custom properties + plain CSS, one typed token source** | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 4 |
| | CSS Modules + custom properties | 4 | 5 | 5 | 4 | 4 | 5 | 4 | 4 | 4 |
| | Utility CSS build (e.g. Tailwind) | 3 | 5 | 4 | 4 | 3 | 4 | 4 | 3 | 5 |
| | Runtime CSS-in-JS | 2 | 3 | 3 | 3 | 2 | 3 | 3 | 2 | 4 |
| Audio and DSP | **AudioWorklet capture, shared TS spike port on main** | 5 | 4 | 5 | 5 | 5 | 4 | 5 | 5 | 4 |
| | TS feature extraction/classification in AudioWorklet | 4 | 5 | 4 | 3 | 4 | 4 | 4 | 3 | 4 |
| | AudioWorklet capture + Worker for the TS DSP | 3 | 4 | 4 | 3 | 3 | 4 | 4 | 2 | 5 |
| | Custom WASM DSP | 2 | 4 | 3 | 2 | 2 | 3 | 3 | 1 | 4 |
| | Meyda or another feature-library adapter | 2 | 3 | 3 | 3 | 2 | 3 | 3 | 2 | 4 |
| State management | **Pure typed reducer + controller-local state** | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 4 |
| | One homegrown global store for modes and frames | 3 | 3 | 5 | 3 | 4 | 3 | 4 | 4 | 4 |
| | Local ad hoc DOM and event state | 2 | 4 | 5 | 2 | 5 | 2 | 2 | 4 | 2 |
| | XState or Redux Toolkit slices | 3 | 4 | 4 | 4 | 2 | 4 | 5 | 2 | 5 |
| Testing and fake mic | **Vitest + fast-check + Playwright/Chromium WAV + Node replay** | 5 | 4 | 5 | 5 | 4 | 5 | 5 | 5 | 5 |
| | `node:test` + fast-check + Playwright | 4 | 5 | 4 | 4 | 4 | 5 | 5 | 3 | 5 |
| | Playwright-only with Web Audio mocks or PCM injection | 2 | 3 | 4 | 3 | 4 | 4 | 2 | 3 | 3 |
| | Vitest + fast-check + raw Chromium automation / CDP | 3 | 4 | 3 | 2 | 3 | 3 | 4 | 2 | 3 |
| Build and workspaces | **Vite + npm workspaces + separate strict `tsc` checks** | 5 | 5 | 5 | 5 | 5 | 3 | 5 | 5 | 4 |
| | Vite + pnpm workspaces | 4 | 5 | 4 | 4 | 4 | 3 | 5 | 3 | 5 |
| | Plain `tsc` + custom static asset and module build | 3 | 4 | 4 | 3 | 3 | 3 | 4 | 3 | 3 |
| Deployment | **Vercel static build now** | 5 | 5 | 5 | 5 | 5 | 4 | 5 | 5 | 4 |
| | Static GitHub Pages | 3 | 5 | 4 | 4 | 4 | 3 | 4 | 3 | 4 |
| | Private S3 + CloudFront later (current-release scores) | 1 | 5 | 3 | 3 | 2 | 3 | 4 | 1 | 5 |
| In-app diagnostics | **Status HUD + opt-in local structured probe** | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 5 | 4 |
| | Console/debug-only or unbounded always-on frame logs | 2 | 2 | 5 | 2 | 4 | 1 | 3 | 5 | 2 |
| | Hosted SDK/telemetry | 1 | 2 | 2 | 2 | 1 | 2 | 2 | 1 | 4 |
| Repo and conventions | **Spec-owned modules, typed boundaries, `tsc` + scoped gate** | 5 | 5 | 5 | 5 | 5 | 3 | 5 | 5 | 4 |
| | Feature-first vertical slices, colocated code+tests + Biome | 3 | 5 | 3 | 4 | 3 | 3 | 4 | 3 | 4 |
| | New domain packages + ESLint/Prettier/project references | 3 | 5 | 4 | 3 | 2 | 3 | 5 | 2 | 5 |

| Area | Recommendation and evidence | What would change the decision |
|---|---|---|
| App architecture | Compose browser adapters around the existing pure `@vj/dsp` contract. One product entry point, no router package or backend. **DOC:** [S1–S3, S9, S14][synthesis]. **MEASURED:** the spike's single-page path proved desktop Chromium capture and signal processing. [Spike §§2–3][spike-report]. | A supported input/display environment repeatedly misses the processing or responsiveness targets and a measured thread split fixes it, or a second product genuinely needs another app shell. |
| Framework | Use vanilla TS and stable DOM nodes. Screen modules own their element tree and disposal. Keep custom elements out of the MVP baseline. Lit adds declarative templating and component lifecycle. Preact and React add component trees and reconciled UI updates. Svelte adds a compiler and Solid adds fine-grained reactivity. Any could keep the canvas/DSP path imperative. Their accessibility still depends on the rendered HTML, focus and dwell handling. **DOC:** [HTML custom elements][custom-elements], [Lit][lit], [Preact][preact], [Svelte][svelte], [React][react], [Solid][solid]. **HYPOTHESIS:** none provides enough benefit across the three screens to justify a second programming model. | Approved concept needs components embedded into unrelated apps (evaluate custom elements, then Lit), or adds several complex and shared interactive views with agreed stack expertise (benchmark a contained declarative UI prototype first). |
| UI components | Native buttons, inputs, progress and text status, composed with ordinary DOM modules. One action dispatcher for native activation and dwell; keep the focus indicator distinct from the voice hover ring, expose toggle state, and keep the mic and Stop Mic visible app-wide. Render hit boxes in the same logical CSS pixels used by `hoveredTarget`, with the specified ≥70 px controls. Canvas handles ink, with a meaningful text description alongside it. **DOC:** [R7–R9, R11–R12][requirements], [HTML canvas][canvas], [WCAG target size guidance][target-size], [Radix design and accessibility][radix]. | Several approved, complex widgets need audited keyboard/focus behavior that native controls cannot provide. Review a targeted primitive and its dwell behavior before adoption. |
| Styling | Define colors in `theme/tokens.ts` and apply them once as CSS custom properties, also using them when setting canvas ink. Declare contrast pairs against the same tokens and test AA ratios. CSS files own layout, focus, reduced-motion and decorative states. Use native classes and local assets. **DOC:** [S10 and R11][synthesis], [CSS Variables][css-vars], [WCAG 2.2][wcag]. | More apps or multiple substantive themes require generated token interchange. CSS Modules can be reconsidered if selector collisions appear across enough component files to justify them. |
| Audio and DSP | Use the proven worklet tap and port `vj-core.js` into strict TS under its numerical oracle. Keep raw RMS, stable posteriors and tuned gates explicit. WASM creates a numeric and build boundary and Meyda's documented defaults differ from the spike. Neither comes with parity or a measured speedup on this workload. **DOC:** [S4][synthesis], [Meyda features][meyda], [Chrome worklet guidance][worklet-guide]. **MEASURED:** 4.2e-6 JS/Python MFCC error over 181 frames, worse accuracy for the evaluated kNN and MFCC+LPC alternatives on set A, and enough main-thread headroom on uncontended proxy runs. [Spike report §§2–3][spike-report]. | Repeatable p95 >100 ms, significant gaps/stale frames or visible stalls in isolated owner-target runs after removing UI work/allocation from the hot path. Trace queue vs processing first. Benchmark TS in worklet against the same parity, silence and timing fixtures. Choose WASM only if profiling identifies DSP compute and a parity-preserving implementation shows a material gain. Real-mic accuracy failure alone calls for checking sound separability, calibration and gates before a model rewrite. |
| State | Use one `AppMode` reducer for discrete mode events and an effect runner at the shell. Keep frame-rate state near the pipeline/cursor, calibration sequence with its controller and trial log with Fitts. Keep UI read-only with respect to controller internals. **DOC:** [S2 and AppMode contract][synthesis], [design][design]. **HYPOTHESIS:** This isolates clocks and avoids publishing every frame to every view. | Accepted workflow introduces interacting, interruptible state machines where explicit transitions become hard to audit with the current reducer; evaluate a targeted statechart once the new states are specified. |
| Testing | Use Vitest in Node, fast-check with reproducible seed and replay path, and Playwright Test with its Chromium browser revision. Node regression and owner acceptance share production primitives. Browser tests use the actual worklet/capture path. **DOC:** [Vitest guide][vitest], [fast-check guide][fast-check], [Playwright launch][playwright], [S1, S3, S12–S13][synthesis]. **MEASURED:** spike contention skewed one offset-based browser accuracy run. [Spike report §3.2][spike-report]. | Replace Vitest only if the gate/tooling contract changes and an alternative retains PBT, readable failures and the parity loop. Add a separate browser compatibility smoke only when the product commits to another browser. |
| Build | Use npm workspaces under Node 26, one root lockfile, one Vite build for `apps/web`, and separate `tsc --noEmit` checks. Use TypeScript config and boundaries below. **DOC:** [Tech steering][tech], [npm workspace linking][npm-workspaces], [Vite TS behavior][vite-features]. | Confirmed install/build performance or resolution issue that persists with the npm lockfile and small workspace. A host that cannot use Node 26 requires coordinator agreement before changing Node or choosing prebuilt upload. |
| Deploy | Use Vercel HTTPS static output from `apps/web/dist` with root workspace lockfile and access to sibling package sources. Keep Node for builds only. The owner verifies a publicly reachable demo and a full mic session on the deployed build. Vite `base` and app routes stay portable. Later approval may move the same artifact to a private S3 REST origin with CloudFront/OAC and HTTPS. **DOC:** [Repo infra notes][infra], [Vercel monorepo][vercel-monorepo], [Vercel Node versions][vercel-node], [CloudFront OAC][cloudfront], [GitHub Pages Vite base][vite-deploy]. | Owner cannot get a public Vercel HTTPS demo with workspace builds on time, or post-deadline ownership/caching requirements justify the S3+CloudFront deployment. AWS activity is outside Phase C and the MVP. |
| Diagnostics | Keep human-facing direction, confidence, level, gates, mic/pen and dwell progress in the app. Provide a local structured probe for timing and status. Use no hosted telemetry, console-per-frame log or persistent recording. **DOC:** [R4.9, R11.8, R12][requirements] and [probe contract][design]. **HYPOTHESIS:** a bounded capture prevents debug logging from becoming a frame scheduling problem. | New, approved support workflows need additional local counters or a local export. A remote diagnostics feature would require a separately approved privacy design and changed product scope. |
| Repository | Follow existing ownership and module layout. Use the public DSP entry point, strict TS, a small style convention and existing static checks. Defer a dedicated linter/formatter. **DOC:** [Ownership][structure], [tasks][tasks], [Kiro spike T1–T3][kiro-spike]. **HYPOTHESIS:** Using scoped gates and stable contracts pays off sooner than adding a second format/lint tool now. | Repeated style churn or review misses justify one formatter or rule set. Add it in a scoped change after the coordinator selects one tool. |

### Shared build contract

- Private npm workspace root with `packages/*`, `apps/*` and `tools/*`, Node **26.x** and one root lockfile. Use explicit internal package names and matching local versions. `apps/web` and any Node harness workspace that imports DSP declare `@vj/dsp` and use its public export. Run root scripts for typecheck, unit/property tests and the app build. Vercel uses the `apps/web` project root with workspace-aware install and sibling sources included. The install must use the root lockfile, and the build produces only `apps/web/dist`. **DOC:** [Task 1][tasks], [infra notes][infra], [npm workspaces][npm-workspaces], [Vercel workspace source access][vercel-root].
- Strict ESM TypeScript, `target: ES2022`, `strict`, `noEmit` for checks, `verbatimModuleSyntax`, `import type` at type-only imports, and separate libraries per boundary. DSP uses ES libraries and `types: []`. The app has DOM libraries, and Node test/config files use Node types in their own config scope. Use `module: NodeNext` for DSP and Node-facing code, and `module: ESNext` with `moduleResolution: Bundler` for the Vite app. Default to exporting `packages/vj-dsp/src/index.ts` through its workspace package, using explicit `.ts` relative import extensions and `erasableSyntaxOnly` in DSP. Use the package export in Vite and Node. **DOC:** [Vite TS is transpile-only][vite-features], [Node type stripping and import rules][node-ts]. **UNKNOWN:** Fresh workspace import, Vite build and Vercel install have yet to be exercised. Task 1 should smoke-test a direct Node import via the linked package and a clean Vite build. If the workspace source entry fails on the supported topology, agree on a shared ESM `dist` export built once by `tsc` before consumers run. Use one import surface in either case.
- Load local assets with the initial static page. Keep static production CSP centered on same-origin assets and `connect-src 'none'`, plus the minimum permission required to initialize the Blob worklet and export locally. Verify the actual CSP on a production-style preview and exercise the complete app after initial load. **DOC:** [R12][requirements], [Task 1 CSP][tasks], [CSP Level 3][csp]. **UNKNOWN:** Final worklet/CSP behavior and mobile/safari resampling remain unverified. Chromium desktop is the test baseline. Broader support is a product decision.

### Fixture and diagnostics contract

| Path | Default |
|---|---|
| **Deterministic Node** | Read 16 kHz mono PCM WAV + validated half-open label intervals. Feed the production-equivalent framing and shared DSP under `evaluateFixture`. Keep calibration, tuning and held-out recordings distinct. Freeze thresholds before held-out scoring. Fail empty eligible/voice-open sets. Track accuracy, gate fraction, abstention, wrong motion and per-class counts. Score owner acceptance only from owner fixtures and a valid frozen threshold record. Proxy and synthetic fixtures exercise regressions and parity. |
| **Browser capture** | Run Chromium from Playwright Test's matching browser revision. Launch a process per WAV with `--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`, and `--use-file-for-fake-audio-capture=<absolute WAV path>`. Use a clean browser context and a localhost build preview. Run timing specifications serially, with concurrent CPU-heavy jobs paused, and record browser version, effective track settings, coverage and timing components. Use a validated preloaded profile for isolated timing/silence and a separate full-session test for start gesture, calibration/controller, mic ownership between screens, cursor/dwell, drawing/export, Fitts and Stop Mic. Cover real permission-denied behavior with a targeted browser test or an injected failure unit test, since fake permission accepts. |
| **Alignment and evidence** | Chromium fake WAV can start at an unknown offset relative to application capture or repeat. Use capture-path timestamps for latency and ignore unknown WAV phase for class accuracy by running that metric in Node. Report unaligned onset diagnostics as such. If the P1 marker lands, use the first marker and flag missing or ambiguous alignment. Separate proxy regression readiness from owner latency, both silence checks, and owner accuracy evidence. Owner results stay pending when the necessary recordings are absent, subject to the spec fix below. |
| **Visible diagnostics** | Normal UI shows the direction, confidence and energy, voice and confidence gate state, pen state, mic text/status, dwell ring and actionable errors. Patch visuals at display cadence, change assistive live text only for meaningful status transitions. Keep layout and theme off the capture thread. |
| **Structured debug capture** | Keep `?probe=1` and `window.__vjProbe.frames` as the test contract on a local, production-style harness build. Capture the existing `PipelineFrameEvent` records, including session-relative frame index/center time, energy/confidence, gates, velocity and timing components. Track gap/stall counters in the harness or an approved companion field. Keep all entries in memory. Exclude PCM, per-frame MFCCs, stored model, drawing and trial payloads. Use a bounded recording window, set the cap from the expected length plus margin, and report overflow as a failed measurement. Release the capture on teardown or after the harness has copied its window. **HYPOTHESIS:** a build-time harness flag can exclude this detailed probe from the public site while preserving the same production signal path. Confirm build-mode behavior before adoption. |

**DOC:** [Playwright browsers and launch][playwright], [Chromium fake audio flag source][chromium-flags], [Playwright one-worker option][playwright-parallel], [design testing strategy][design], [S1, S5, S12–S13][synthesis]. **MEASURED:** the contended proxy run fell to 93.8 frames/s and its phase-based accuracy score fell to 70.4%. Two isolated re-runs scored 95.3% and 93.9%. The report attributes the low score to the scorer's fixed clock assumption after frame loss. [Spike report §3.2][spike-report]. **UNKNOWN:** Package/browser revision and final probe overhead still need validation.

## 3. Decisions conditional on the product concept

The default below follows the frozen product flow and can be implemented from the existing contracts once the open spec issues are settled. **DOC:** [Product steering][product], [S7–S11, S14][synthesis]. The alternate mappings are **HYPOTHESIS**.

| Product choice | Default contract | Change if the owner chooses a different concept |
|---|---|---|
| Primary outcome and screens | Calibrate & Check → Voice Studio (Move/Draw, one ink stage) → Fitts Benchmark. Mic/status/Stop Mic belong to the shell. Fitts is P0 and the first P0 cut candidate if schedule threatens owner verification or drawing. | A studio-only demo removes the Fitts view from navigation under a revised scope. A benchmark-first story changes screen order and report prominence. Both preserve audio ownership and the DSP path. |
| UI component system | Large native controls with text, focus and dwell ring, a DOM cursor and raster ink. Shared small view modules for status, screen structure and the target control. | An embeddable joystick would justify a custom element at the host boundary. Multiple complex panels, dialogs or rich editing could justify an accessibility-reviewed primitive or a declarative view migration. A visual theme change affects tokens/CSS alone. |
| State shape and persistence | `AppMode` owns the current screen, mic lifecycle, profile availability, calibration status, Draw/Move and Freeze. Calibration, stroke list and Fitts block each own their transient state. A single profile plus interface settings lives in versioned localStorage. | With approved multi-profile support, model profile identity, selection and migration. With approved multi-document drawing, define document identity, undo boundaries, and permission/persistence rules before selecting storage. A return to fifth-sound shortcuts or text entry would change command/gate and interaction contracts. |
| Setup and dwell | One user activation starts the mic. Calibration advances automatically. Use the same dwell geometry and action dispatcher across subsequent screens. | Fully unaided first run including low-separability recovery requires a control path before the saved profile exists. Decide between limiting the promise to post-calibration dwell with native fallback during setup, or approving an explicit draft-profile/alternative-input setup path and testing it. A profile-free fallback needs its own rules. |

## 4. Dependency budget

**Runtime:** zero third-party packages. The single declared runtime workspace dependency is first-party `@vj/dsp`. The build's JS/CSS asset sizes are **UNKNOWN** until Task 1 produces an artifact. Track them from Vite output. The platform supplies HTML/CSS, Canvas 2D, Web Audio, Web Storage, Blob export and ESM.

**Development:** first five below are named in frozen Task 1. The sixth is a proposed explicit type-only addition for Node-facing tests/config. Confirm it in Task 1's dependency record. Exact pins are proposed from stable package metadata as of 2026-11-29. Verify once in the supported Node environment and retain one npm lockfile. Sizes are **DOC**, decimal MB of unpacked package metadata, excluding transitives unless noted. They are neither browser payload nor total install disk. Publication dates and current stable tags indicate recent maintenance activity, with no support guarantee.

| Direct dev dependency | Justification | Unpacked size and maintenance |
|---|---|---|
| `typescript@7.0.2` | Strict CLI type checks and public contracts, independently of Vite transpilation. There is no compiler API consumer in this proposal. | 2.50 MB wrapper + 27.95 MB Linux x64 compiler package. Stable release July 2026, active next tag in November. [Release notes][ts-release], [registry][reg-ts], [Linux binary][reg-ts-linux]. |
| `vite@8.4.0` | Local preview and reproducible static browser bundle. | 2.50 MB direct. Stable release November 2026. [Registry][reg-vite]. |
| `vitest@5.1.2` | Node unit/parity runner, property integration, fake clocks and consistent test reports. | 2.90 MB direct. Stable release November 2026. [Registry][reg-vitest]. |
| `fast-check@4.11.0` | Generators, shrinking and seed/path replay for spec properties. | 1.54 MB direct. Stable release November 2026. [Registry][reg-fc]. |
| `@playwright/test@1.65.1` | Real-browser device-path, network, storage, control and export assertions. | 0.029 MB direct, plus 5.06 MB `playwright` and 13.97 MB `playwright-core` at the matching version. Stable release November 2026. [Test registry][reg-pw], [Playwright registry][reg-pw-lib], [core registry][reg-pw-core]. |
| `@types/node@26.6.11` **(proposed)** | Explicit Node ambient/builtin types for Node-only config, parity and harness tests. Keep out of the DSP and browser source ambient type scope. | 2.59 MB direct. Updated November 2026. [Registry][reg-node-types]. |

**Toolchain and external test artifact.** Node 26.x plus its npm, already on the development host. Observed here: Node 26.13.1 and npm 12.2.3. Bash/Python 3 and Kiro CLI are existing local gate tools, outside the npm and browser package sets. Use the Playwright-pinned Chromium headless shell for timing on CI. It is a separate, platform-specific download. Budget on the order of **100 MB** for the browser download (**HYPOTHESIS**, exact revision/platform size **UNKNOWN**). Owner browser or system Chromium versions are evidence metadata. **DOC:** [Playwright browser management][playwright-browsers], [Vercel Node build versions][vercel-node], [existing gate][gate], [Kiro spike][kiro-spike]. Dedicated linter, formatter, test-DOM simulator, CSS compiler, framework and hosted SDK packages are outside this budget.

## 5. Proposed conventions for steering

- **Scope and ownership.** One spec task, listed `Owns:` paths and requirement IDs per work unit. Keep implementation and its paired tests in their own role-owned paths. Use `scripts/gate.sh <task-id>` under the revised per-task gate contract. Report the evidence path and owner acceptance status. Commits, pushes, deploys and shared changes are owned by the human.
- **Imports and layout.** Follow the module paths in `design.md`, with `main.ts` as the composition root and `ui/` screen/view modules. Import across the DSP workspace through `@vj/dsp` only. Keep pure core and theme independent of browser adapters and keep `theme/` free of imports outside its folder. Keep DOM and canvas refs in views/adapters.
- **Types and names.** Match existing contract filenames and symbols. New filenames and functions use `lowerCamelCase`, types use `PascalCase`, true constants use `UPPER_SNAKE_CASE`, and CSS classes/variables use kebab-case. Express units in names such as `queueMs`, `energyDb`, `sampleRateHz`, and `startSample`. Use tagged results at parser/model boundaries, `unknown` plus narrowing for external values and the declared `MicError` and causes at async capture boundaries.
- **Checks and format.** Use strict `tsc` for implicit type errors and the scoped review for explicit `any`, dependency boundaries and failure handling. Follow existing file style or use two spaces, LF, final newline, single-quoted TS strings and trailing commas on multiline literals. Avoid formatting-only changes in feature tasks.
- **Diagnostics.** Keep capture failures user-visible and actionable, with typed causes and one teardown path. Keep frame diagnostics structured, local, opt-in and bounded. Use sanitized lifecycle details for failure troubleshooting and exclude raw audio/model payloads and per-frame console logs.
- **Tests.** Use `*.test.ts` for Vitest and `*.spec.ts` for Playwright. App unit tests stay in `apps/web/e2e/unit/` under existing ownership. One fast-check test per numbered property, using the spec's `// Feature: vocal-joystick, Property N: <title>` annotation, `numRuns: 100` and `seed: 20261129`. Include requirement IDs in test descriptions or task notes and retain the failing seed/path. Run the latency spec with one Playwright worker.

**DOC:** [Ownership][structure], [design][design], [task conventions][tasks], [evidence steering][evidence].

## 6. Risks and unresolved evidence

| Risk | Evidence and checkpoint |
|---|---|
| Live microphone accuracy, thresholds and calibration length | **UNKNOWN:** owner/laptop/room/voice; held-out separation and willingness to sustain the sounds. **MEASURED:** 93.6% voiced accuracy on 1,913 proxy frames across eight speakers in Chromium; 91.1% including the spike's gate outcomes. Offline 98.6% for a post-selected vowel set on 93 speakers with within-token split. At 0 dB babble the same set scored 83.6%. Production raw energy and gates differ from spike. Record owner takes on day 1, evaluate the initial path, tune only on tuning takes, then score held-out. The ≤20-voiced-frame typical capture size uses overlapping frames. More evidence is needed before changing the window or model. [Spike report §§2–4][spike-report], [research card S3B-1][research-card], [rerank][rerank], [Design tuning][design]. |
| Main-thread contention and timing validity | **MEASURED:** one contended spike run lost effective frames and skewed the scorer. **UNKNOWN:** owner laptop load and final UI overhead. Compare base and realistic UI load locally, report frame continuity and p95/p99, verify immediate pen lift on gate close, and measure capture-to-display separately if needed. Trace first, then review the thread split if it misses. [Spike report §3.2–3.3][spike-report], [R3/R9][requirements]. |
| Browser and host portability | **UNKNOWN:** owner target setup, ignored mic constraints, Safari/Firefox behavior, background lifecycle, constrained viewports, final CSP/Blob behavior, exact workspace build and public Vercel access. Validate Node/workspace build in Task 1, then the actual owner environment and deployed browser session on the vertical slice. Treat variable render sizes as a contract issue if a supported browser supplies them, while the pure framer remains partition-invariant. [Web Audio][webaudio], [R3/R7/R12][requirements], [Vercel monorepo][vercel-monorepo]. |
| First-run hands-free recovery | **DOC:** R7.8 enables voice cursor movement with a loaded profile, R1/R2 permit retry or require a warning decision, and R8.9 puts broader dwell reachability in P1. **HYPOTHESIS:** if a required control appears before a usable profile, voice-only operation can dead-end. Test first run on both success and failed/low-separability paths. Resolve the actual hands-free promise and fallback with the product decision before implementation. [R1/R2/R7/R8/R12][requirements], [S7–S9][synthesis]. |
| Frozen spec blocks | **DOC:** review1 lists R10.4 distance-definition drift, missing required test pairing for scaffolding and browser latency blocked by absent owner fixtures. The coordinator should have `vj-spec` resolve Fitts scorer/independent oracle against one definition, pair Task 1 tests and complete the Task 11 pairs noted in review, and specify proxy regression vs owner PENDING behavior for latency. Also reconcile R1.7 timing with the schedule and the ambient silence PENDING wording. Keep Fitts target geometry consistent with the visible circle and agree on any contract edits before coding. [review1][review], [Design][design], [S1/S3/S8/S11][synthesis]. |
| Gate readiness and provenance | **DOC:** current `gate.sh` runs broad npm checks, emits a different verdict shape and uses `--base` in reviewer prompting. It does not currently implement the frozen design's paired-test existence and strict path scoping. [Current gate][gate], [Task rules][tasks]. **MEASURED:** Kiro CLI exercised spec mode, PBT metadata and hooks in its spike. [Kiro spike][kiro-spike]. **UNKNOWN:** revised gate and repo evidence chain after wiring. Coordinator to reconcile the gate and recover the day-2 mic-to-cursor checkpoint. |
| Fixture privacy/redistribution | **DOC:** the Hillenbrand source licence was unverified, and the frozen plan names a committed parity WAV copied from it. **UNKNOWN:** redistribution permission. Keep source and generated proxy WAVs local unless permission is documented. If a checked-in parity fixture is needed, propose generated/cleared PCM with oracle-generated expected coefficients and preserve local proxy evidence, through a spec update. Keep owner audio and labels local by default. [Spike report §2][spike-report], [Task 2 and parity criteria][tasks], [Harness README][harness]. |
| Demo benchmark and evidence claims | **UNKNOWN:** owner bits/s, dwell comfort, minimum target sizing on target display, and the diagnostic probe's production-build behavior. Prototype check with the actual owner flow and record one local PNG. Treat the Harada cohorts as study context and the spec's 0.8 bits/s as a stretch. Report owner/proxy and timing scopes on every result. [Requirements R6/R10][requirements], [Harada et al. 2009][harada], [rerank][rerank]. |

## Proposed ADRs

1. [ADR-001 · Static app and shared DSP boundary](adr/ADR-001-static-app-and-shared-dsp.md)
2. [ADR-002 · Capture thread and spike DSP port](adr/ADR-002-audio-thread-and-dsp.md)
3. [ADR-003 · Native UI and theme tokens](adr/ADR-003-native-ui-and-theme.md)
4. [ADR-004 · App mode and microphone lifecycle](adr/ADR-004-app-mode-and-mic-lifecycle.md)
5. [ADR-005 · Deterministic replay and fake-mic testing](adr/ADR-005-replay-and-browser-testing.md)
6. [ADR-006 · Workspace build and static hosting](adr/ADR-006-workspace-and-static-hosting.md)
7. [ADR-007 · Local persistence and diagnostics](adr/ADR-007-local-data-and-diagnostics.md)

[design]: ../../../.kiro/specs/vocal-joystick/design.md
[requirements]: ../../../.kiro/specs/vocal-joystick/requirements.md
[tasks]: ../../../.kiro/specs/vocal-joystick/tasks.md
[product]: ../../../.kiro/steering/product.md
[tech]: ../../../.kiro/steering/tech.md
[structure]: ../../../.kiro/steering/structure.md
[evidence]: ../../../.kiro/steering/evidence.md
[synthesis]: ../../spec-debate/SYNTHESIS.md
[review]: ../../spec-debate/review1.json
[gate]: ../../../scripts/gate.sh
[infra]: ../../../infra/README.md
[harness]: ../../../tools/harness/README.md
[spike-report]: ../../../kiroween-research/runs/2026-11-29-research-driven/spikes/vj/REPORT.md
[spike-core]: ../../../kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js
[kiro-spike]: ../../../kiroween-research/runs/2026-11-29-research-driven/kiro-spike-a/REPORT.md
[research-card]: ../../../kiroween-research/runs/2026-11-29-research-driven/p2/s3b/cards.md
[rerank]: ../../../kiroween-research/runs/2026-11-29-research-driven/final/rerank-codex.md
[harada]: https://people.ece.uw.edu/bilmes/p/mypubs/harada2009-longitude.pdf
[webaudio]: https://www.w3.org/TR/webaudio-1.1/
[media]: https://www.w3.org/TR/mediacapture-streams/
[worklet-guide]: https://developer.chrome.com/blog/audio-worklet-design-pattern/
[web-storage]: https://html.spec.whatwg.org/multipage/webstorage.html
[custom-elements]: https://html.spec.whatwg.org/multipage/custom-elements.html
[canvas]: https://html.spec.whatwg.org/multipage/canvas.html
[css-vars]: https://www.w3.org/TR/css-variables-1/
[wcag]: https://www.w3.org/TR/WCAG22/
[target-size]: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
[lit]: https://lit.dev/docs/
[preact]: https://preactjs.com/guide/v10/getting-started/
[svelte]: https://svelte.dev/docs/svelte/overview
[react]: https://react.dev/learn
[solid]: https://docs.solidjs.com/
[radix]: https://www.radix-ui.com/primitives/docs/overview/accessibility
[meyda]: https://meyda.js.org/audio-features
[vitest]: https://vitest.dev/guide/
[fast-check]: https://fast-check.dev/docs/tutorials/quick-start/
[playwright]: https://playwright.dev/docs/api/class-browsertype#browser-type-launch
[playwright-browsers]: https://playwright.dev/docs/browsers
[playwright-parallel]: https://playwright.dev/docs/test-parallel#disable-parallelism
[chromium-flags]: https://chromium.googlesource.com/chromium/src/+/refs/heads/main/media/base/media_switches.cc
[npm-workspaces]: https://docs.npmjs.com/cli/v11/using-npm/workspaces/
[node-ts]: https://nodejs.org/api/typescript.html#type-stripping
[vite-features]: https://vite.dev/guide/features.html#typescript
[vite-deploy]: https://vite.dev/guide/static-deploy.html#github-pages
[vercel-monorepo]: https://vercel.com/docs/monorepos
[vercel-root]: https://vercel.com/docs/monorepos/monorepo-faq#how-can-i-share-source-files-and-packages-between-projects
[vercel-node]: https://vercel.com/docs/functions/runtimes/node-js/node-js-versions
[cloudfront]: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html
[csp]: https://www.w3.org/TR/CSP3/#directive-connect-src
[ts-release]: https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
[reg-ts]: https://registry.npmjs.org/typescript/7.0.2
[reg-ts-linux]: https://registry.npmjs.org/@typescript%2ftypescript-linux-x64/7.0.2
[reg-vite]: https://registry.npmjs.org/vite/8.4.0
[reg-vitest]: https://registry.npmjs.org/vitest/5.1.2
[reg-fc]: https://registry.npmjs.org/fast-check/4.11.0
[reg-pw]: https://registry.npmjs.org/@playwright%2ftest/1.65.1
[reg-pw-lib]: https://registry.npmjs.org/playwright/1.65.1
[reg-pw-core]: https://registry.npmjs.org/playwright-core/1.65.1
[reg-node-types]: https://registry.npmjs.org/@types%2fnode/26.6.11
