# Seat E round 1: Kiroween judge lens

**Verdict:** needs changes. The spec is buildable, but the submission cannot yet prove "built with Kiro", and Potential Impact is the weakest criterion.

## Judge scores (1–10, draft as written)

| Criterion | Score | Reason |
|---|---|---|
| Potential Impact | 4 | Beneficiary is stated as people who cannot use their hands, yet the demo user is the developer and no clinical claims are allowed. Nothing in the tasks shows impact beyond a Fitts number. |
| Technological Implementation (incl. Kiro use) | 6 | DSP parity (R6.2, 1e-5), property tests, and interface contracts are strong. Kiro's role is not evidenced (finding 1). |
| Design | 5 | The spec is detailed, but the user-facing design (wizard, VoiceDraw, theme) is thin, and the theme is P1. |
| Innovation | 6 | Self-chosen vowel sounds, a confidence-gated cursor, and a Fitts score next to 2009 numbers are a clear resurrection angle. |
| Presentation | 4 | No task produces the under-3-minute video, the write-up, or a demo script. |

Round 1 pass/fail: theme is at risk (P1 only), and "built with Kiro" is at risk (finding 1).

## Findings

1. **block** · `requirements.md` Assumptions and `tasks.md` Notes; `structure.md` lists "Kiro session ledger" under `docs/evidence/` · **evidence:** `tasks.md` Done criteria say "the verdict file in `docs/evidence/gates/`", and no task writes `tasks.meta.json` or a session ledger · **trigger:** at submission the judge asks for proof that Kiro built the app · **consequence:** the write-up can cite only gate verdicts, which show a test passed and not which tool wrote the code. Round 1 "built with Kiro" is not evidenced. · **proposed change:** add task 0.1 [test-builder-owned ledger writer, coordinator-run]: "Each `tasks.md` task run by a Kiro sub-agent writes `.kiro/specs/vocal-joystick/tasks.meta.json` with task id, agent, model, start/end, gate verdict path. The write-up cites this file." · **cost:** 1.5 h.

2. **concern** · `tasks.md` 12.1 and 12.8; `kiro-spike-a/REPORT.md` T2 · **evidence (spike):** "Shell not granted → it could not run tests and left the task in progress." · **trigger:** a Kiro sub-agent runs the `[test]` tasks without shell access · **consequence:** the tests are written but never executed by the agent that wrote them, and the gate is the only proof. This weakens the "Kiro ran the work" story. · **proposed change:** grant the `vj-test-builder` agent shell with an allow-list of `scripts/gate.sh *` only (headless `ask` is deny, per spike A). · **cost:** 1 h.

3. **concern** · `structure.md` (ownership table), `tasks.md` Overview "[test] = Kiro `vj-test-builder`" · **evidence:** the agent is named in every `[test]` task, but no agent definition or `.kiro/hooks` entry is listed in the ownership table · **trigger:** a reviewer checks for the custom agent named in the ownership rules · **consequence:** the write-up cannot cite a custom agent unless the file exists. The spike's custom read-only reviewer (`t3-review.json`, 1 block, 9 concerns, 2 nits) is the only verified custom-agent evidence. · **proposed change:** add `.kiro/agents/vj-test-builder.json` (tools: read, write limited to `packages/*/test/`, `apps/web/e2e/`, `tools/harness/`) and `.kiro/agents/vj-reviewer.json` (read-only) to the ownership table. Owner approves the paths. · **cost:** 1 h.

4. **concern** · `tasks.md` 12.8 · **evidence:** "asserts that each exists, that the accuracy report states `fixtureSource` as `owner` or `proxy`" · **trigger:** the gate runs with only proxy fixtures · **consequence:** this is the same gap review0 already marks block for R5.6/R5.7. For judge purposes, 12.8 proves a file exists, not that Kiro's output was checked on the owner's voice. · **proposed change:** 12.8 fails when `fixtureSource` is `proxy`, and the write-up labels the accuracy result "proxy" until owner recordings exist. · **cost:** 1 h.

5. **concern** · `requirements.md` R11 (P1); `tasks.md` 11.1 "build-time script in `scripts/`" and 12.7 · **evidence:** R11.4 requires a contrast script that "fails the build when any pair is below its required ratio" · **trigger:** the P0 slice slips and task 11 starts · **consequence:** the theme is P1, so it adds work (tokens, contrast script, reduced-motion test, byte-identical DSP check) without moving Potential Impact. The "theme" pass/fail needs only a visible Halloween layer with WCAG AA text, not a build-time checker. · **proposed change:** merge R11.1–R11.4 into one P0 acceptance: "THE Web_App SHALL apply a Halloween theme to every screen, with text contrast checked once by a unit test." Drop the build-script hook from 11.1. · **cost:** saves about 2 h; adds 0.5 h to rewrite R11.

6. **concern** · `design.md` Components (`pngExport.ts`, `voiceDrawCanvas.ts`) and `requirements.md` R9 · **evidence:** R9.9 requires PNG round-trip "excludes the cursor overlay" and Property 30 is a browser test · **trigger:** a judge expects to see the drawing in the video · **consequence:** R9 is valued by the judge (visible output), but the spec has no task that produces a shareable image in the demo. · **proposed change:** add to 12.4 a checked artifact: export one PNG from the calibrated owner session into `docs/evidence/demo/` and reference it in the write-up. · **cost:** 1 h.

7. **nit** · `design.md` Testing Strategy, `tasks.md` Property coverage line · **evidence:** 38 properties; Notes list "P30 in 12.4; P37 in 12.7" · **trigger:** the judge counts property-based tests as Kiro evidence · **consequence:** the count is strong, but properties P37 (theme byte-identical) and P38 (storage keys) test presentation or storage rules that are cheap to check in one unit test. · **proposed change:** keep the P-number list as is for the write-up, and mark P37 and P38 as unit tests so the property count reflects real PBT (about 30). · **cost:** 0.5 h.

8. **concern** · `tasks.md` Overview and Notes · **evidence:** no hook is configured. The spike found that `SubagentStop` fires and file hooks only see Kiro's own edits. · **trigger:** the gate is run by hand after each sub-agent finishes · **consequence:** the spec has no Kiro hook evidence, so "Kiro hooks" cannot appear in the write-up. · **proposed change:** add a `SubagentStop` hook that runs `scripts/gate.sh <task-id>` and writes the verdict path to `tasks.meta.json`. Owner approves `.kiro/hooks/` as a new path. · **cost:** 1.5 h.

## Cut list

- R11 build-time contrast script and task 11.1 (see finding 5). Move the rest of R11 to one P0 acceptance.
- 12.8 as a separate evidence spec. Replace with the gate check in finding 4.
- Tasks 5.7 and 12.8 "checkpoint" wording. These are tests, so rename them only.

Nothing else should be cut. The DSP parity, separability, and Fitts scoring tests give the judge concrete Kiro-generated, verified work.

## Questions for the owner

1. May `.kiro/agents/` and `.kiro/hooks/` be added to the ownership table? The current `structure.md` does not list them, and findings 3 and 8 depend on them.
2. Who writes `docs/evidence/` ledger entries: the gate script, or the sub-agent run? Finding 1 needs one answer.
3. Is the demo user the owner, with the owner's voice as the only impact evidence? If yes, Potential Impact will stay at 4 unless a second person's session is planned.
