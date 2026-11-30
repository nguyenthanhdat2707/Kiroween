# A2 — Feasibility inside the current architecture (agy API route, Neon medium)

Read `docs/ai-drawing-research/COMMON.md`. Output `docs/ai-drawing-research/out/a2-feasibility.md` (≤ 2,500 words). Time box 40 minutes.
Evaluate concrete technical options and their conflicts with the architecture (static, no backend, audio never leaves device, zero runtime deps preferred):
1. Speech recognition in the browser: Web Speech API (where does audio go? Chrome sends to a server — check current docs), on-device options (Whisper via WASM/WebGPU such as transformers.js / whisper.cpp wasm, Vosk-browser, Moonshine), model sizes, load time, latency, accuracy on short commands, and whether they coexist with our 16 kHz AudioWorklet capture and the 4-sound classifier on the same mic (mode switching: "command mode" vs "joystick mode").
2. Language understanding: grammar/keyword parser (no LLM) vs on-device LLM (WebLLM/WebGPU, small models) vs cloud LLM API (needs a key and a backend or user-provided key — privacy and the no-backend rule). Typed text by a helper as an alternative.
3. Shape generation: parametric primitives from a small command grammar vs LLM→SVG; how output becomes editable strokes in our Canvas history (Undo).
4. For each option: size/download, latency, cost, privacy, implementation hours, risk, and what in `docs/spec/03-kien-truc.md` would have to change. Conclude with: (a) what is feasible before 2026-12-05 without breaking principles, (b) what only makes sense after the hackathon.
