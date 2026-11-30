// E4 harness (own code): time Datasette Lite readiness and 5 queries; post to /result/<name>.
(() => {
  const qs = new URLSearchParams(location.search);
  const name = qs.get('e4name') ? 'dsl-' + qs.get('e4name') : 'dsl-x';
  const dbUrl = qs.get('url'); const db = dbUrl.split('/').pop().replace(/\.db$/, '');
  let peakHeap = 0; const sample = () => { const m = performance.memory; if (m) peakHeap = Math.max(peakHeap, m.usedJSHeapSize); };
  setInterval(sample, 100);
  const post = (o) => fetch('/result/' + name, { method: 'POST', body: JSON.stringify(o) });
  const errs = []; addEventListener('error', e => errs.push(String(e.message)));
  const Q = [
    ['count', 'select count(*) as n from obs'],
    ['indexed_eq', "select * from obs where gene = 'g00042'"],
    ['like_scan', "select count(*) as n from obs where note like '%ABCD%'"],
    ['group_by', 'select sample, count(*) as n, avg(value) as avg from obs group by sample'],
    ['order_limit', 'select * from obs order by value desc limit 10'],
  ];
  const t0 = performance.now(); let readyMs = null; let lastStatus = '';
  const iv = setInterval(async () => {
    const st = document.body.innerText.slice(0, 300); if (st !== lastStatus) lastStatus = st;
    if (readyMs === null && document.body.classList.contains('ready')) {
      readyMs = Math.round(performance.now() - t0);
      clearInterval(iv);
      const frame = document.getElementById('datasette');
      for (let i = 0; i < 200 && !/\/app\/[0-9a-z]+\//.test(frame.contentWindow.location.pathname); i++) await new Promise(r => setTimeout(r, 100));
      const base = frame.contentWindow.location.pathname.match(/^(.*\/app\/[0-9a-z]+\/)/)[1];
      const results = [];
      for (const [label, sql] of Q) {
        const t = performance.now(); let status, rows = null, err = null, finalUrl;
        try {
          const r = await frame.contentWindow.fetch(base + db + '.json?_shape=array&sql=' + encodeURIComponent(sql));
          status = r.status; finalUrl = r.url; const j = await r.json(); rows = Array.isArray(j) ? j.length : (j.rows ? j.rows.length : JSON.stringify(j).slice(0, 300));
          if (Array.isArray(j) && j.length && j[0].n !== undefined && label !== 'group_by') rows = 'n=' + j[0].n;
        } catch (e) { err = String(e); }
        sample(); results.push({ label, sql, ms: Math.round(performance.now() - t), status, rows, err, finalUrl });
      }
      sample();
      await post({ db, ready_ms: readyMs, queries: results, peak_js_heap_bytes: peakHeap, errors: errs, final: true });
    } else if (performance.now() - t0 > 280000) {
      clearInterval(iv); await post({ db, ready_ms: null, last_status: lastStatus, errors: errs, peak_js_heap_bytes: peakHeap, final: true });
    }
  }, 100);
})();
