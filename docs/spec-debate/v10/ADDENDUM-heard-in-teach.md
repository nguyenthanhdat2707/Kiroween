# Addendum to v10 section B.4 (owner, 2026-12-02)

The live "Heard: …" feedback must also appear INSIDE the Teach panel while recording, not only in normal drawing mode.

- While a take is being recorded, show what the recogniser/segmenter currently perceives: the level bar already exists; add a line
  “Heard: your voice (take n/3)” as soon as a take is captured, and “Heard: <command word> — matches your taught “<command>” (score x.xx)”
  when a word is compared against existing templates (for example when re-teaching, or in the speaker-score note).
- When ASR returns text during teaching, show “Heard: <text>”. Keep it visible ~1.5 s, same style as the normal-mode HUD.
- Reuse the same HUD/heard component and strings as normal mode so both look the same; English only.
- No network calls; do not edit tests.
