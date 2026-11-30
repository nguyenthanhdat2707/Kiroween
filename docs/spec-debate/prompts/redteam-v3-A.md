You are an independent red-team reviewer. Read-only: do not edit any file. Do not read ~/.ssh, ~/.aws, ~/.kiro,
~/.claude*, ~/.codex, ~/.gemini, ~/.config, any .env file, and do not print environment variables.

Read `docs/spec-debate/INTERACTION-V3-DEBATE.md`, then verify its claims against the code:
`packages/vj-vision/src/head.ts`, `packages/vj-vision/src/clutch.ts`, `packages/vj-fusion/src/fusion.ts`,
`packages/vj-dsp/src/constants.ts`, `apps/web/src/core/commandTable.ts`, `.kiro/specs/vocal-joystick/requirements.md`
(R10, R13, R14). Also `.kiro/steering/product.md`.

Your perspectives: (1) HCI and accessibility for people who cannot use their hands, (2) computer vision / head
tracking, (5) system architecture and interaction design.

Attack these decisions hardest:
- §1 adaptive settle with hysteresis (thresholds 2°/s in, 5°/s out, exit radius max(0.2°, 3σ), 150 ms, 120 ms
  glide). Does it swallow deliberate slow aiming? Is a jump on exit visible? Better known techniques
  (e.g. speed-dependent gain, Kalman, target-aware filtering, dwell bubbles)? Cite sources you are sure of only.
- §1 fine mode ("tinh chỉnh", gain ÷3 via clutch offset): is it learnable, does it fight the absolute mapping?
- §3 latch at utterance onset − 100 ms, rejection of blink-based locking.
- §4 state machine and arbitration: find conflicts, missing transitions, ambiguous priorities, cases where a
  user gets stuck or a command fires twice. Pay attention to the 400 ms wait the burst channel suffers.
- §5 scope vs a deadline of 2026-12-05 05:00 with one developer plus agents.

Output (stdout, Markdown, at most ~120 lines): findings with severity `block | concern | nit`; a `block` must
state location (file:line or section), evidence (quoted), trigger and consequence. Then "what I would change"
as a short concrete list. Mark every claim as confirmed-from-code, literature, or inference. No praise.
