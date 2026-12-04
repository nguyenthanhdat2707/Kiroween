# Voice command usability — owner request, 2026-12-04

The owner reported that Heard correctly displayed commands such as `blue color` and `pencil`, but commands did not act after teaching click. The owner explicitly prioritised usable commands over distinguishing different speakers.

## Confirmed implementation causes

- `voiceIntent.ts` accepted `color blue` but not `blue color`.
- `spoken.ts` rejected recognised commands as `not-enough-voice` when the optional speaker filter could not verify voiced frames.
- Confident taught-word matches could override valid short ASR commands and defer their fast path.

## Implemented scope

- Accept both orders with `color` and `colour` for all eight supported English preset colours; include the same aliases in the ASR grammar.
- Valid ASR commands take precedence over taught templates. Taught sounds still recover empty or unparseable recognition and remain a timeout fallback.
- Begin each app session with speaker filtering off, preserving all taught samples and profiles. The user can explicitly enable filtering during a session; this still applies the existing strict checks.
- Explain how to disable the filter when it blocks a recognised command.

## Test/spec follow-up

The SG4 assertions in `apps/web/e2e/unit/spokenGate.test.ts` requiring confident DTW to override valid ASR contradict the owner's new priority. They need revision by the test owner; implementation work did not edit them. Add coverage for taught-click audio paired with valid `pencil` and colour ASR, colour aliases in the grammar, and loading an old speakerOnly profile with filtering initially off. Do not claim speaker isolation or real-microphone accuracy from synthetic tests.
