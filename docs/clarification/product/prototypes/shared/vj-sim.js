/* Vocal Joystick Web — SIMULATED voice input + shared prototype helpers.
 * No microphone, no network, no dependencies. Exposes window.VJ.
 *
 * Simulation contract (mirrors the spec vocabulary, values are prototype defaults):
 *   keys 1..4 held  -> voicing sound class 0..3 (ee/up, ah/down, oo/left, er/right)
 *   Shift held      -> louder (+7 dB above Release_Level instead of +2.8 dB)
 *   two keys held   -> ambiguous/glide: posteriors split, Confidence drops
 *   key 0 held      -> audio stall (no frames delivered)
 *   no key          -> silence (-4 dB, Voice_Gate closes at <= 0 dB)
 * Energy is expressed in dB relative to Release_Level (0 dB). Entry_Level = Gate_Margin.
 */
(function () {
  "use strict";

  const SOUNDS = [
    { id: 0, label: "ee", dir: "up", arrow: "↑", vx: 0, vy: -1 },
    { id: 1, label: "ah", dir: "down", arrow: "↓", vx: 0, vy: 1 },
    { id: 2, label: "oo", dir: "left", arrow: "←", vx: -1, vy: 0 },
    { id: 3, label: "er", dir: "right", arrow: "→", vx: 1, vy: 0 },
  ];

  const PARAMS = {
    gateMarginDb: 2,        // Entry_Level above Release_Level (initial)
    speedRangeDb: 6,        // Speed_Range (initial)
    confThreshold: 0.6,     // Confidence_Threshold (initial)
    dwellMs: 600,           // Dwell_Time
    stallMs: 500,           // Stall_Timeout
    frameRate: 100,         // frames/s (10 ms hop) used to count voiced frames
    normalDb: 2.8,
    loudDb: 7,
    silenceDb: -4,
  };

  const css = getComputedStyle(document.documentElement);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------------- Input ---------------- */
  const held = new Set();
  let shift = false;
  let stallKey = false;
  const codeToClass = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 };

  function syncKbd() {
    document.querySelectorAll("[data-kbd]").forEach((el) => {
      const k = el.getAttribute("data-kbd");
      const down = k === "shift" ? shift : k === "0" ? stallKey : held.has(Number(k) - 1);
      el.setAttribute("data-down", String(down));
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.key === "Shift") shift = true;
    if (e.code in codeToClass) { held.add(codeToClass[e.code]); e.preventDefault(); }
    if (e.code === "Digit0" || e.code === "Numpad0") { stallKey = true; e.preventDefault(); }
    syncKbd();
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "Shift") shift = false;
    if (e.code in codeToClass) held.delete(codeToClass[e.code]);
    if (e.code === "Digit0" || e.code === "Numpad0") stallKey = false;
    syncKbd();
  });
  window.addEventListener("blur", () => { held.clear(); shift = false; stallKey = false; syncKbd(); });

  /* ---------------- Simulated DSP frame state ---------------- */
  const state = {
    micLive: false,
    energyDb: PARAMS.silenceDb,
    voiceGate: false,
    posteriors: [0.25, 0.25, 0.25, 0.25],
    cls: -1,
    conf: 0.25,
    motionGate: false,
    speedFrac: 0,       // 0..1 of Max_Speed (linear Speed_Range law)
    stalled: false,
    sinceFrameMs: 0,
    heldClasses: [],
    loud: false,
  };

  function jitter(a) { return (Math.random() * 2 - 1) * a; }

  function step(dt) {
    if (!state.micLive) return state;
    if (stallKey) {
      state.sinceFrameMs += dt * 1000;
      if (state.sinceFrameMs > PARAMS.stallMs) {
        state.stalled = true;
        state.speedFrac = 0;
      }
      return state;
    }
    state.sinceFrameMs = 0;
    state.stalled = false;

    const keys = [...held];
    state.heldClasses = keys;
    state.loud = shift && keys.length > 0;
    const target = keys.length ? (shift ? PARAMS.loudDb : PARAMS.normalDb) : PARAMS.silenceDb;
    const k = 1 - Math.exp(-dt / 0.04);
    state.energyDb += (target + jitter(0.3) - state.energyDb) * k;

    // two-level hysteresis Voice_Gate
    if (state.energyDb > PARAMS.gateMarginDb) state.voiceGate = true;
    else if (state.energyDb <= 0) state.voiceGate = false;

    // posteriors drift toward the held classes (smooth so glides look continuous)
    const tgt = [0, 0, 0, 0];
    if (keys.length) {
      const share = 0.9 / keys.length;
      for (let i = 0; i < 4; i++) tgt[i] = keys.includes(i) ? share : 0.1 / (4 - keys.length || 1);
    } else tgt.fill(0.25);
    const kp = 1 - Math.exp(-dt / 0.08);
    let sum = 0;
    for (let i = 0; i < 4; i++) {
      state.posteriors[i] = Math.max(0.001, state.posteriors[i] + (tgt[i] - state.posteriors[i]) * kp + jitter(0.01));
      sum += state.posteriors[i];
    }
    for (let i = 0; i < 4; i++) state.posteriors[i] /= sum;

    let best = 0;
    for (let i = 1; i < 4; i++) if (state.posteriors[i] > state.posteriors[best]) best = i;
    state.conf = state.posteriors[best];
    state.cls = state.voiceGate ? best : -1;
    state.motionGate = state.conf >= PARAMS.confThreshold;
    state.speedFrac = state.voiceGate && state.motionGate
      ? Math.min(1, Math.max(0, state.energyDb / PARAMS.speedRangeDb)) : 0;
    return state;
  }

  /** Cardinal velocity (unit direction x speedFrac), spec R4.2–R4.5 */
  function cardinalVelocity() {
    if (!state.voiceGate || !state.motionGate || state.stalled || state.cls < 0) return { x: 0, y: 0 };
    const s = SOUNDS[state.cls];
    return { x: s.vx * state.speedFrac, y: s.vy * state.speedFrac };
  }

  /** Posterior-blended 360° velocity (Concept 3). Gate uses top-two posterior mass. */
  function blendVelocity(minMass) {
    const p = state.posteriors;
    const sorted = [...p].sort((a, b) => b - a);
    const mass = sorted[0] + sorted[1];
    if (!state.voiceGate || state.stalled || mass < (minMass || 0.75)) return { x: 0, y: 0, mass };
    let x = p[3] - p[2];
    let y = p[1] - p[0];
    const len = Math.hypot(x, y);
    if (len < 0.15) return { x: 0, y: 0, mass }; // opposite sounds cancel: hold still rather than jitter
    const speed = Math.min(1, Math.max(0, state.energyDb / PARAMS.speedRangeDb));
    return { x: (x / len) * speed, y: (y / len) * speed, mass };
  }

  /* ---------------- Loop ---------------- */
  function loop(fn) {
    let last = performance.now();
    function tick(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      step(dt);
      fn(dt, state);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------------- Voice cursor ---------------- */
  function Cursor(el, opts) {
    this.el = el;
    this.x = (opts && opts.x) || window.innerWidth / 2;
    this.y = (opts && opts.y) || window.innerHeight / 2;
    this.maxSpeed = (opts && opts.maxSpeed) || 420; // px/s
    this.tag = el.querySelector(".vj-cursor__tag");
    this.render();
  }
  Cursor.prototype.move = function (v, dt) {
    this.x = Math.min(window.innerWidth - 4, Math.max(4, this.x + v.x * this.maxSpeed * dt));
    this.y = Math.min(window.innerHeight - 4, Math.max(4, this.y + v.y * this.maxSpeed * dt));
    this.el.setAttribute("data-moving", String(Math.abs(v.x) + Math.abs(v.y) > 0));
    this.render();
  };
  Cursor.prototype.render = function () {
    this.el.style.transform = `translate(${this.x}px, ${this.y}px)`;
    if (this.tag) this.tag.textContent = classText(state.cls, true) + "  " + Math.round(state.conf * 100) + "%";
  };
  Cursor.prototype.show = function (on) { this.el.hidden = !on; };

  /* ---------------- Dwell detector (spec R8.1, R8.2, R8.5) ---------------- */
  function Dwell(opts) {
    this.ms = (opts && opts.ms) || PARAMS.dwellMs;
    this.onSelect = (opts && opts.onSelect) || ((el) => el.click());
    this.scope = (opts && opts.scope) || document;
    this.current = null;
    this.progress = 0;
    this.latched = false;
  }
  Dwell.prototype.targetAt = function (x, y) {
    const list = this.scope.querySelectorAll(".vj-dwell:not([disabled])");
    for (const el of list) {
      if (!el.offsetParent && getComputedStyle(el).position !== "fixed") continue;
      const r = el.getBoundingClientRect();
      if (r.width && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return el;
    }
    return null;
  };
  Dwell.prototype.reset = function () {
    if (this.current) { this.current.style.setProperty("--p", 0); this.current.removeAttribute("data-dwell"); }
    this.current = null; this.progress = 0; this.latched = false;
  };
  Dwell.prototype.update = function (x, y, dt, enabled) {
    const t = enabled === false ? null : this.targetAt(x, y);
    if (t !== this.current) { this.reset(); this.current = t; }
    if (!t || this.latched) return;
    this.progress += (dt * 1000) / this.ms;
    t.setAttribute("data-dwell", "hover");
    t.style.setProperty("--p", Math.min(1, this.progress).toFixed(3));
    if (this.progress >= 1) {
      this.latched = true;
      t.setAttribute("data-dwell", "selected");
      t.style.setProperty("--p", 1);
      const el = t;
      setTimeout(() => { if (this.current === el) { el.setAttribute("data-dwell", "latched"); el.style.setProperty("--p", 0); } }, 350);
      this.onSelect(el);
    }
  };

  /* ---------------- HUD ---------------- */
  function classText(cls, short) {
    if (cls < 0) return short ? "— silence" : "— (silence)";
    const s = SOUNDS[cls];
    return short ? `${s.arrow} ${s.label}` : `${s.arrow} "${s.label}" (${s.dir})`;
  }
  function bindHud(root) {
    const q = (k) => root.querySelectorAll(`[data-hud="${k}"]`);
    return function render(extra) {
      q("cls").forEach((el) => { el.textContent = classText(state.cls); el.setAttribute("data-cls", state.cls); });
      q("conf").forEach((el) => { el.textContent = Math.round(state.conf * 100) + "%"; });
      q("confmeter").forEach((el) => {
        el.style.setProperty("--v", state.conf.toFixed(3));
        el.style.setProperty("--t", PARAMS.confThreshold);
        el.setAttribute("data-ok", String(state.motionGate));
      });
      q("vgate").forEach((el) => { el.textContent = state.voiceGate ? "OPEN" : "CLOSED"; el.setAttribute("data-open", String(state.voiceGate)); });
      q("mgate").forEach((el) => { el.textContent = state.motionGate ? "OPEN" : "CLOSED"; el.setAttribute("data-open", String(state.motionGate)); });
      q("level").forEach((el) => { el.textContent = (state.energyDb >= 0 ? "+" : "") + state.energyDb.toFixed(1) + " dB"; });
      q("loud").forEach((el) => { el.textContent = !state.voiceGate ? "silent" : state.loud ? "LOUD" : "normal"; });
      q("compass").forEach((el) => {
        el.querySelectorAll("[data-c]").forEach((s) => s.setAttribute("data-active", String(Number(s.dataset.c) === state.cls && state.motionGate)));
      });
      if (extra) for (const k in extra) q(k).forEach((el) => { el.textContent = extra[k]; });
      root.querySelectorAll("[data-mic]").forEach((el) => {
        el.setAttribute("data-live", String(state.micLive));
        el.textContent = state.micLive ? "MIC LIVE (simulated)" : "MIC OFF";
      });
    };
  }

  /* ---------------- Announcer (discrete events only, never per frame) ---------------- */
  function announce(msg) {
    const el = document.getElementById("vj-status");
    if (!el) return;
    el.textContent = "";
    setTimeout(() => { el.textContent = msg; }, 30);
  }

  /* ---------------- Screen switching ---------------- */
  function showScreen(id) {
    document.querySelectorAll(".vj-screen").forEach((s) => { s.hidden = s.id !== id; });
    const h = document.querySelector(`#${id} h1, #${id} h2`);
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); announce(h.textContent + " screen"); }
  }

  /* ---------------- Calibration (auto-stepping, no Next button) ---------------- */
  function runCalibration(listEl, opts) {
    const rows = [...listEl.querySelectorAll("li")];
    const setRow = (i, st, txt) => {
      rows[i].setAttribute("data-state", st);
      rows[i].querySelector(".vj-steps__status").textContent = txt;
    };
    const result = { dominant: [], frames: [], ok: true, reason: "" };
    let phase = "silence", idx = 0, t = 0, frames = 0, retried = false;
    const counts = [0, 0, 0, 0];
    rows.forEach((r, i) => setRow(i, "pending", "waiting"));
    setRow(0, "active", "recording");
    opts.onPrompt("Stay silent for 2 s (noise floor).");

    return function tick(dt) {
      if (phase === "done") return true;
      t += dt;
      if (phase === "silence") {
        setRow(0, "active", `${Math.max(0, 2 - t).toFixed(1)} s`);
        if (t >= 2) { setRow(0, "done", "OK"); phase = "rest"; t = 0; idx = 0; }
        return false;
      }
      const s = SOUNDS[idx];
      const row = idx + 1;
      if (phase === "rest") {
        setRow(row, "active", `ready ${Math.max(0, 2 - t).toFixed(1)}`);
        opts.onPrompt(`Next: hold key ${idx + 1} and voice a steady "${s.label}" (moves ${s.dir}).`);
        if (t >= 2) { phase = "rec"; t = 0; frames = 0; counts.fill(0); }
        return false;
      }
      if (phase === "rec") {
        if (state.voiceGate && !state.stalled) {
          frames += dt * PARAMS.frameRate;
          state.heldClasses.forEach((c) => counts[c] += dt);
        }
        const f = Math.min(20, Math.floor(frames));
        setRow(row, "active", `${f}/20`);
        if (frames >= 20 || t >= 2.5) {
          if (frames < 20) {
            if (!retried) { retried = true; setRow(row, "retry", "retry"); opts.onPrompt(`Too few voiced frames for "${s.label}" — retrying once.`); phase = "rest"; t = 0; return false; }
            setRow(row, "failed", "FAILED");
            result.ok = false;
            result.reason = `Calibration stopped: fewer than 20 voiced frames for "${s.label}" after one retry. Nothing was saved.`;
            phase = "done"; opts.onDone(result); return true;
          }
          result.dominant[idx] = counts.indexOf(Math.max(...counts));
          setRow(row, "done", "OK");
          retried = false; idx++; t = 0;
          if (idx >= 4) { phase = "done"; opts.onDone(result); return true; }
          phase = "rest";
        }
      }
      return false;
    };
  }

  /** Fake separability: identical key used for two sounds => low separability. */
  function separability(result) {
    let worst = { a: 0, b: 1, d: Infinity };
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const d = result.dominant[i] === result.dominant[j] ? 0.31 : 1.4 + ((i * 7 + j * 3) % 9) / 10;
      if (d < worst.d) worst = { a: i, b: j, d };
    }
    worst.low = worst.d < 1.0;
    return worst;
  }

  window.VJ = {
    SOUNDS, PARAMS, state, step, loop, Cursor, Dwell, bindHud, announce, showScreen,
    runCalibration, separability, cardinalVelocity, blendVelocity, classText,
    reducedMotion: () => reducedMotion.matches, css,
  };
})();
