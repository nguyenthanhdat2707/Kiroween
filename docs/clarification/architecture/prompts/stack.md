# W2.1 — System architecture and technology stack (Codex, gpt-6.2-sol, effort high)

Read `docs/clarification/COMMON.md` (binding) and its inputs, especially `spikes/vj/REPORT.md`, `spikes/vj/vj-core.js`, the current spec design.md, and `docs/spec-debate/SYNTHESIS.md`. Output folder: `docs/clarification/architecture/` — write `STACK.md` and draft ADRs in `adr/ADR-NNN-<slug>.md`.

Goal: one consistent architecture and stack that every agent will follow, so no agent picks its own framework, library, pattern or layout. Default to native capabilities; add a dependency only with a clear reason.

In `STACK.md`:
1. **Architecture overview** — modules and boundaries (pure DSP vs browser audio vs app state vs UI), data flow from microphone to cursor/canvas, threading (AudioWorklet vs main thread vs Worker), timing/latency budget, persistence, error/stall handling. ASCII diagram.
2. **Decision table** for each area: application architecture; frontend framework (consider: none/vanilla TS + Web Components, Lit, Preact, Svelte, React, Solid); UI component system; styling & design-system delivery (CSS custom properties vs alternatives); audio processing & DSP (AudioWorklet + TS, WASM, Meyda or other libs vs port of `vj-core.js`); state management (reducer/store patterns vs libraries); testing (Vitest, fast-check, Playwright, alternatives) and the fake-mic harness; build tooling & package management (Vite, npm workspaces vs pnpm, TS config); deployment (Vercel static now, AWS S3+CloudFront later); logging/debugging/observability inside the app (diagnostics overlay, structured frame logs); repository structure and coding conventions (naming, module layout, error types, lint/format).
   For each: options considered → scores on fit, performance/latency, compatibility, maintainability, complexity/dependency overhead, accessibility, testability, implementation time, future extensibility (1–5) → **recommendation** → evidence (MEASURED / DOC with URL / HYPOTHESIS) → what would change the decision.
3. **Decisions that depend on the product concept** (UI component system, state shape, screens) — give a default and say what concept choice would change it.
4. **Dependency budget** — the complete list of runtime and dev dependencies you recommend, with justification, size and maintenance status. Runtime dependencies should be near zero.
5. **Conventions** — a short, enforceable list (file layout, naming, error handling, logging, test naming, commit/task scoping) suitable to paste into steering/AGENTS.md.
6. **Risks and unverified assumptions**.
Write ADRs only for the 5–8 most important decisions (context, options, decision, consequences, status: Proposed).
You may read web documentation (read-only). Do not install packages. Time box 45 minutes.
