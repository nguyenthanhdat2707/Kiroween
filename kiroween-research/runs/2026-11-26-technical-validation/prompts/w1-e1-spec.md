You are worker W1 of run 2026-11-26-technical-validation. Experiment **E1: K1 inventory + Ruffle residue**, then **E2 packaging** (build the restore bag). Time box: 150 minutes total. Worker name for paths: `w1`.

Read first (binding), and nothing else from the repo unless listed:
1. `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/AGENTS.md`
2. `/home/tdat/Documents/Learn/Infrastructure/Hackathon/Kiroqeen/kiroween-research/runs/2026-11-26-technical-validation/prompts/common-rules.md`
3. `RUN/coordinator/validation-plan.md` §0, §2 (E1 and E2 only), §5, §6
4. Context claims (read only these line ranges): `kiroween-research/runs/2026-11-26-mission-heritage-resurrection/cross-review/b-review.md` lines 48–60 and 210–216; `.../cross-review/c-review.md` lines 30–40 and 123; `.../agent-c/technical-architecture.md` lines 201 and 315–325.

## What the Coordinator already verified (do not repeat)
- Artifact sandbox works: `RUN/scratch/quarantine/gate/` holds `equation-grapher.swf` (Flash 8, AS2, sha256 6898…cc9c), Ruffle `@ruffle-rs/ruffle@0.8.0` (npm pack, sha256 33e3…7363), a harness `index.html`, `gate.sh`, and results. Read them and reuse them (copy into your own work dir).
- PhET legacy files are served at `https://phet.colorado.edu/sims/<name>/<name>.swf` with a wrapper `<name>_en.html`. **The SWF needs the FlashVars from the wrapper** (UI strings, ~10 KB).
- Gate observation (not a conclusion): with `--virtual-time-budget`, Equation Grapher showed only the background and PhET logo, and Ruffle logged repeated `Avm1::pop: Stack underflow`. Determine whether that is real residue or a headless-timing artifact (e.g. real-time wait, Chrome DevTools Protocol screenshot after 10–20 s, input events). Node 26 has a built-in `WebSocket`, so a CDP client needs no npm packages.

## E1 method
**Step 0 — inventory (network, host side).** Enumerate PhET's legacy (non-HTML5) simulations. Classify each as `flash-swf` / `java-jar` / other. For each Flash sim record: SWF URL, HTML5 successor (yes / no / partial, with URL), whether PhET itself serves a working version today (HTML5, or CheerpJ for Java), and PhET's own screenshot URL of the legacy sim if available (your ground truth for appearance). Report `N_flash`. Java JARs: inventory only, no execution (no JVM; CheerpJ self-host not licensed).
**Step 1 — automated triage (all Flash sims, max 30).** Fetch the SWF + wrapper into quarantine. Run each in Ruffle 0.8.0 inside `run-isolated.sh` with `allowNetworking:"none"` and the sim's FlashVars. Record: load ok, swfVersion/AS version, console errors, Ruffle WARN/unimplemented messages (counts and distinct texts), whether the render after ≥ 15 s real time differs from background-only (pixel check against the background colour), attempted network requests, SWF bytes, time to first non-blank frame.
**Step 2 — functional check (≤ 8 sims, stratified by triage result).** Before running, write `RUN/w1/tasks-preregistered.md`: 3 tasks per sim from its PhET description/teacher guide (e.g. "drag slider X → curve changes"), each with an observable pass criterion. Then drive them via CDP input events inside the sandbox, screenshot before/after, record pass/fail per task and curator minutes per sim.
**Metric.** Residue = Flash sims with no HTML5 successor and not owner-served, **plus** sims failing ≥ 1 core task in Ruffle. Report both components separately with counts.
**Falsifier (pre-registered, do not change).** If ≥ 80% of Flash sims are already served by PhET **or** pass all core tasks in Ruffle → `falsifier_triggered: true`. Small-N rule: if `N_flash < 20`, test the full population and report counts, not a percentage claim.

## E2 packaging (after E1)
Choose 3 sims that **pass** in Ruffle (if fewer than 3 pass, use what passes and say so). Build a BagIt-style bag at `RUN/scratch/w1/bag/` (`bagit.txt`, `data/`, `manifest-sha256.txt`, `bag-info.txt`; write it with plain Python, no pip). `data/` holds: original SWFs, FlashVars files, the pinned Ruffle package files, a minimal harness, `oracle-tasks.md` (2–3 tasks per sim with expected observations and your reference screenshots), and `RESTORE.md`: steps a stranger follows with **no network**, using only the bag plus standard tools (python3, chromium) and running everything through `run-isolated.sh` (say the wrapper is provided by the environment). **Do not** put your report, logs, inventory or any reference to this run's other files in the bag. The restore test will be done by a different agent that sees only the bag.

Done means: report.md, summary.json (experiment `E1`), results.csv (one row per Flash sim), tasks-preregistered.md, evidence/, and the bag exist. In `worker_done` give: N_flash, residue counts, falsifier result, bag path, failures.
