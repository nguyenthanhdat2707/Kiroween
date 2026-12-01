Fix the findings of docs/build/v5/out-agyvver.md section "new defects" (1 block + concerns 2-5 + the nit) in the voice
code. Same rules as before: edit apps/web/src/** and packages/vj-dsp/src/** only; do NOT edit tests; no network; no git;
do not read ~/.ssh, ~/.aws, ~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config, .env files; do not print environment
variables. Interaction is FROZEN.
Required: (1) a handled utterance never blocks the next one: clear the active utterance/segment token whenever it is
handled (any path) and on a new segment; tokens are per-segment, never shared; (2) a suppressed short segment never
leaves a stale "handled" marker; (3) with "Chỉ nghe giọng tôi" on, sounds with no recognised text (empty ASR, unvoiced
clicks/coughs/breaths) are ignored silently — "Không đủ tiếng…" only when ASR recognised a command but the voice could
not be checked; (4) a teaching take does not start until the room measurement is over (show "Chờ…" then the prompt),
and the floor keeps adapting downward between takes; (5) the teach panel shows the effective state of "Chỉ nghe giọng
tôi" for the current language. Then `npm run typecheck`, `cd apps/web && npx vitest run e2e/unit` once (at most 2
runs), list intended failures, fix others. Report to stdout.
