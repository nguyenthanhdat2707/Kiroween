---
inclusion: always
---
# Tech

- TypeScript (strict, no `any`), Vite, npm workspaces. Node 26.
- `packages/vj-dsp`: pure TS, no DOM. Framing 25 ms Hamming / 10 ms hop at 16 kHz, pre-emphasis 0.97, FFT 512, 26 mel filters, MFCC c1..c12 (c0 dropped; loudness handled separately), diagonal Gaussian classifier, posterior confidence, motion gate. Must stay numerically equivalent to the spike reference `kiroween-research/runs/2026-11-29-research-driven/spikes/vj/vj-core.js` (max abs MFCC error ≤ 1e-5).
- `apps/web`: AudioWorklet capture (`echoCancellation/noiseSuppression/autoGainControl: false`, `AudioContext({sampleRate:16000})`), UI, canvas. Depends on `vj-dsp`.
- Tests: Vitest + fast-check (unit and property tests, deterministic seeds), Playwright with Chromium flags `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream --use-file-for-fake-audio-capture=<wav>` for browser regression.
- Hosting: static build on Vercel now; AWS (S3 + CloudFront) later. **Do not introduce AWS services, a backend, or any network call that carries audio-derived data.**
- Dependencies: prefer none; any new runtime dependency needs a one-line justification in the PR/task notes.
