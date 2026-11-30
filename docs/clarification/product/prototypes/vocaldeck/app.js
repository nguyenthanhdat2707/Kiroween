/* C2 VocalDeck — prototype logic (SIMULATED INPUT). */
(function () {
  "use strict";
  const { state, Cursor, Dwell, bindHud, announce, showScreen, runCalibration, separability, cardinalVelocity, SOUNDS } = window.VJ;
  const $ = (s) => document.querySelector(s);
  const cs = getComputedStyle(document.documentElement);
  const tok = (n) => cs.getPropertyValue(n).trim();

  const cursor = new Cursor($("#cursor"));
  const dwell = new Dwell();
  const hud = bindHud(document);
  let screen = "s-setup", calTick = null;

  /* ---------- Built-in document (local inline SVG) ---------- */
  const DOC_W = 1600, DOC_H = 1100;
  function buildSvg() {
    const t = tok("--vj-text"), m = tok("--vj-text-muted"), a = tok("--vj-class-0"), b = tok("--vj-class-3"), bg = tok("--vj-surface");
    const parts = [
      ["Transformer B2", 180, 160], ["Main Fuse F1", 620, 160], ["Relay K4", 1080, 160], ["Crypt Lights", 1380, 320],
      ["Ground Bus", 180, 620], ["Organ Motor M3", 620, 620], ["Bell Tower Timer", 1080, 620], ["Cellar Pump P2", 1380, 900],
      ["Lantern Circuit L7", 400, 940], ["Gate Solenoid S1", 860, 940],
    ];
    let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${DOC_W}" height="${DOC_H}" viewBox="0 0 ${DOC_W} ${DOC_H}">`;
    s += `<rect width="${DOC_W}" height="${DOC_H}" fill="${bg}"/>`;
    for (let x = 0; x <= DOC_W; x += 100) s += `<line x1="${x}" y1="0" x2="${x}" y2="${DOC_H}" stroke="${m}" stroke-opacity="0.12"/>`;
    for (let y = 0; y <= DOC_H; y += 100) s += `<line x1="0" y1="${y}" x2="${DOC_W}" y2="${y}" stroke="${m}" stroke-opacity="0.12"/>`;
    const wires = [[0, 1], [1, 2], [2, 3], [0, 4], [1, 5], [2, 6], [6, 7], [4, 8], [5, 9], [8, 9], [9, 7]];
    wires.forEach(([i, j], k) => {
      const [, x1, y1] = parts[i], [, x2, y2] = parts[j];
      s += `<path d="M${x1 + 70} ${y1 + 30} H${(x1 + x2) / 2 + 70} V${y2 + 30} H${x2 + 70}" fill="none" stroke="${k % 2 ? a : b}" stroke-width="4"/>`;
    });
    parts.forEach(([label, x, y]) => {
      s += `<rect x="${x}" y="${y}" width="140" height="60" rx="8" fill="${bg}" stroke="${t}" stroke-width="3"/>`;
      s += `<text x="${x + 70}" y="${y + 36}" fill="${t}" font-family="sans-serif" font-size="15" text-anchor="middle">${label}</text>`;
      s += `<text x="${x + 70}" y="${y + 82}" fill="${m}" font-family="monospace" font-size="11" text-anchor="middle">rated 13 A · tiny label 4.7 kΩ</text>`;
    });
    s += `<text x="40" y="60" fill="${t}" font-family="sans-serif" font-size="28" font-weight="700">Haunted Manor — Wiring Schematic (sample)</text></svg>`;
    return s;
  }
  const svgText = buildSvg();
  $("#doc").innerHTML = svgText;

  /* ---------- View state ---------- */
  const view = { cx: 300, cy: 260, z: 1, mode: "cursor", fine: false, silentT: 0 };
  const pins = [];
  const ZOOMS = [0.5, 0.75, 1, 1.4, 1.8, 2.5];
  let zi = 2;

  function renderDoc() {
    const vp = $("#viewport").getBoundingClientRect();
    const tx = vp.width / 2 - view.cx * view.z, ty = vp.height / 2 - view.cy * view.z;
    $("#doc").style.transform = `translate(${tx}px, ${ty}px) scale(${view.z})`;
    const mv = $("#mini-view"), sx = 160 / DOC_W, sy = 110 / DOC_H;
    mv.style.left = (view.cx - vp.width / 2 / view.z) * sx + "px";
    mv.style.top = (view.cy - vp.height / 2 / view.z) * sy + "px";
    mv.style.width = (vp.width / view.z) * sx + "px";
    mv.style.height = (vp.height / view.z) * sy + "px";
  }
  function renderPins() {
    $("#doc").querySelectorAll(".pin").forEach((p) => p.remove());
    pins.forEach((p, i) => {
      const el = document.createElement("span");
      el.className = "pin"; el.textContent = `Pin #${i + 1}`;
      el.style.left = p.x + "px"; el.style.top = p.y + "px";
      $("#doc").appendChild(el);
    });
    $("#pin-count").textContent = `${pins.length} pins`;
  }

  /* Two-zone speed law (px/s on screen) */
  function speedPx() {
    if (!state.voiceGate || !state.motionGate || state.stalled) return 0;
    const e = state.energyDb;
    let v = e <= 3 ? 60 + Math.max(0, e / 3) * 90 : 480;
    return view.fine ? v / 2 : v;
  }

  function setMode(m) {
    view.mode = m; view.silentT = 0;
    $("#btn-pan").setAttribute("aria-pressed", String(m === "pan"));
    cursor.show(m === "cursor");
    if (m === "cursor") { // reappear at the reticle, never on top of the Pan button (avoids a dwell re-trigger loop)
      const r = $("#reticle").getBoundingClientRect();
      if (r.width) { cursor.x = r.left + r.width / 2; cursor.y = r.top + r.height / 2; cursor.render(); }
    }
    $("#mode-hint").textContent = m === "pan" ? "PAN MODE: voice moves the page under the reticle. Stay silent 2 s to get the cursor back." : "";
    announce(m === "pan" ? "Pan mode. Stay silent two seconds to return to cursor." : "Cursor mode. Steer to a control and hold still to select.");
  }

  /* ---------- Mic / calibration ---------- */
  function startMic() { state.micLive = true; cursor.show(true); $("#start-mic").disabled = true; announce("Microphone live (simulated)."); startCal(); }
  function stopMic() {
    state.micLive = false; cursor.show(false); calTick = null; view.mode = "cursor";
    $("#btn-pan").setAttribute("aria-pressed", "false"); $("#mode-hint").textContent = "";
    $("#start-mic").disabled = false; $("#sep-panel").hidden = true;
    $("#cal-prompt").textContent = "Microphone stopped. Press Start Mic to begin again.";
    go("s-setup"); announce("Microphone stopped.");
  }
  function startCal() {
    $("#sep-panel").hidden = true; $("#cal-fail").hidden = true;
    calTick = runCalibration($("#cal-steps"), {
      onPrompt: (t) => { $("#cal-prompt").textContent = t; },
      onDone: (res) => {
        calTick = null; $("#sep-panel").hidden = false;
        if (!res.ok) { $("#cal-fail").hidden = false; $("#cal-fail").textContent = res.reason; $("#btn-enter").disabled = true; $("#sep-warn").hidden = true; $("#sep-text").textContent = ""; announce(res.reason); return; }
        $("#btn-enter").disabled = false;
        const w = separability(res);
        $("#sep-text").textContent = `Closest pair: "${SOUNDS[w.a].label}" ↔ "${SOUNDS[w.b].label}" = ${w.d.toFixed(2)} (${w.low ? "LOW" : "OK"})`;
        $("#sep-warn").hidden = !w.low; $("#low-sep-flag").hidden = !w.low;
        $("#enter-state").textContent = w.low ? "continue anyway (flag shown)" : "continue";
        $("#cal-prompt").textContent = "Calibration done. Steer to a control and hold still 600 ms.";
        announce("Calibration complete.");
      },
    });
  }
  function go(id) { screen = id; dwell.reset(); showScreen(id); if (id === "s-bench") requestAnimationFrame(() => { renderDoc(); renderPins(); }); if (id === "s-review") renderReview(); }

  $("#start-mic").addEventListener("click", startMic);
  document.querySelectorAll("[data-stop]").forEach((b) => b.addEventListener("click", stopMic));
  document.querySelectorAll("[data-recal]").forEach((b) => b.addEventListener("click", () => { if (view.mode === "pan") setMode("cursor"); go("s-setup"); startCal(); }));
  $("#btn-rerecord").addEventListener("click", startCal);
  $("#btn-enter").addEventListener("click", () => go("s-bench"));

  /* ---------- Workbench controls ---------- */
  $("#btn-pan").addEventListener("click", () => setMode(view.mode === "pan" ? "cursor" : "pan"));
  $("#btn-zin").addEventListener("click", () => { zi = Math.min(ZOOMS.length - 1, zi + 1); view.z = ZOOMS[zi]; renderDoc(); announce(`Zoom ${Math.round(view.z * 100)} percent.`); });
  $("#btn-zout").addEventListener("click", () => { zi = Math.max(0, zi - 1); view.z = ZOOMS[zi]; renderDoc(); announce(`Zoom ${Math.round(view.z * 100)} percent.`); });
  $("#btn-gear").addEventListener("click", () => { view.fine = !view.fine; $("#btn-gear").setAttribute("aria-pressed", String(view.fine)); announce(view.fine ? "Fine gear on." : "Fine gear off."); });
  $("#btn-pin").addEventListener("click", () => { pins.push({ x: Math.round(view.cx), y: Math.round(view.cy), t: performance.now() }); renderPins(); announce(`Pin ${pins.length} dropped.`); });
  $("#btn-unpin").addEventListener("click", () => { if (!pins.length) { announce("No pin to undo."); return; } pins.pop(); renderPins(); announce("Last pin removed."); });
  $("#btn-review").addEventListener("click", () => go("s-review"));
  $("#btn-back").addEventListener("click", () => go("s-bench"));

  /* ---------- Review ---------- */
  function renderReview() {
    $("#review-count").textContent = pins.length;
    const list = $("#pin-list");
    list.innerHTML = "";
    if (!pins.length) list.innerHTML = '<p class="vj-muted">No pins yet. Go back and dwell on Drop Pin.</p>';
    pins.forEach((p, i) => {
      const b = document.createElement("button");
      b.className = "vj-dwell";
      b.innerHTML = `<span class="vj-dwell__ring" aria-hidden="true"></span><span>Jump to Pin #${i + 1}<span class="vj-dwell__state">(${p.x}, ${p.y})</span></span>`;
      b.addEventListener("click", () => { view.cx = p.x; view.cy = p.y; go("s-bench"); announce(`Centred on pin ${i + 1}.`); });
      list.appendChild(b);
    });
    const c = $("#preview"), ctx = c.getContext("2d");
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const sx = c.width / DOC_W, sy = c.height / DOC_H;
      ctx.font = "bold 14px sans-serif";
      pins.forEach((p, i) => {
        ctx.fillStyle = tok("--vj-accent"); ctx.beginPath(); ctx.arc(p.x * sx, p.y * sy, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = tok("--vj-on-accent"); ctx.fillText(String(i + 1), p.x * sx - 4, p.y * sy + 5);
      });
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
  }
  $("#btn-download").addEventListener("click", () => {
    const a = document.createElement("a"); a.href = $("#preview").toDataURL("image/png"); a.download = "vocaldeck-pins.png"; a.click();
    announce("Annotated PNG downloaded.");
  });

  /* ---------- Loop ---------- */
  window.addEventListener("resize", renderDoc);
  VJ.loop((dt) => {
    $("#stall-alert").hidden = !state.stalled;
    if (calTick && state.micLive) calTick(dt);
    if (!state.micLive) { hud(); return; }
    const v = cardinalVelocity();
    const sp = speedPx();
    const dir = { x: Math.sign(v.x), y: Math.sign(v.y) };
    let ringP = 0;
    if (screen === "s-bench" && view.mode === "pan") {
      view.cx = Math.max(0, Math.min(DOC_W, view.cx + (dir.x * sp * dt) / view.z));
      view.cy = Math.max(0, Math.min(DOC_H, view.cy + (dir.y * sp * dt) / view.z));
      renderDoc();
      view.silentT = state.voiceGate ? 0 : view.silentT + dt;
      ringP = Math.max(0, Math.min(1, (view.silentT - 0.5) / 1.5));
      if (view.silentT >= 2) setMode("cursor");
      dwell.update(-1, -1, dt, false);
    } else {
      cursor.move({ x: (dir.x * sp) / cursor.maxSpeed, y: (dir.y * sp) / cursor.maxSpeed }, dt);
      dwell.update(cursor.x, cursor.y, dt, !state.stalled && !calTick);
    }
    $("#reticle-ring").style.setProperty("--p", ringP.toFixed(3));
    const zone = sp === 0 ? "stopped" : state.energyDb <= 3 ? "Crawl" : "Fast Pan";
    hud({ zoom: Math.round(view.z * 100) + "%", mode: view.mode.toUpperCase(), gear: view.fine ? "FINE" : "NORMAL", speed: `${Math.round(sp)} px/s (${zone})` });
  });
})();
