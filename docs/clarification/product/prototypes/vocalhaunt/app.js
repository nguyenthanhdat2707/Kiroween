/* C3 VocalHaunt — prototype logic (SIMULATED INPUT). */
(function () {
  "use strict";
  const { state, Cursor, Dwell, bindHud, announce, showScreen, runCalibration, separability, cardinalVelocity, blendVelocity, SOUNDS, reducedMotion } = window.VJ;
  const $ = (s) => document.querySelector(s);
  const cs = getComputedStyle(document.documentElement);
  const tok = (n) => cs.getPropertyValue(n).trim();

  const cursor = new Cursor($("#cursor"));
  const dwell = new Dwell();
  const hud = bindHud(document);
  let screen = "s-cal", calTick = null, blend = true;

  /* ---------- steering ---------- */
  function velocity() {
    if (blend) { const v = blendVelocity(0.75); return { x: v.x, y: v.y, open: v.mass >= 0.75 && state.voiceGate }; }
    const v = cardinalVelocity();
    return { x: v.x, y: v.y, open: state.motionGate && state.voiceGate };
  }
  function mixText() {
    if (!state.voiceGate) return "— silence";
    const idx = [0, 1, 2, 3].sort((a, b) => state.posteriors[b] - state.posteriors[a]);
    const [a, b] = idx;
    return `${Math.round(state.posteriors[a] * 100)}% ${SOUNDS[a].label} / ${Math.round(state.posteriors[b] * 100)}% ${SOUNDS[b].label}`;
  }
  document.querySelectorAll("[data-blend]").forEach((b) => b.addEventListener("click", () => {
    blend = !blend;
    document.querySelectorAll("[data-blend]").forEach((x) => x.setAttribute("aria-pressed", String(blend)));
    announce(blend ? "Blend 360 steering." : "Cardinal snap steering.");
  }));

  /* ---------- mic / calibration ---------- */
  function startMic() { state.micLive = true; cursor.show(true); $("#start-mic").disabled = true; announce("Microphone live (simulated)."); startCal(); }
  function stopMic() {
    state.micLive = false; cursor.show(false); calTick = null; game.running = false; $("#pause").hidden = true;
    $("#start-mic").disabled = false; $("#go-panel").hidden = true;
    $("#cal-prompt").textContent = "Microphone stopped. Press Start Mic to begin again.";
    go("s-cal"); announce("Microphone stopped.");
  }
  function startCal() {
    $("#go-panel").hidden = true; $("#cal-fail").hidden = true;
    calTick = runCalibration($("#cal-steps"), {
      onPrompt: (t) => { $("#cal-prompt").textContent = t; },
      onDone: (res) => {
        calTick = null; $("#go-panel").hidden = false;
        if (!res.ok) { $("#cal-fail").hidden = false; $("#cal-fail").textContent = res.reason; $("#btn-play").disabled = true; $("#sep-text").textContent = ""; announce(res.reason); return; }
        $("#btn-play").disabled = false;
        const w = separability(res);
        $("#sep-text").textContent = `Closest pair: "${SOUNDS[w.a].label}" ↔ "${SOUNDS[w.b].label}" = ${w.d.toFixed(2)} (${w.low ? "LOW — glides may drift" : "OK"})`;
        $("#cal-prompt").textContent = "Calibration done. Try glides on the compass, then dwell Start.";
        announce("Calibration complete.");
      },
    });
  }
  function go(id) {
    screen = id; dwell.reset(); showScreen(id);
    cursor.show(state.micLive && id !== "s-game");
    if (id === "s-game") newRun();
  }
  $("#start-mic").addEventListener("click", startMic);
  document.querySelectorAll("[data-stop]").forEach((b) => b.addEventListener("click", stopMic));
  document.querySelectorAll("[data-recal]").forEach((b) => b.addEventListener("click", () => { game.running = false; $("#pause").hidden = true; go("s-cal"); startCal(); }));
  $("#btn-rerecord").addEventListener("click", startCal);
  $("#btn-play").addEventListener("click", () => go("s-game"));
  $("#btn-again").addEventListener("click", () => go("s-game"));

  /* ---------- game ---------- */
  const cv = $("#game"), g = cv.getContext("2d");
  const W = 960, H = 540, R = 11;
  const walls = [[0, 0, W, 12], [0, H - 12, W, 12], [0, 0, 12, H], [W - 12, 0, 12, H], [300, 0, 24, 360], [620, 180, 24, 360]];
  const alcoves = [{ x: 30, y: 420, w: 110, h: 100, name: "start" }, { x: 430, y: 24, w: 120, h: 96, name: "mid" }];
  const exit = { x: 852, y: 420, w: 90, h: 100 };
  const ghosts = [
    { ax: 470, ay: 220, bx: 470, by: 500, t: 0, sp: 0.18 },
    { ax: 690, ay: 320, bx: 900, by: 320, t: 0.5, sp: 0.22 },
  ];
  const game = { running: false };

  function newRun() {
    Object.assign(game, { running: true, paused: false, x: 85, y: 470, checkpoint: { x: 85, y: 470 }, t: 0, bumps: 0, caught: 0,
      inWall: false, silentInAlcove: 0, armed: false, moving: 0, diag: 0, confSum: 0, trail: [] });
    $("#pause").hidden = true; cursor.show(false);
    announce("Haunted Escape started.");
  }
  function hitWall(x, y) {
    return walls.some(([wx, wy, ww, wh]) => x + R > wx && x - R < wx + ww && y + R > wy && y - R < wy + wh);
  }
  const inside = (r, x, y) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;

  function pause(on) {
    game.paused = on; $("#pause").hidden = !on; cursor.show(on);
    if (on) { const r = $("#btn-resume").getBoundingClientRect(); cursor.x = r.left - 60; cursor.y = r.top + r.height / 2; cursor.render(); announce("Paused. Dwell on Resume to continue."); }
    else { game.armed = false; announce("Resumed."); }
  }
  $("#btn-resume").addEventListener("click", () => pause(false));
  $("#btn-restart").addEventListener("click", () => { newRun(); announce("Level restarted."); });

  function gameTick(dt) {
    if (!game.running || game.paused) return;
    game.t += dt;
    const v = velocity();
    const sp = 170;
    if (!state.stalled) {
      const nx = game.x + v.x * sp * dt, ny = game.y + v.y * sp * dt;
      let bumped = false;
      if (!hitWall(nx, game.y)) game.x = nx; else bumped = true;
      if (!hitWall(game.x, ny)) game.y = ny; else bumped = true;
      if (bumped && !game.inWall) game.bumps++;
      game.inWall = bumped;
    }
    const mag = Math.hypot(v.x, v.y);
    if (mag > 0.05) {
      game.moving++; game.confSum += state.conf;
      if (Math.abs(v.x) > 0.25 * mag && Math.abs(v.y) > 0.25 * mag) game.diag++;
      game.armed = true;
      if (!reducedMotion()) { game.trail.push({ x: game.x, y: game.y, a: 1 }); if (game.trail.length > 40) game.trail.shift(); }
    }
    game.trail.forEach((p) => (p.a -= dt * 1.5));

    // ghosts
    ghosts.forEach((gh) => {
      gh.t += gh.sp * dt;
      const f = (Math.sin(gh.t * Math.PI * 2) + 1) / 2;
      gh.x = gh.ax + (gh.bx - gh.ax) * f; gh.y = gh.ay + (gh.by - gh.ay) * f;
      if (Math.hypot(gh.x - game.x, gh.y - game.y) < R + 16) {
        game.caught++; game.x = game.checkpoint.x; game.y = game.checkpoint.y; game.trail = [];
        announce("Caught by a ghost. Back to the last safe alcove.");
      }
    });

    // alcoves: checkpoint + silent pause
    const al = alcoves.find((a) => inside(a, game.x, game.y));
    if (al) {
      game.checkpoint = { x: al.x + al.w / 2, y: al.y + al.h / 2 };
      game.silentInAlcove = state.voiceGate ? 0 : game.silentInAlcove + dt;
      if (game.armed && game.silentInAlcove >= 0.6) pause(true);
    } else game.silentInAlcove = 0;

    if (inside(exit, game.x, game.y)) {
      game.running = false;
      $("#r-time").textContent = game.t.toFixed(1) + " s";
      $("#r-bumps").textContent = game.bumps;
      $("#r-caught").textContent = game.caught;
      $("#r-diag").textContent = game.moving ? Math.round((game.diag / game.moving) * 100) + "%" : "—";
      $("#r-conf").textContent = game.moving ? Math.round((game.confSum / game.moving) * 100) + "%" : "—";
      go("s-sum");
      announce(`Escaped in ${game.t.toFixed(1)} seconds.`);
    }
    return v;
  }

  function drawGame(v) {
    g.fillStyle = tok("--vj-bg"); g.fillRect(0, 0, W, H);
    g.fillStyle = tok("--vj-surface-raised"); g.strokeStyle = tok("--vj-border"); g.lineWidth = 2;
    walls.forEach(([x, y, w, h]) => { g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h); });
    g.setLineDash([8, 6]); g.strokeStyle = tok("--vj-state-open"); g.font = "bold 16px sans-serif";
    alcoves.forEach((a) => { g.strokeRect(a.x, a.y, a.w, a.h); g.fillStyle = tok("--vj-state-open"); g.fillText("SAFE", a.x + 10, a.y + 24); });
    g.setLineDash([]); g.strokeStyle = tok("--vj-accent"); g.lineWidth = 3; g.strokeRect(exit.x, exit.y, exit.w, exit.h);
    g.fillStyle = tok("--vj-accent"); g.fillText("EXIT", exit.x + 24, exit.y + 56);
    // ghosts: shape-coded (dome + wavy hem), not colour-coded
    ghosts.forEach((gh) => {
      if (gh.x == null) return;
      g.fillStyle = tok("--vj-text");
      g.beginPath(); g.arc(gh.x, gh.y - 4, 16, Math.PI, 0); g.lineTo(gh.x + 16, gh.y + 14);
      for (let i = 0; i < 4; i++) g.lineTo(gh.x + 16 - (i + 0.5) * 8, gh.y + (i % 2 ? 14 : 8));
      g.lineTo(gh.x - 16, gh.y + 14); g.closePath(); g.fill();
      g.fillStyle = tok("--vj-bg"); g.fillRect(gh.x - 7, gh.y - 8, 4, 6); g.fillRect(gh.x + 3, gh.y - 8, 4, 6);
    });
    // trail (decorative, off under reduced motion)
    (game.trail || []).forEach((p) => { if (p.a > 0) { g.globalAlpha = p.a * 0.5; g.fillStyle = tok("--vj-accent"); g.beginPath(); g.arc(p.x, p.y, 4, 0, 7); g.fill(); } });
    g.globalAlpha = 1;
    if (game.x == null) return;
    // lantern
    g.fillStyle = tok("--vj-accent"); g.beginPath(); g.arc(game.x, game.y, R, 0, 7); g.fill();
    g.strokeStyle = tok("--vj-text"); g.lineWidth = 2; g.stroke();
    // vector arrow
    if (v && Math.hypot(v.x, v.y) > 0.05) {
      const ex = game.x + v.x * 60, ey = game.y + v.y * 60;
      g.strokeStyle = tok("--vj-focus"); g.lineWidth = 4; g.beginPath(); g.moveTo(game.x, game.y); g.lineTo(ex, ey); g.stroke();
      const ang = Math.atan2(ey - game.y, ex - game.x);
      g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - 12 * Math.cos(ang - 0.5), ey - 12 * Math.sin(ang - 0.5)); g.lineTo(ex - 12 * Math.cos(ang + 0.5), ey - 12 * Math.sin(ang + 0.5)); g.closePath(); g.fillStyle = tok("--vj-focus"); g.fill();
    }
    // alcove pause ring
    if (game.silentInAlcove > 0 && game.armed && !game.paused) {
      g.strokeStyle = tok("--vj-state-open"); g.lineWidth = 5; g.beginPath();
      g.arc(game.x, game.y, R + 10, -Math.PI / 2, -Math.PI / 2 + Math.min(1, game.silentInAlcove / 0.6) * Math.PI * 2); g.stroke();
    }
  }

  /* ---------- loop ---------- */
  VJ.loop((dt) => {
    $("#stall-alert").hidden = !state.stalled;
    if (calTick && state.micLive) calTick(dt);
    if (!state.micLive) { hud(); return; }
    const v = velocity();
    const needle = $("#needle");
    needle.setAttribute("x2", (v.x * 90).toFixed(1)); needle.setAttribute("y2", (v.y * 90).toFixed(1));
    let gv = null;
    if (screen === "s-game") {
      gv = gameTick(dt) || v; drawGame(gv);
      if (game.paused) { cursor.move(cardinalVelocity(), dt); dwell.update(cursor.x, cursor.y, dt, !state.stalled); }
      else dwell.update(-1, -1, dt, false);
    } else {
      cursor.move(cardinalVelocity(), dt);
      dwell.update(cursor.x, cursor.y, dt, !state.stalled && !calTick);
    }
    document.querySelectorAll('[data-hud="motion"]').forEach((el) => { el.textContent = v.open ? "OPEN" : "CLOSED"; el.dataset.open = String(v.open); el.classList.add("vj-gate"); });
    hud({ steer: blend ? "BLEND 360°" : "CARDINAL", mix: mixText(), vec: `(${v.x >= 0 ? "+" : ""}${v.x.toFixed(2)}, ${v.y >= 0 ? "+" : ""}${v.y.toFixed(2)})`,
      time: (game.t || 0).toFixed(1) + " s", bumps: String(game.bumps || 0) });
  });
  drawGame(null);
})();
