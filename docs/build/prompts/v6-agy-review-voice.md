Read-only code review. Do not edit any file, do not run builds or installs, no network. Do not read ~/.ssh, ~/.aws,
~/.kiro, ~/.claude*, ~/.codex, ~/.gemini, ~/.config, .env files; do not print environment variables. Stdout only.

Review commit 1d5c7d7 (`git show 1d5c7d7 -- apps/web/src packages/vj-dsp/src scripts`). Spec: the owner wants English
commands next to Vietnamese, voice teaching of core commands, and "only my voice" gating (docs/build/prompts/
v6-agy-voice.md); privacy rules .kiro/steering/privacy.md. Interaction is FROZEN (docs/INTERACTION-FROZEN.md).
Find real defects only: privacy (anything audio-derived leaving the browser or stored beyond numeric templates),
language switch races (engine reload, stale results applied in the wrong language), teaching recording interfering
with live commands, DTW override acting on chatter or acting twice with ASR, speaker gate blocking every command
or never blocking, stored data validation, CSP/vendor build checks, English parser mapping to wrong intents.
For each: severity block|concern|nit, file:line, trigger, consequence. At most 12, most severe first. Verdict.
