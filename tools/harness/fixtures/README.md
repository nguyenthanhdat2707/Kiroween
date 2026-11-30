# Harness fixtures (task 2.2)

Owner: `vj-test-builder`. Requirements: R5.1, R5.7, R4.9.

## `proxy/` — **not generated yet**

Synthetic proxy fixtures (`source: 'proxy'`) come from `node tools/harness/make-proxy.mjs` (`--check` compares bytes with disk). The generator could not be run when this task was written (no shell access), so no WAV or label file exists. Expected output:

| Base name | takeSet / takeId | Content |
|---|---|---|
| `calibration-c1` | calibration / c1 | 2 s silence, then 5 × PLACE, 5 × MENU, 5 × CANCEL, class-blocked |
| `tuning-t1` | tuning / t1 | same sounds, shuffled |
| `heldout-h1` | heldout / h1 | same sounds, shuffled, second synthetic speaker |
| `silence-z1` | silence / z1 | 30 s at −70 dBFS RMS |
| `ambient-a1` | ambient / a1 | 30 s brown noise at −40 dBFS RMS |
| `speech-negative-s1` | speech-negative / s1 | 24 long gliding syllables with other formants |

Each has `<base>.wav` (16 kHz mono 16-bit) and `<base>.labels.json` (Label_Track, half-open `[startMs, endMs)`), plus `manifest.json` with SHA-256 digests. TakeIds are unique across take sets (R5.7). Proxy audio is synthetic: it checks the pipeline, it is not evidence of accuracy on a person (R5.9).

## Owner takes

Recorded with `node tools/harness/recorder/serve.mjs` and `http://127.0.0.1:8765/`, saved as local downloads. Labels are cue windows on the audio clock, not burst-exact labels. Owner takes are owner data and are absent until recorded.
