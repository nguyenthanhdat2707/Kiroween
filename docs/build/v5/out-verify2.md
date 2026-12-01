**N1–N4 are fixed in `0c31c08`, but the hands-free flows still have unresolved defects.**

Reviewed against the previous verification and updated `DECISION.md`, using source tracing and in-memory Node probes. Implementation files matched HEAD. No files were edited; no installs, builds, browser checks, test-suite runs or gates were performed.

**Previous verification’s new findings:**

| Finding | Status | Evidence |
|---|---|---|
| N1 — Pause/Resume cycles automatically | **fixed** | Stationary dwell paused once and remained paused through face flicker. Leaving and returning allowed Resume without another automatic Pause. [app.ts:473](apps/web/src/app.ts:473) |
| N2 — Wink activates a different button from hover | **fixed** | Wink routing uses hover history and hysteresis. The adjacent-button probe activated the highlighted Line target. [app.ts:412](apps/web/src/app.ts:412) |
| N3 — Glare disables wink and dwell together | **fixed** | A stuck-high right channel now produced both wink flags false, enabling dwell fallback. [eyeCheck.ts:75](apps/web/src/calibration/eyeCheck.ts:75) |
| N4 — Sounds mode starts an invisible eye-check | **fixed** | Automatic checks now require the guide’s `wordsHints()` condition. [app.ts:874](apps/web/src/app.ts:874) |

**Original Codex findings:**

| # | Status | Current evidence |
|---|---|---|
| 1 — Held rejects Unlock | **fixed / won’t fix** | Wink Unlock works; dwell Lock and all Held dwell are now explicitly excluded by the decision. [session.ts:373](apps/web/src/core/session.ts:373), [app.ts:468](apps/web/src/app.ts:468) |
| 2 — Stale Hủy deletes earlier ink | **fixed** | `draftEndedMs` protects completed operations. [session.ts:236](apps/web/src/core/session.ts:236) |
| 3 — Face flicker re-arms dwell | **fixed** | Fired latch survives temporary unavailability; reproduced. [app.ts:461](apps/web/src/app.ts:461) |
| 4 — Dock wink bypasses ASR ordering | **fixed** | Dock actions retain onset ordering. [session.ts:368](apps/web/src/core/session.ts:368) |
| 5 — Lock freezes the wrong position | **partly** | Reducer uses the supplied point, but the new shell routing substitutes the button centre. See regression below. [app.ts:421](apps/web/src/app.ts:421) |
| 6 — Manual Pause resumes on face events | **fixed** | Manual Rest ignores availability events. [session.ts:631](apps/web/src/core/session.ts:631) |
| 7 — Returning inside erases overdue lift | **fixed** | Elapsed time is checked before clearing the timer. [app.ts:223](apps/web/src/app.ts:223) |
| 8 — Mouse controls bypass pen lift | **fixed** | Native controls lift Freehand first. [app.ts:759](apps/web/src/app.ts:759) |
| 9 — Long-close includes one-eye time | **partly** | The 100 ms stagger exception remains; reproduced below. [eyes.ts:176](packages/vj-vision/src/eyes.ts:176) |
| 10 — Interrupted rest becomes Lock | **fixed** | `needOpen` prevents restarting mid-closure. [eyes.ts:135](packages/vj-vision/src/eyes.ts:135) |
| 11 — Narrow-stage Stop guard | **won’t fix** | Below-1366 px stages remain explicitly accepted limitations. [layout/index.ts:91](apps/web/src/layout/index.ts:91) |
| 12 — Bottom overshoot misses dock | **fixed** | Hit areas include the clamped stage edges. [layout/index.ts:72](apps/web/src/layout/index.ts:72) |
| 13 — ASR starts eye-check during Rest | **fixed** | Shell interception excludes Rest. [app.ts:540](apps/web/src/app.ts:540) |

**Original Agy findings:**

| # | Status | Current evidence |
|---|---|---|
| 1 — Held Unlock / canvas wink | **partly** | Unlock works; Held canvas clicks are now explicitly intended. Success notes still precede execution. [app.ts:418](apps/web/src/app.ts:418) |
| 2 — Held dwell places points | **fixed** | All Held dwell is disabled. [app.ts:468](apps/web/src/app.ts:468) |
| 3 — Eye-check/runtime mismatch | **partly** | Minimum timings and glare fallback are repaired. Upper wink duration remains unchecked; see below. [eyeCheck.ts:90](apps/web/src/calibration/eyeCheck.ts:90) |
| 4 — Pause hides cursor after Held | **fixed** | Pause changes Held/Reanchor to Tracking. [session.ts:151](apps/web/src/core/session.ts:151) |
| 5 — Failed ASR removes eye guide | **fixed** | Guide includes the selected Words mode. [app.ts:510](apps/web/src/app.ts:510) |
| 6 — Hover/dwell disagree | **partly** | Separate histories still diverge in Rest. At `(1046,45)`, the probe highlighted Export while dwell selected Resume. [app.ts:462](apps/web/src/app.ts:462) |
| 7 — Disruptive v4 re-check | **partly** | Valid prior winks survive failed checks, but migration still runs the blocking full check; stored-profile validation remains incomplete. [app.ts:337](apps/web/src/app.ts:337), [app.ts:874](apps/web/src/app.ts:874) |
| 8 — Face flicker cuts spoken Resume | **fixed** | Rest permits ASR during `ok` and `locked`. [app.ts:589](apps/web/src/app.ts:589) |
| 9 — Freehand recovery artifacts | **partly** | Preview clipping is fixed; off-canvas timing and recovery-path drawing remain. [app.ts:223](apps/web/src/app.ts:223), [session.ts:596](apps/web/src/core/session.ts:596) |
| 10 — Voice_Rest canvas input | **won’t fix** | Explicitly accepted limitation. [session.ts:462](apps/web/src/core/session.ts:462) |

Three findings matter for the next verification:

- **block — Calibration still accepts winks that runtime rejects.**  
  **Evidence:** Calibration returns true once minimum hold time is reached, without checking reopening or maximum duration: `if (held) return true`. Runtime limits winks to 800 ms. [eyeCheck.ts:90](apps/web/src/calibration/eyeCheck.ts:90), [eyes.ts:64](packages/vj-vision/src/eyes.ts:64)  
  **Trigger:** Calibrate using 1000 ms one-eye closures.  
  **Consequence:** The probe produced both wink flags true, no runtime gesture, and dwell fallback false. This is a remaining calibration defect, not newly introduced by this commit.

- **concern — Long-close still fires below the both-eye minimum.**  
  **Evidence:** The stagger allowance counts from the first closing eye. [eyes.ts:176](packages/vj-vision/src/eyes.ts:176)  
  **Trigger:** One eye closes for 100 ms, then both remain closed for 500 ms.  
  **Consequence:** The probe emitted `long-close`, contrary to the decision’s 600 ms both-eye minimum.

- **concern — The hover fix changes dock Lock’s frozen position.**  
  **Evidence:** Every control activation replaces the latched point with `centreOf(r.rect)`. [app.ts:421](apps/web/src/app.ts:421)  
  **Trigger:** Wink off-centre on Lock.  
  **Consequence:** A latched `(847,15)` becomes Held at `(889,45)`. This regression is introduced by the latest routing change.

HEAD also retains calibration tests asserting the old `100 / 500 / 1700` thresholds and one-eye glare behavior. Those contradict the implementation. An uncommitted test correction appeared during review; it is separate from HEAD and was not validated here.

**Owner-demo verdict:** The previous Pause-cycle and glare blockers are resolved, and a controlled demonstration with verified short winks is plausible. I would still withhold clearance for the general hands-free flow because calibration can disable dwell while accepting unusable winks, with remaining hover/dwell and Freehand recovery issues. This review supplies no browser validation or READY gate verdict.