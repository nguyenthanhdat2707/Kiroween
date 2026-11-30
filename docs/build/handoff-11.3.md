# Hand-off notes for sub-task 11.3 (pipeline wiring)
- From 10.2 (Codex, 30/11): `@vj/fusion` exports `RESUME_CLUTCH_TARGET` (`control:ResumeClutch`). While Held, tag face snapshots with this target, use the Held anchor as `pointer.position`, keep live face/work-zone eligibility, and do not hit-test.
- From 3.x: framer takes `yinThresholds: () => gateParams(tuning)`; stepVoiceGate gets `wasOpen ? raw.voicingHold ?? voicing : voicing`.
- Fusion config requires the Profile's `mouthBaseline` and `comfortableAmplitude`.
- From 11.2 (Codex): wire `createJawGestureDetector` with the Profile's jaw baseline and pass `JawGateObservation.vetoActive` from the audio gate.
- From 10.4/13.1 (Claude): app.ts must pass heard/hud/redoCount/chainRemainingMs/headDirection/neckWarn/reanchorProgress/jawProgress and an onAction(UiAction) handler; layout/index.ts must add control:lock/menu/redo/history as head-pointer targets.
