# R2 — common (binding, adds to common-rules.md)

R1 is done. All R1 files are now readable by everyone: `RUN/w*/findings.md`, `RUN/k1/findings.md`, `RUN/k0/kiro-strategy.md`, plus signals/challenges. Read the room summary first: `RUN/kindle-room.md`.

R1 converged on: Kindle ≤2012 itself is **not** an opportunity (tools exist, scale unknown, DRM/legal wall). R2 tests five narrower problem spaces that survived R1. Your job is to **try to kill them** with evidence, or find the evidence that keeps one alive. Do not add features to rescue a space.

| ID | Problem space | Origin |
|---|---|---|
| S1 | EPUBs in languages outside Amazon's supported list (and other standards-valid EPUBs) break via Send to Kindle (E016 → fixed layout, no font resize) or need technical fixes; non-English readers and small publishers | W2-C11, W3-C6 |
| S2 | Blind / screen-reader users lost a working Kindle reading path on Windows when legacy Kindle for PC ended (30/06/2026); new app has no Assistive Reader; JAWS/NVDA reports | W2-C14, W4 P5 |
| S3 | The next cutoff: Kindle 10th gen / Paperwhite 10th gen support ends 31/12/2026; 2013–2019 "zombie" devices past security dates; owners cannot plan | W4 P2 |
| S4 | Language learners: Kindle Vocabulary Builder / lookups / highlights → spaced repetition (Anki), blocked on 2024–2026 devices by MTP; old scripts abandoned | W3-C13, W3-C9 |
| S5 | Reading data (highlights, notes, collections) lost or trapped across devices/ecosystems | W4 P4, W1 C11, W3-C12 — weakened by Readwise, BookFusion, KMate, KOReader |

Output: `RUN/<you>/r2.md` with, per space you cover: verdict ALIVE / WEAK / DEAD, the decisive evidence (labels as before), the strongest existing solution and exactly where it stops, who is affected and how many (traceable or CHƯA RÕ), and what single cheapest test would change your verdict. Then: which space (if any) you would pursue, the strongest rival, and **whether any is good enough at all**. Update `signals.md`/`challenges.md` as before; challenge others' R2 claims at least once. Time box 40 minutes. Do not stop early just because you have an answer: use the time to try to refute your own top pick.
