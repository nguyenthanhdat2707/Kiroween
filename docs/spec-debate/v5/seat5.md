Read docs/spec-debate/v5/BRIEF.md (context, owner principle, questions) and the four independent answers:
docs/spec-debate/v5/out-seat1.md (HCI/a11y, Gemini Hydrogen), out-seat2.md (gesture vocabulary and layout, Kiro
Claude Opus), out-seat3.md (architecture/cost, Kiro Claude Sonnet), out-seat4.md (screening, Codex or Claude).
A seat file may be empty or an error if that agent failed; say so and continue. Verify code claims against the
repository where they matter (file:line). Your seat: (5) final red team and judge.
- Find where seats disagree, decide each with a reason, and list seat claims that are wrong (with evidence).
- Test the owner principle: walk through a first-time user who never speaks and draws a small Halloween card
  (choose colour, draw a circle and a freehand stroke, change width, undo a mistake, rest, export). Every step must
  have an action path; name any step that still needs voice or a hand.
- Output: `## Verdict` (the chosen interaction in ≤ 12 lines), `## Action map` (table: feature → action path → voice
  alternative), `## Decisions` (Q1–Q9 one line each with the winning seat or your override), `## Wrong claims`,
  `## Build order` (≤ 6 items with hours, and a cut list), `## Owner tests`. ≤ 170 lines. No praise.

Output rule: print the complete report as your final answer on stdout. Do not write or edit any file, do not use plan files.
