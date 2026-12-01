Read-only code review. Do not edit any file, do not run builds or installs. Do not read ~/.ssh, ~/.aws, ~/.kiro,
~/.claude*, ~/.codex, ~/.gemini, ~/.config, .env files; do not print environment variables. Answer on stdout only.

Review commit 151f8f9 (`git show 151f8f9 -- apps/web/src packages/vj-vision/src`). Spec: docs/INTERACTION-FROZEN.md
(FROZEN: do not propose design or gesture changes). Find real defects only: left/right eye role mapping wrong for a
mirrored (swap) profile or a left-only user; left-eye Back acting in Rest/Held or twice; the hold bar label; Tẩy hình
hit testing (stamps, curves, pencil strokes, erased areas), undo/redo/history consistency after an erase, PNG export
with ErasePen (destination-out must not punch through the white background); the head-direction step (auto-centre
and Căn giữa): wrong flip, flip while the user does not turn, stored flag, lock/reanchor with invertX; Đảo chiều.
For each: severity block|concern|nit, file:line, trigger, consequence. At most 12, most severe first. Verdict.
