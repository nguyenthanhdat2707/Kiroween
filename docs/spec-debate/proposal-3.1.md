# Align the YIN scoring rule with the proxy fixture

The requirements glossary defines voicing as the score at the first local CMND minimum. H4 instead searches for the first dip below the applicable voicing threshold. The Day 1 implementation follows the requirements.

In a local replay of the calibration take from `tools/harness/make-proxy.mjs`, the DSP accepted zero PLACE bursts with either label vocabulary. In one PLACE frame, the first local minimum scored 0.452 at lag 45 samples, and a later minimum scored 0.993 at lag 133. The entry gate requires 0.82. Sampled frames in the other two classes also had low first-minimum scores and later minima above the entry threshold.

Align the requirements and voiced-frame contract with the threshold-qualified H4 rule, or change the proxy generator so the first local minimum represents the intended period. A proxy that exercises only pure tones validates the Day 1 contract but does not resolve the behavior for harmonic sounds.

The same generator still labels the second class `MENU`. Regenerate its command labels as `CLUTCH` to match the revision 3 contracts.
