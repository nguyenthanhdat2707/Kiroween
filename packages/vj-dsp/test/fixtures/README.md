# vj-dsp test fixtures (task 2.2)

Owner: `vj-test-builder`. Consumed by task 5.1 (`parity*.test.ts`, Property 16, R6.1).

## `parity-fixture.json` — **not generated yet**

The tool that creates it could not be run when this task was written (no shell access). Generate it once, then review and keep it frozen:

```
node tools/harness/make-parity-fixture.mjs            # refuses to overwrite
node tools/harness/make-parity-fixture.mjs --check    # regenerate in memory, compare to disk
```

Schema 1: `{ schema, kind: 'mfcc-parity', sampleRateHz, frameLength, hopLength, generator, reference: {path, sha256, entry}, pcm: {encoding: 'int16le-base64', decode, sampleCount, sha256, data}, frameCount, frames: [{index, mfcc: number[13]}] }`.

- PCM is generated, seeded (`20261129`), 32000 samples (2.0 s, 198 frames plus an 80-sample tail), stored as int16 and decoded as `int16 / 32768` into a `Float32Array`.
- `frames[i].mfcc` is `c0..c12` from `VJ.featuresOf` in the spike reference. Parity compares `c1..c12` with max abs error `<= 1e-5`; on failure the test reports frame index, coefficient and both values.
- `reference.sha256` pins the oracle source; a changed reference makes `--check` fail.
