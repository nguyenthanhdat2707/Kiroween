# Handoff: cloud voice assistant debate (new coordinator session)

You are the coordinator for ONE job: the structured debate about `docs/spec-debate/v11/DESIGN-cloud-voice.md`. A different session coordinates the code work (v11 drift, face grace);
do not touch `apps/web`, tests, `AGENTS.md`, or `docs/INTERACTION-FROZEN.md`. Read `AGENTS.md` first and `docs/spec-debate/v11/DEBATE-cloud-voice.md` (the full protocol, roles and output files).

## State at handoff
- Design v1 written by Codex `gpt-6-astra` high (done). Open owner decisions it noted: retention of voice data, and an accessible push-to-talk under the frozen interaction.
- Round 1 (blind) was started by the previous coordinator in run `run_a0adf4ae2c61`: CRITIC-N (agy `gemini-4-neon-high`, API), CRITIC-H (agy `gemini-4-hydrogen-high`, Pro), CRITIC-K (Kiro). They write
  `docs/spec-debate/v11/debate/R1-N.md`, `R1-H.md`, `R1-K.md`. This session starts only after all three files exist (the previous coordinator checks and tells the owner).
- Old pending tasks for the author reply, round 2 and final in `run_a0adf4ae2c61` are cancelled; create your own run and tasks.

## Your steps (use the Orca CLI only: `$ORCA_CLI_COMMAND` = `/home/tdat/.config/orca/linux-orca-cli-shim/orca`, never bare `orca`)
1. Verify the three R1 files exist and are non-empty; read them.
2. AUTHOR reply: `orchestration worker-start --environment local --worktree current --agent codex --model gpt-6-astra --effort high --keep-open --spec-file <brief>` ->
   writes `debate/R1-reply.md` and updates the design to v2 (changelog on top; rejected points stay listed).
3. Round 2 (cross): three critics in parallel, each told to read v2, all R1 files and R1-reply, write `debate/R2-<H|N|K>.md` per the protocol.
   - N: `--agent antigravity --model gemini-4-neon-high` (paid API route; fine).
   - H: Pro route has no Orca agent id. Fallback (allowed, say so when you do it): `terminal create --command "env -u GEMINI_API_KEY agy --model gemini-4-hydrogen-high" --keep-open`,
     `terminal wait --for tui-idle`, then `worker-start --terminal <handle> --keep-open --spec-file <brief>`.
   - K: `--agent kiro` (Orca cannot set the Kiro model at launch; it uses its own config). At most 1 Kiro session at a time (the other coordinator may have a Kiro code session running).
4. FINAL: Codex again -> `DESIGN-cloud-voice.md` v3 + `debate/FINAL-summary.md` with an "Unresolved disagreements - owner decides" section and the exact amended `AGENTS.md` rule text.
5. Report to the owner in Vietnamese: decisions, unresolved disagreements, what is unverified. Do not amend `AGENTS.md` yourself, do not commit or push.

## Rules for every worker you start
Write multiline briefs to files and pass `--spec-file`; no heredocs; no polling (Orca wakes you); keep terminals open (`--keep-open`), the owner wants to watch; Codex quota is limited,
use it only for the author steps; state model/effort before each launch; no code, no network calls from the workers, they edit only their own debate file (the author also edits the design).
