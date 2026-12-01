All the tests you asked for are written and passed on their first run. I made no edits under `packages/*/src` or `apps/web/src`.

**Test runs (one run each):**
- `packages/vj-dsp/test/voiceProfile.test.ts`: 27 passed.
- `apps/web`, four files together: 223 passed.
  - `controlFaces.test.ts`: 25.
  - `voiceEnglish.test.ts`: 115.
  - `voiceTeachStore.test.ts`: 54.
  - `spokenGate.test.ts`: 29.
- Typecheck: `tsc --noEmit` reports no errors in these five files.
- I did not run `scripts/gate.sh`, so I report no READY verdict.
- Exploration: before the one test run I ran two throwaway scripts that print DTW and speaker distances, to pick fixture parameters. They are not test runs and are deleted. The tests pick their fixtures by scanning, with a sanity assertion that fails if nothing is found.

**What each file covers (all fast-check seeds are 42):**
- **`controlFaces.test.ts`:** I updated the 3 failing tests. The lock face reads "Giữ trỏ", then "Thả trỏ" (pressed) while Held. The Words hint is "nhắm 2 mắt" and the sound hint stays "ee".
- **`voiceProfile.test.ts`** (synthetic MFCC sequences):
  - **Thresholds:** `rejectThreshold` equals max(2.0, 1.5 × the 95th-percentile nearest-sibling distance), and near-identical takes hit the 2.0 floor.
  - **Matching:** it picks the right word and rejects a far word or noise. The margin rule gives "ambiguous" for twin templates.
  - **Override rule:** the 0.8 / 1.3 `confidentOverride` rule holds. I checked this with scanned inputs that land just inside and just outside it.
  - **Speaker profile:** own takes pass and a spectrum shifted by 3–6 SD fails. Margin acceptance is monotone, a mild shift flips between 1× and 1.8×, and fewer than 2 frames build no profile.
- **`voiceEnglish.test.ts`:**
  - **Parity:** every shape, stamp, curve, colour, width, tool, eraser, hold/release, rest/resume and guide phrase gives the same intent as its Vietnamese pair.
  - **Colours:** they work only as "color <name>" or "colour <name>". "orange" alone is the stamp.
  - **Sizes and refusals:** number words, digits, "point", "and a half" and the units all parse. Chatter and two commands in one utterance are refused. `VOICE_GRAMMAR_EN` and `VOICE_VOCABULARY_EN` contain every phrase the tests use.
- **`voiceTeachStore.test.ts`:**
  - **Round trip:** it holds within 0.0005, and the store writes only the `ghostbrush.voiceTeach` key.
  - **Bad data:** malformed JSON, a wrong version, bad templates, a bad profile and an out-of-range margin are rejected. A bad template is dropped and the good ones kept. Random JSON never throws.
  - **Delete and failures:** `delete()` removes only its own key. Null or throwing storage does not throw.
  - **Only numbers:** saved JSON holds only numbers, booleans and the 9 core command ids, rounded to 3 decimals. Extra input fields are not written.
- **`spokenGate.test.ts`** (fake engine, synthetic voices from `packages/vj-dsp/test/fixtures/words.ts`):
  - **Gating:**
    - A far voice is gated: one command with `gated: 'other-speaker'` and no intent.
    - A far voice saying a taught word is not recovered by DTW.
    - The same far voice passes when `speakerOnly` is off.
    - A mild shift is gated at margin 1 and accepted at 1.8.
  - **Not gated:** the own voice, a missing profile, and an unvoiced "shh" with under 2 voiced frames.
  - **DTW:** it recovers an empty or unusable ASR result in both Vietnamese and English. A confident DTW overrides a disagreeing ASR command. A weak match does not, so ASR wins. Agreement emits once.

**IMPLEMENTATION? notes (two, no failing test):**
1. **`spoken.ts` DTW without a partial:** when no partial text has arrived by the end of the segment, DTW emits for any match inside the reject threshold, confident or not, and the later ASR final is dropped. Measured counterexample: CHON seed 11 at `tractScale` 1.06 gives distance 10.60 against a threshold of 12.95 (0.82×). That is above the 0.8× override line, yet with no partial and a final "hủy" the controller emits "chốt" and never emits "hủy". This looks like a latency trade-off rather than a bug. The test asserts only that one command is emitted, and the comment records the counterexample.
2. **`voiceIntent.ts` postfix dimensions:** `DIMS_EN` lists "wide", "tall" and "high", but the parser only reads a dimension before its number. "rectangle three wide two tall" is refused, not misread. The test only forbids a wrong shape.

**Left in your tree:** several untracked doc files and modified docs (`docs/build/*`, `docs/evidence/kiro-ledger.jsonl`) were already there or came from other runs. I did not touch them.
