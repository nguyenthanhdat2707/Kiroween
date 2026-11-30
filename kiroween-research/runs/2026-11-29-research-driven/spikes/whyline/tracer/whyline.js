// Web Whyline spike — runtime tracer. Load AFTER whyline-meta.js and BEFORE the app.
// Records: hit-testing, listener registration/entry, propagation control, promise
// rejection handling, branch outcomes, state writes, and DOM mutations (MutationObserver, v2).
// Ask: Alt+click any spot -> menu of elements under the pointer -> "Why didn't …?"
(function () {
  'use strict';
  const META = window.__wl_meta || { fns: {}, branches: {}, writes: {}, catches: {} };
  const APP_FILE = META.file || 'app.js';
  const origAdd = EventTarget.prototype.addEventListener;
  const origRemove = EventTarget.prototype.removeEventListener;
  const origStop = Event.prototype.stopPropagation;
  const origStopImm = Event.prototype.stopImmediatePropagation;
  const origThen = Promise.prototype.then;
  const origAppend = Node.prototype.appendChild;
  const origInsert = Node.prototype.insertBefore;
  const SETTLE_MS = 300;
  // Diagnostic-only ablation switches (?wl=nosnap,nostack,nobranch). Answers are NOT valid with them.
  const ABL = (new URLSearchParams(location.search).get('wl') || '').split(',');
  const mkErr = ABL.includes('nostack') ? () => ({ stack: '' }) : () => new Error();

  const log = [];               // all trace records
  const sessions = [];          // one per real click
  let session = null;           // current click session (async work is attributed to the latest)
  const fnStack = [];           // active instrumented fn ids (sync only)
  const listenersOf = new WeakMap(); // target -> [{type, fn, wrapped, capture, regLine}]
  const createdAt = new WeakMap();   // element -> line where it was inserted
  const eventRuns = new WeakMap();   // event -> [listener rec]
  const eventStops = new WeakMap();  // event -> {node, line}
  let cssSource = {};                // href -> text
  let pendingRejection = null;

  function appLines(stack) {
    const out = [];
    const re = new RegExp('/' + APP_FILE.replace('.', '\\.') + ':(\\d+):(\\d+)', 'g');
    let m;
    while ((m = re.exec(stack || ''))) out.push(Number(m[1]));
    return out;
  }
  const firstAppLine = (stack) => appLines(stack)[0] || null;
  const rec = (r) => { r.seq = log.length; r.session = session; log.push(r); return r; };
  const host = () => document.getElementById('__whyline_host');
  const inHost = (n) => { const h = host(); return !!(h && n && h.contains(n)); };
  function describe(el) {
    if (!el || !el.tagName) return String(el === window ? 'window' : el === document ? 'document' : el);
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    else if (el.classList && el.classList.length) s += '.' + [...el.classList].join('.');
    const txt = (el.textContent || '').trim().slice(0, 24);
    return txt && el.children.length === 0 ? s + ' "' + txt + '"' : s;
  }

  // ---- hooks called by instrumented code --------------------------------------------
  const wl = (window.__wl = {
    enter(id) {
      rec({ k: 'enter', fn: id });
      if (pendingRejection && !pendingRejection.fn) pendingRejection.fn = id;
    },
    br(id, value) {
      if (ABL.includes('nobranch')) return value; rec({ k: 'br', id, value: !!value, leaves: this._leaves || null }); this._leaves = null; return value; },
    v(id, i, value) { (this._leaves = this._leaves || [])[i] = safe(value); return value; },
    caught(id, err) { rec({ k: 'caught', id, err: String(err), originLine: firstAppLine(err && err.stack) }); },
    w(id, obj, key, value) {
      const isDom = obj instanceof Node || obj instanceof DOMStringMap || obj instanceof CSSStyleDeclaration;
      if (!isDom) {
        const old = obj[key];
        rec({ k: 'write', id, key: String(key), old: safe(old), now: safe(value), noop: Object.is(old, value), err: mkErr() });
      }
      obj[key] = value;
      return value;
    },
  });
  function safe(v) {
    if (v === null || typeof v !== 'object') return typeof v === 'function' ? '[fn]' : v;
    try { return JSON.parse(JSON.stringify(v)); } catch { return '[obj]'; }
  }

  // ---- event listeners -------------------------------------------------------------
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    if (typeof fn !== 'function' || this === window && type.startsWith('__')) return origAdd.call(this, type, fn, opts);
    const capture = typeof opts === 'boolean' ? opts : !!(opts && opts.capture);
    const r = { target: this, type, fn, capture, _err: mkErr(), _line: undefined,
      get regLine() { if (this._line === undefined) this._line = firstAppLine(this._err.stack); return this._line; } };
    r.wrapped = function (event) {
      (eventRuns.get(event) || eventRuns.set(event, []).get(event)).push(r);
      rec({ k: 'listener', type, l: r, event });
      try { return fn.call(this, event); }
      catch (e) { rec({ k: 'throw', err: String(e), originLine: firstAppLine(e.stack), l: r }); throw e; }
    };
    const list = listenersOf.get(this) || listenersOf.set(this, []).get(this);
    list.push(r);
    return origAdd.call(this, type, r.wrapped, opts);
  };
  EventTarget.prototype.removeEventListener = function (type, fn, opts) {
    const list = listenersOf.get(this) || [];
    const i = list.findIndex((r) => r.type === type && r.fn === fn);
    if (i >= 0) { const r = list.splice(i, 1)[0]; return origRemove.call(this, type, r.wrapped, opts); }
    return origRemove.call(this, type, fn, opts);
  };
  function markStop(ev, how) {
    if (!eventStops.has(ev)) eventStops.set(ev, { node: ev.currentTarget, line: firstAppLine(new Error().stack), how });
    rec({ k: 'stop', how, node: ev.currentTarget, line: firstAppLine(new Error().stack), event: ev });
  }
  Event.prototype.stopPropagation = function () { markStop(this, 'stopPropagation'); return origStop.call(this); };
  Event.prototype.stopImmediatePropagation = function () { markStop(this, 'stopImmediatePropagation'); return origStopImm.call(this); };

  // ---- element creation (for "who put this element here?") -------------------------
  Node.prototype.appendChild = function (child) {
    if (child && child.nodeType === 1 && !createdAt.has(child)) createdAt.set(child, mkErr());
    return origAppend.call(this, child);
  };
  Node.prototype.insertBefore = function (child, ref) {
    if (child && child.nodeType === 1 && !createdAt.has(child)) createdAt.set(child, mkErr());
    return origInsert.call(this, child, ref);
  };

  // ---- promises: who handled a rejection, and did they swallow it? ------------------
  Promise.prototype.then = function (onFul, onRej) {
    if (typeof onRej === 'function') {
      const regErr = mkErr(); // stack parsed lazily, only if this handler actually runs
      const s = session;
      const inner = onRej;
      onRej = function (reason) {
        const prev = pendingRejection;
        const pr = (pendingRejection = { fn: null });
        let rethrew = false;
        try { return inner.call(this, reason); }
        catch (e) { rethrew = true; throw e; }
        finally {
          pendingRejection = prev;
          const r = rec({ k: 'rejection', reason: String(reason), originLine: firstAppLine(reason && reason.stack), regLine: firstAppLine(regErr.stack), handlerFn: pr.fn, swallowed: !rethrew });
          r.session = s;
        }
      };
    }
    return origThen.call(this, onFul, onRej);
  };
  origAdd.call(window, 'unhandledrejection', (e) => rec({ k: 'unhandled', reason: String(e.reason), originLine: firstAppLine(e.reason && e.reason.stack) }));
  origAdd.call(window, 'error', (e) => rec({ k: 'uncaught', reason: String(e.message), originLine: e.lineno }));

  // ---- click sessions (window capture listeners run before every app listener) -----
  origAdd.call(window, 'pointerdown', (e) => {
    if (e.altKey || inHost(e.target)) return;
    session = { x: e.clientX, y: e.clientY, muts: [], t: performance.now(), click: null, target: e.target };
    sessions.push(session);
  }, true);
  origAdd.call(window, 'click', (e) => {
    if (e.altKey) { e.preventDefault(); origStopImm.call(e); openMenu(e.clientX, e.clientY); return; }
    if (inHost(e.target)) return;
    if (!session || session.click) { // click without pointerdown (e.g. keyboard / synthetic)
      session = { x: e.clientX, y: e.clientY, muts: [], t: performance.now(), target: e.target };
      sessions.push(session);
    }
    session.click = e;
    session.target = e.target;
    session.path = e.composedPath();
  }, true);

  // ---- DOM effects: MutationObserver, attributed to the current click session -------
  // A mutation only counts if it makes a net difference (e.g. textContent '2' -> '2' does not).
  const mo = new MutationObserver((records) => {
    if (!session || ABL.includes('nosnap')) return;
    if (performance.now() - session.t > SETTLE_MS) return; // only effects within the settle window
    for (const r of records) if (!inHost(r.target)) session.muts.push(r);
  });
  const startMo = () => mo.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true, attributeOldValue: true, characterDataOldValue: true });
  if (document.body) startMo(); else origAdd.call(document, 'DOMContentLoaded', startMo);
  function effectiveChange(s) {
    const ser = (n) => (n.nodeType === 1 ? n.outerHTML : n.textContent);
    const attrs = new Map(), texts = new Map(), lists = new Map();
    for (const r of s.muts) {
      if (r.type === 'attributes') { const k = r.target; const m = attrs.get(k) || attrs.set(k, new Map()).get(k); if (!m.has(r.attributeName)) m.set(r.attributeName, r.oldValue); }
      else if (r.type === 'characterData') { if (!texts.has(r.target)) texts.set(r.target, r.oldValue); }
      else { const l = lists.get(r.target) || lists.set(r.target, { rem: [], add: [] }).get(r.target); l.rem.push(...r.removedNodes); l.add.push(...r.addedNodes); }
    }
    for (const [el, m] of attrs) for (const [a, old] of m) if (el.isConnected && el.getAttribute(a) !== old) return true;
    for (const [n, old] of texts) if (n.isConnected && n.data !== old) return true;
    for (const [, l] of lists) {
      const added = l.add.filter((n) => n.isConnected && !l.rem.includes(n));
      const removed = l.rem.filter((n) => !l.add.includes(n));
      if (added.map(ser).join('') !== removed.map(ser).join('')) return true;
    }
    return false;
  }

  // ---- CSS rule lookup with line numbers ---------------------------------------------
  async function loadCss() {
    for (const sheet of document.styleSheets) {
      if (sheet.href && !(sheet.href in cssSource)) {
        try { cssSource[sheet.href] = await (await fetch(sheet.href)).text(); } catch { cssSource[sheet.href] = ''; }
      }
    }
  }
  function rulesFor(el) {
    const out = [];
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      for (const rule of rules) {
        if (!rule.selectorText || !el.matches(rule.selectorText)) continue;
        const st = rule.style;
        const props = ['position', 'z-index', 'pointer-events', 'inset', 'top', 'bottom', 'left', 'right', 'height', 'width']
          .filter((p) => st.getPropertyValue(p)).map((p) => p + ': ' + st.getPropertyValue(p));
        const text = cssSource[sheet.href] || '';
        const idx = text.split('\n').findIndex((l) => l.trim().startsWith(rule.selectorText) && l.includes('{'));
        out.push({ file: (sheet.href || 'inline').split('/').pop(), line: idx >= 0 ? idx + 1 : null, selector: rule.selectorText, props });
      }
    }
    return out;
  }

  // ---- the analysis: "Why didn't clicking E do anything?" ---------------------------
  function analyze(E) {
    const chain = [];
    const answer = (verdict, cause, extra) => ({ question: 'Why didn\'t clicking ' + describe(E) + ' do anything?', verdict, cause, chain, ...extra });
    const r = E.getBoundingClientRect();
    const s = [...sessions].reverse().find((x) => (x.path && x.path.includes(E)) ||
      (x.x >= r.left && x.x <= r.right && x.y >= r.top && x.y <= r.bottom));
    if (!s) return answer('no-data', null, { text: 'No click on ' + describe(E) + ' was recorded. Click it first, then ask.' });
    const evs = log.filter((x) => x.session === s);
    chain.push('Click at (' + Math.round(s.x) + ', ' + Math.round(s.y) + ') hit ' + describe(s.target) + '.');

    // 1. hit testing
    // A target that was re-rendered away (detached) is not an occluder: re-check the point now.
    const nowTop = document.elementFromPoint(s.x, s.y);
    const hitOk = (s.path || [s.target]).includes(E) || E.contains(s.target) ||
      (!s.target.isConnected && nowTop && (nowTop === E || E.contains(nowTop)));
    if (!hitOk) {
      const occ = s.target;
      const cs = getComputedStyle(occ);
      const rules = rulesFor(occ).filter((x) => x.props.length);
      chain.push(describe(occ) + ' is on top of ' + describe(E) + ' at that point (position: ' + cs.position + ', z-index: ' + cs.zIndex + ', pointer-events: ' + cs.pointerEvents + ', background: ' + cs.backgroundColor + ').');
      const occLine = createdAt.get(occ) ? firstAppLine(createdAt.get(occ).stack) : null;
      if (occLine) chain.push(describe(occ) + ' was inserted at ' + APP_FILE + ':' + occLine + '.');
      rules.forEach((x) => chain.push('Styled by ' + x.file + ':' + x.line + ' `' + x.selector + ' { ' + x.props.join('; ') + ' }`.'));
      chain.push('So the click event was dispatched to ' + describe(occ) + ', never to ' + describe(E) + ' or its listeners. Fix: give ' + describe(occ) + ' `pointer-events: none` (or move it).');
      const top = rules[0];
      return answer('cause', top ? top.file + ':' + top.line : occLine ? APP_FILE + ':' + occLine : null, { kind: 'hit-test' });
    }

    // 2. propagation
    const ev = s.click;
    const stop = ev && eventStops.get(ev);
    if (stop) {
      const ran = eventRuns.get(ev) || [];
      const path = s.path || [];
      const stopIdx = path.indexOf(stop.node);
      const skipped = [];
      path.slice(stopIdx + 1).forEach((node) => (listenersOf.get(node) || []).forEach((l) => {
        if (l.type === 'click' && !l.capture && !ran.includes(l)) skipped.push({ node, l });
      }));
      if (skipped.length) {
        chain.push('Listener on ' + describe(stop.node) + ' ran and called ' + stop.how + '() at ' + APP_FILE + ':' + stop.line + '.');
        skipped.forEach(({ node, l }) => chain.push('Click listener on ' + describe(node) + ' (registered at ' + APP_FILE + ':' + l.regLine + ') never ran: the event stopped bubbling before reaching it.'));
        return answer('cause', APP_FILE + ':' + stop.line, { kind: 'propagation' });
      }
    }
    const ran = (ev && eventRuns.get(ev)) || [];
    ran.forEach((l) => chain.push('Listener on ' + describe(l.target) + ' (registered at ' + APP_FILE + ':' + l.regLine + ') ran.'));
    if (!ran.length) chain.push('No click listener ran for this click.');

    // 3. errors that were swallowed or thrown
    const errs = evs.filter((x) => (x.k === 'rejection' && x.swallowed) || x.k === 'unhandled' || x.k === 'uncaught' ||
      (x.k === 'caught' && !(META.catches[x.id] || {}).rethrows));
    if (errs.length) {
      const e = errs[0];
      const where = e.k === 'rejection' ? e.regLine : e.k === 'caught' ? META.catches[e.id].line : e.originLine;
      chain.push('An error happened: ' + e.reason + (e.originLine ? ' (thrown at ' + APP_FILE + ':' + e.originLine + ')' : '') + '.');
      if (e.k === 'rejection') chain.push('The promise rejection was handled by the .catch/.then handler registered at ' + APP_FILE + ':' + e.regLine + ', which returned normally: the error was swallowed, nothing was shown.');
      else if (e.k === 'caught') chain.push('It was caught at ' + APP_FILE + ':' + where + ' and not rethrown.');
      else chain.push('It was not handled.');
      return answer('cause', APP_FILE + ':' + where, { kind: 'error', origin: e.originLine ? APP_FILE + ':' + e.originLine : null });
    }

    // 4. did the UI change at all?
    const writes = evs.filter((x) => x.k === 'write');
    if (effectiveChange(s)) {
      const real = writes.filter((w) => !w.noop);
      real.forEach((w) => chain.push('State write `' + META.writes[w.id].src.split('=')[0].trim() + '` [' + w.key + ']: ' + JSON.stringify(w.old) + ' → ' + JSON.stringify(w.now) + ' (' + APP_FILE + ':' + META.writes[w.id].line + ', called from ' + APP_FILE + ':' + callerLine(w) + ').'));
      chain.push('The page DID change after this click (DOM mutations with a net visible difference). Nothing is blocking this click; if a specific change is missing, ask about that output.');
      return answer('worked', null, { kind: 'worked' });
    }
    chain.push('The page did NOT change after this click (no DOM mutation with a net difference).');

    // 5. guard that exited early
    const guard = evs.find((x) => x.k === 'br' && x.value && (META.branches[x.id] || {}).exits);
    if (guard) {
      const b = META.branches[guard.id];
      const vals = (b.leaves || []).map((src, i) => src + ' = ' + JSON.stringify((guard.leaves || [])[i])).join(', ');
      chain.push('Handler returned early: `if (' + b.src + ')` at ' + APP_FILE + ':' + b.line + ' was TRUE' + (vals ? ' (' + vals + ')' : '') + ', so the code after it never ran.');
      return answer('cause', APP_FILE + ':' + b.line, { kind: 'guard' });
    }

    // 6. writes that changed nothing
    const noops = writes.filter((w) => w.noop);
    if (writes.length && noops.length === writes.length) {
      const w = noops[0];
      const line = callerLine(w);
      chain.push('State write [' + w.key + '] set ' + JSON.stringify(w.now) + ', which equals the current value — so the re-render produced identical DOM.');
      const listener = ran.map((l) => fnAt(l.regLine)).find(Boolean);
      const caps = listener ? listener.captures.filter((c) => c.kind !== 'param') : [];
      chain.push('The value was computed at ' + APP_FILE + ':' + line + '.');
      caps.forEach((c) => chain.push('That handler reads `' + c.name + '`, captured from the enclosing function at ' + APP_FILE + ':' + c.line + ' (`' + c.src + '`) when the handler was registered — a stale closure: it keeps the old value.'));
      return answer('cause', APP_FILE + ':' + line, { kind: 'noop-write' });
    }
    chain.push('No blocked hit-test, stopped propagation, swallowed error, early-return guard or no-op write was observed.');
    return answer('unknown', null, { kind: 'unknown' });
  }
  function fnAt(regLine) {
    // the listener function registered on regLine (arrow/function expression starting there)
    return Object.values(META.fns).find((f) => f.line === regLine) || null;
  }
  function callerLine(w) {
    // deepest frame that sits inside a listener function body (the user's handler statement)
    const lines = appLines(w.err.stack);
    const writeLine = META.writes[w.id].line;
    const ls = lines.filter((l) => l !== writeLine);
    const handlers = Object.values(META.fns).filter((f) => log.some((x) => x.k === 'listener' && x.l.regLine === f.line));
    for (const l of ls) if (handlers.some((f) => l >= f.line && l <= f.endLine)) return l;
    return ls[0] || writeLine;
  }

  // ---- UI: Alt+click menu + answer panel (lives outside <body>) ---------------------
  function ui() {
    let h = host();
    if (!h) {
      h = document.createElement('div');
      h.id = '__whyline_host';
      h.style.cssText = 'position:fixed;top:8px;right:8px;z-index:2147483647;max-width:440px;font:13px/1.4 ui-monospace,monospace;background:#111;color:#eee;border:2px solid #f80;border-radius:8px;padding:8px;box-shadow:0 4px 18px #0008';
      origAppend.call(document.documentElement, h);
    }
    return h;
  }
  function openMenu(x, y) {
    const stack = document.elementsFromPoint(x, y).filter((el) => !inHost(el) && el !== document.documentElement && el !== document.body);
    const cands = stack.filter((el, i) => i === 0 || /^(BUTTON|A|INPUT|LI|SELECT|TEXTAREA)$/.test(el.tagName) || (listenersOf.get(el) || []).length).slice(0, 4);
    const h = ui();
    h.innerHTML = '<b>Whyline</b> — ask about this spot:<br>';
    cands.forEach((el, i) => {
      const b = document.createElement('button');
      b.className = '__wl_q';
      b.dataset.idx = String(i);
      b.style.cssText = 'display:block;margin:4px 0;text-align:left;width:100%';
      b.textContent = 'Why didn\'t clicking ' + describe(el) + ' do anything?';
      b.__wlEl = el;
      origAdd.call(b, 'click', async () => { await loadCss(); show(analyze(el)); });
      origAppend.call(h, b);
    });
    wl.lastMenu = cands;
  }
  function show(a) {
    wl.lastAnswer = a;
    const h = ui();
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    h.innerHTML = '<b>' + esc(a.question) + '</b><ol style="padding-left:18px;margin:6px 0">' +
      a.chain.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ol>' +
      (a.cause ? '<div style="color:#fc6">Cause: ' + esc(a.cause) + '</div>' : '<div style="color:#8f8">Verdict: ' + esc(a.verdict) + '</div>');
  }
  wl.analyze = analyze;
  wl.sessions = sessions;
  wl.log = log;
  wl.loadCss = loadCss;
})();
