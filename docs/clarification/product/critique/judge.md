# Kiroween judge critique: concepts C1–C3 and prototypes

Lens: Kiroween judge (round 1 pass/fail on theme and built-with-Kiro; round 2 five equal criteria). Sources: `concepts.md`, `design-system/*`, `prototypes/NOTES.md`, and the prototype `index.html`/`app.js`/`shared/vj-sim.js` sources. No browser was run. Findings come from reading the code.

Evidence labels: **MEASURED** (repo file), **DOC**, **HYPOTHESIS**, **UNKNOWN**.

## 1. Per concept

### C1 · VoiceDraw & Fitts Lab: **build with changes**

| Sev | Location | Evidence | Trigger / consequence | Proposed change |
|---|---|---|---|---|
| block | `concepts.md` §5 C1 wireframe, Fitts screen | "0.94 bits/s … Err:8%" | The prototype has no error trials (`NOTES.md` Fitts row says so). The 8% figure is invented. A judge who asks for the source gets none. Breaks the evidence rule. | Delete the Err field and any number not measured. Show only bits/s from a real run, labelled measured or proxy. |
| concern | `prototypes/voicedraw-fitts/app.js` Fitts click handler | `mt = (performance.now() - trialStart)`; `tp = id / mt` | Movement time includes the 600 ms dwell, so bits/s is depressed. The 0.66 bits/s run in `NOTES.md` is not comparable to CHI 2009 selection. The disclaimer appears on screen but the headline number still sits next to the paper numbers. | Report two numbers: throughput with dwell, and throughput with dwell subtracted. Label which one is compared to Harada et al. |
| concern | `voicedraw-fitts/app.js` `studioTick`: `penDown = drawMode && state.voiceGate && …` | Pen draws whenever the voice gate is open in Draw mode | Steering to the dock draws a line across the canvas (`NOTES.md` finding 3). Users must toggle to Move before every trip. Hurts the "clean pumpkin" hook. | Add a travel rule: pen lifts when the cursor enters a 72 px margin around the dock, or add Move-on-dwell auto-toggle. |

Strongest asset for judges: Fitts with a visible CHI 2009 reference and PNG export. Keep the dwell-only interaction, but treat the Midas-touch problem (`NOTES.md` finding 1) as part of P0, not P1.

### C2 · VocalDeck: **drop** (keep the two-gear speed law only)

| Sev | Location | Evidence | Trigger / consequence | Proposed change |
|---|---|---|---|---|
| block | `prototypes/vocaldeck/app.js` `btn-pin` handler and loop `dwell.update(-1, -1, dt, false)` in pan mode | Drop Pin needs `cursor.show(m === "cursor")` state | In Pan mode no dwell fires, so "Drop Pin at the reticle" (`concepts.md` §3 step 4) is unreachable without a 2 s silence exit each time. Every pin costs an exit and a re-entry to Pan. | If C2 is kept, let Drop Pin fire from Pan mode on silence dwell. Otherwise drop C2. |
| concern | `concepts.md` §2 and §7 | "no first-person accounts found"; PDF needs `pdfjs-dist` (~500 KB) | The user problem is weaker than C1 and the dependency conflicts with the zero-dependency rule (`tech.md`). | Drop PDF from every claim. |
| concern | `vocaldeck/app.js` `buildSvg` | The "schematic" is generated in the page, not a user file | Judges see a generated demo doc, so "local document workbench" overstates the feature. | Do not market it as document reading. |

### C3 · VocalHaunt: **build with changes** (glide toggle, not the game)

| Sev | Location | Evidence | Trigger / consequence | Proposed change |
|---|---|---|---|---|
| block | `prototypes/vocalhaunt/app.js` `gameTick` loop: `dwell.update(-1, -1, dt, false)` when `screen === "s-game"` and not paused | Only the alcove silence pause (0.6 s) opens dwell controls | With the mic live and the lantern in a corridor, no Stop Mic is reachable. The user must steer to an alcove and go silent. This breaks DESIGN-SYSTEM §3 principle 3 (every action reversible) and §8 for a live session. | Make Stop Mic reachable from gameplay. A voice-only option: 3 s silence in any place opens a pause dock. Check this on the 1366×768 layout. |
| concern | `vocalhaunt/app.js` `blend` gate in `shared/vj-sim.js` `blendVelocity` | Gate is top-two posterior mass ≥ 0.75; direction is `(p_er − p_oo, p_ah − p_ee)` normalised, with `len < 0.15` as the only floor | The spec's motion gate is top-1 confidence ≥ 0.6 (`NOTES.md` Parameters). Normalising makes small posterior differences full-speed. Noise can steer the lantern. | Keep the spec gate. Use a dead-zone on the vector length, and cap speed by mass. Mark the glide as untested on humans (`concepts.md` §7 already says so). |
| concern | `vocalhaunt/app.js` pause loop: `cursor.move(cardinalVelocity(), dt)` | Cursor always uses cardinal velocity, even when Steering is BLEND | In BLEND mode a glide between two sounds gives top-1 < 0.6, so the cursor cannot reach Resume by gliding. The pause menu works only in CARDINAL mode. | Use `velocity()` (the mode-aware function) in the pause loop. |

Keep: the Glide Compass (`index.html` `#compass`, a shape-coded SVG) and the ghosts drawn as shapes. These are the best design work in the set.

## 2. Design system (judge lens)

| Gap | Evidence | Why it matters to a judge |
|---|---|---|
| No rule that Stop Mic and Undo are always reachable | `DESIGN-SYSTEM.md` §3 states it as a principle but §5 and §8 do not enforce it. C3 breaks it (block above). | Principle 3 is the design claim judges will test. |
| No Midas-touch state | §9 Q1 lists it as open. The prototype dwell in `vj-sim.js` `Dwell.update` counts time inside a target while the cursor passes. | Accidental activation is the main usability risk in the video. A visible "passing" state or silence-dwell would show design depth. |
| Halloween theme has no decorative layer in use | `components.css` defines `.vj-decor`, but the three `index.html` files I read contain no `vj-decor` element. | The Design criterion will read as a generic dark dashboard. The theme exists only as hue choices. |
| Layout not checked at the demo resolution | `NOTES.md` "Known gaps": only 1440×1000 checked; 1366×768 is the planned demo screen (`DESIGN-SYSTEM.md` §9 Q3). | The video is recorded on the demo screen. Overflow there would show on camera. |
| No success state for Export PNG and Fitts completion beyond a live-region message | `voicedraw-fitts/app.js` `btn-export` only calls `announce` | Judges watch a screen, not a screen reader. A visible "saved" or "block complete" confirmation helps the video. |

## 3. Kiro-use gate (round 1)

- The prototypes are hand-written static files. Nothing in them shows Kiro produced them.
- `docs/evidence/kiro-sessions.md` lists three spike rows (spec mode, task execution, reviewer). No product-task session is listed.
- `concepts.md` §8 and §9 claim an "auditable Kiro chain". I did not open `docs/evidence/kiro-ledger.jsonl` or `.kiro/specs/vocal-joystick/tasks.meta.json`, so whether that chain covers the chosen concept is **UNKNOWN**.
- The Tech Implementation score of 8/10 for C1 (`concepts.md` §9) assumes the gates exist. Until a verdict in `docs/evidence/gates/` covers the chosen task, it is a **HYPOTHESIS**.

## 4. Checks on the concept estimates

- C3 Presentation 9/10 rests on a keyboard-simulated game with an untested glide. Judges will see two keys held together, not a voice. Score this 6/10 until a real-mic glide run exists.
- C1 Design 7/10 is fair. The travel-stroke issue (C1 concern above) lowers it.
- The 35/36/38 totals are predictions. Use them to rank options, not as evidence.

## 5. Recommendation

Build **C1** as the backbone (3 screens, Fitts, PNG export). Add C3's **Cardinal/Glide toggle** in Voice Studio, using the spec's top-1 gate, and take C2's two-gear speed law as the Draw speed curve. Drop C2's pin workflow, PDF, and the C3 game for this deadline.

**The one change that matters most:** record the demo on the owner's real laptop microphone, not on the keyboard simulator. Show the pumpkin trace and the 12-trial Fitts block from that run, with measured bits/s and the run file cited. Judges score Technological Implementation and Presentation on whether the voice path works, and no prototype here shows it. Until that run exists, the bits/s figure is UNKNOWN.
