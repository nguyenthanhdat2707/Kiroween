/* C1 VoiceDraw & Fitts Lab — prototype logic (SIMULATED INPUT). */
(function () {
  "use strict";
  const { state, Cursor, Dwell, bindHud, announce, showScreen, runCalibration, separability, cardinalVelocity, SOUNDS } = window.VJ;
  const $ = (s) => document.querySelector(s);

  const cursor = new Cursor($("#cursor"), { maxSpeed: 420 });
  const dwell = new Dwell();
  const hud = bindHud(document);
  let screen = "s-cal";
  let calTick = null;
  let lowSep = false;

  /* ---------- Mic start/stop ---------- */
  function startMic() {
    state.micLive = true;
    cursor.show(true);
    $("#start-mic").disabled = true;
    announce("Microphone live (simulated). Calibration starting.");
    startCalibration();
  }
  function stopMic() {
    state.micLive = false;
    cursor.show(false);
    calTick = null;
    $("#start-mic").disabled = false;
    $("#sep-panel").hidden = true;
    $("#cal-prompt").textContent = "Microphone stopped. Press Start Mic to begin again.";
    go("s-cal");
    announce("Microphone stopped.");
  }
  $("#start-mic").addEventListener("click", startMic);
  document.querySelectorAll("[data-stop]").forEach((b) => b.addEventListener("click", stopMic));
  document.querySelectorAll("[data-recal]").forEach((b) => b.addEventListener("click", () => { go("s-cal"); startCalibration(); }));

  function go(id) { screen = id; dwell.reset(); showScreen(id); if (id === "s-fitts") startBlock(); }

  /* ---------- Calibration ---------- */
  function startCalibration() {
    $("#sep-panel").hidden = true;
    $("#cal-fail").hidden = true;
    calTick = runCalibration($("#cal-steps"), {
      onPrompt: (t) => { $("#cal-prompt").textContent = t; },
      onDone: (res) => {
        calTick = null;
        $("#sep-panel").hidden = false;
        if (!res.ok) {
          $("#cal-fail").hidden = false;
          $("#cal-fail").textContent = res.reason;
          $("#sep-text").textContent = "";
          $("#sep-warn").hidden = true;
          $("#btn-continue").disabled = true;
          $("#cal-prompt").textContent = "Calibration stopped.";
          announce(res.reason);
          return;
        }
        $("#btn-continue").disabled = false;
        const w = separability(res);
        lowSep = w.low;
        $("#sep-text").textContent = `Closest pair: "${SOUNDS[w.a].label}" ↔ "${SOUNDS[w.b].label}" = ${w.d.toFixed(2)} (${w.low ? "LOW" : "OK"})`;
        $("#sep-warn").hidden = !w.low;
        $("#continue-state").textContent = w.low ? "continue anyway (flag shown)" : "continue";
        $("#low-sep-flag").hidden = !w.low;
        $("#cal-prompt").textContent = "Calibration done. Steer to a control and hold still on it for 600 ms.";
        announce("Calibration complete. " + $("#sep-text").textContent);
      },
    });
  }
  $("#btn-rerecord").addEventListener("click", startCalibration);
  $("#btn-continue").addEventListener("click", () => go("s-studio"));

  /* ---------- Voice Studio ---------- */
  const canvas = $("#canvas");
  const ctx = canvas.getContext("2d");
  const strokeColor = getComputedStyle(document.documentElement).getPropertyValue("--vj-accent").trim() || "#FF8A3D";
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--vj-surface").trim() || "#16141F";
  let strokes = [];
  const history = []; // {type:'stroke'} | {type:'clear', prev}
  let current = null;
  let drawMode = false;
  let freezeLeft = 0;

  function redraw() {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = strokeColor;
    for (const s of strokes) {
      ctx.beginPath();
      s.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      if (s.length === 1) ctx.lineTo(s[0].x + 0.1, s[0].y);
      ctx.stroke();
    }
    $("#undo-state").textContent = history.length ? `last: ${history[history.length - 1].type}` : "nothing to undo";
  }
  redraw();

  function setPen(on) {
    drawMode = on;
    $("#btn-pen").setAttribute("aria-pressed", String(on));
    $("#pen-state").textContent = on ? "now: DRAW" : "now: MOVE";
    announce(on ? "Draw mode. Voice draws, silence lifts the pen." : "Move mode. Pen up.");
  }
  $("#btn-pen").addEventListener("click", () => setPen(!drawMode));
  $("#btn-freeze").addEventListener("click", () => { freezeLeft = 3; announce("Frozen for 3 seconds."); });
  $("#btn-undo").addEventListener("click", () => {
    const a = history.pop();
    if (!a) { announce("Nothing to undo."); return; }
    if (a.type === "stroke") strokes.pop(); else strokes = a.prev;
    redraw(); announce(`Undid ${a.type}.`);
  });
  $("#btn-clear").addEventListener("click", () => {
    if (!strokes.length) return;
    history.push({ type: "clear", prev: strokes }); strokes = []; redraw(); announce("Canvas cleared. Undo restores it.");
  });
  $("#btn-export").addEventListener("click", () => {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png"); a.download = "voicedraw.png"; a.click();
    announce("PNG exported to your downloads.");
  });
  $("#btn-to-fitts").addEventListener("click", () => go("s-fitts"));

  function canvasPoint() {
    const r = canvas.getBoundingClientRect();
    if (cursor.x < r.left || cursor.x > r.right || cursor.y < r.top || cursor.y > r.bottom) return null;
    return { x: ((cursor.x - r.left) / r.width) * canvas.width, y: ((cursor.y - r.top) / r.height) * canvas.height };
  }

  function studioTick(dt) {
    let penDown = false;
    if (freezeLeft > 0) {
      freezeLeft = Math.max(0, freezeLeft - dt);
      $("#freeze-left").textContent = freezeLeft.toFixed(1);
    }
    $("#freeze-alert").hidden = freezeLeft <= 0;
    if (freezeLeft <= 0) {
      cursor.move(cardinalVelocity(), dt);
      const p = canvasPoint();
      penDown = drawMode && state.voiceGate && !state.stalled && !!p;
      if (penDown) {
        if (!current) { current = [p]; strokes.push(current); history.push({ type: "stroke" }); }
        else current.push(p);
        redraw();
      }
    } else cursor.move({ x: 0, y: 0 }, dt);
    if (!penDown) current = null;
    $("#pen-badge").textContent = `Pen: ${drawMode ? "DRAW" : "MOVE"} (${penDown ? "pen down" : "pen up"})`;
    return { strokes: String(strokes.length) };
  }

  /* ---------- Fitts ---------- */
  const WIDTHS = [72, 96, 110];
  let trial = 0, trialStart = 0, startPt = null, results = [];
  function placeTarget() {
    const arena = $("#arena").getBoundingClientRect();
    const t = $("#fitts-target");
    const w = WIDTHS[trial % 3];
    const side = trial % 2 === 0 ? 0.82 : 0.18;
    const x = arena.width * side - w / 2;
    const y = arena.height * (0.25 + 0.5 * ((trial * 37) % 10) / 10) - w / 2;
    t.style.width = w + "px"; t.style.height = w + "px"; t.style.left = x + "px"; t.style.top = Math.max(8, Math.min(arena.height - w - 8, y)) + "px";
    t.dataset.w = w;
    startPt = { x: cursor.x, y: cursor.y };
    trialStart = performance.now();
    $("#trial-n").textContent = trial + 1;
  }
  function startBlock() { trial = 0; results = []; updateResults(); requestAnimationFrame(placeTarget); }
  function updateResults() {
    $("#trials-done").textContent = results.length;
    if (!results.length) { $("#tp").textContent = "—"; $("#mt").textContent = "—"; return; }
    const tp = results.reduce((a, r) => a + r.id / r.mt, 0) / results.length;
    const mt = results.reduce((a, r) => a + r.mt, 0) / results.length;
    $("#tp").textContent = tp.toFixed(2);
    $("#mt").textContent = mt.toFixed(2) + " s";
  }
  $("#fitts-target").addEventListener("click", () => {
    const r = $("#fitts-target").getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const d = Math.hypot(cx - startPt.x, cy - startPt.y);
    const w = Number($("#fitts-target").dataset.w);
    const mt = (performance.now() - trialStart) / 1000;
    results.push({ id: Math.log2(d / w + 1), mt });
    updateResults();
    trial++;
    if (trial >= 12) { announce(`Block complete: ${$("#tp").textContent} bits per second.`); $("#trial-n").textContent = "12 (done)"; $("#fitts-target").hidden = true; return; }
    announce(`Trial ${trial + 1} of 12.`);
    placeTarget();
  });
  $("#btn-restart-fitts").addEventListener("click", () => { $("#fitts-target").hidden = false; startBlock(); });
  $("#btn-to-studio").addEventListener("click", () => go("s-studio"));

  /* ---------- Main loop ---------- */
  VJ.loop((dt) => {
    let extra;
    $("#stall-alert").hidden = !state.stalled;
    if (calTick && state.micLive) calTick(dt);
    if (!state.micLive) { hud(); return; }
    if (screen === "s-studio") extra = studioTick(dt);
    else cursor.move(freezeLeft > 0 ? { x: 0, y: 0 } : cardinalVelocity(), dt);
    dwell.update(cursor.x, cursor.y, dt, !state.stalled && !calTick);
    hud(extra);
  });
})();
