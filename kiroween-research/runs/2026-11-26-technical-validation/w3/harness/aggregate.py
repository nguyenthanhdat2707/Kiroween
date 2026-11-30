# W3 (own code): results/*.json -> results.csv + metrics.json
import json, glob, os, re, csv, sys, statistics as st
R, out = sys.argv[1], sys.argv[2]
rows, M = [], {}
def load(p):
    ls = [json.loads(l) for l in open(p) if l.strip()]
    page = next((l for l in ls if l.get('final')), {}); drv = next((l for l in ls if l.get('driver')), {})
    return page, drv
for p in sorted(glob.glob(f'{R}/*.json')):
    n = os.path.basename(p)[:-5]; page, drv = load(p)
    run = int(re.search(r'-r(\d)$', n).group(1)) if re.search(r'-r\d$', n) else 1
    base = re.sub(r'-r\d$', '', n)
    row = {'run_name': n, 'run': run, 'wall_s': drv.get('wall_s'), 'peak_js_heap_mb': round(page.get('peak_js_heap_bytes', 0) / 2**20, 1),
           'peak_chrome_rss_sum_mb': round(drv.get('peak_chrome_rss_sum_kb', 0) / 1024), 'chromium': drv.get('chromium'), 'driver_done': drv.get('done')}
    if base.startswith('php-'):
        v = base.split('-')[1]; mode = base.split('-')[2] if base.count('-') > 1 else 'script'
        pkg = {'5.2': '@php-wasm/web-5-2@3.1.66', '5.6': '@php-wasm/web@0.1.18', '7.2': '@php-wasm/web-7-2@3.0.42', '7.4': '@php-wasm/web-7-4@3.1.66', '8.3': '@php-wasm/web-8-3@3.1.66'}[v]
        m = re.search(r'<h1>PHP ([\d.]+)', page.get('html', '')); 
        row.update(runtime='php-wasm', package=pkg, language_version=m.group(1) if m else v, test={'script': 'pdo_sqlite_3q_script', 'req': 'http_get_request_pdo_sqlite', 'ext': 'loaded_extensions'}[mode],
                   ok=page.get('ok'), http_status=page.get('http_status'), boot_ms=page.get('boot_ms'), request_ms=page.get('run_ms'), notes=(page.get('error') or '')[:200])
        if mode == 'ext': row['notes'] = (re.search(r'EXT:(\S+)', page.get('html', '')) or [None, ''])[1]
    elif base.startswith('pyodide-'):
        a = base.split('-')[1]
        row.update(runtime='pyodide', package='pyodide@314.0.8', language_version=(page.get('sys_version') or '').split()[0] if page.get('sys_version') else None,
                   test=f'{a}_sqlalchemy_sqlite_get', ok=page.get('ok'), http_status=page.get('status'), boot_ms=page.get('boot_and_first_request_ms'), request_ms=page.get('req_ms'),
                   notes=f"core_ms={page.get('core_ms')} pkgs_ms={page.get('pkgs_ms')} wheels_ms={page.get('wheels_ms')} " + (f"pyramid={page.get('pyramid')} zope_interface_C=False(pure-python fallback)" if a == 'pyramid' else f"flask={page.get('flask')} sqlalchemy={page.get('sqlalchemy')}"))
    elif base.startswith('dsl-'):
        q = {x['label']: x for x in page.get('queries', [])}
        row.update(runtime='datasette-lite', package='datasette-lite@a20740d0 + datasette 1.0a44 + pyodide@314.0.8', language_version='3.14.2', test=f"load_{base.split('-')[1]}MB_db+5_queries",
                   ok=bool(page.get('ready_ms')) and all(x['status'] == 200 for x in q.values()), boot_ms=page.get('ready_ms'),
                   notes=' '.join(f"{k}={v['ms']}ms({v['rows']})" for k, v in q.items()))
        for k, v in q.items(): row[f'q_{k}_ms'] = v['ms']
    elif base.startswith('baseline'):
        row.update(runtime='chromium-idle-baseline', test='idle_page_3s', ok=True)
    rows.append(row)
cols = ['runtime', 'package', 'language_version', 'test', 'run', 'ok', 'http_status', 'boot_ms', 'request_ms', 'q_count_ms', 'q_indexed_eq_ms', 'q_like_scan_ms', 'q_group_by_ms', 'q_order_limit_ms',
        'peak_js_heap_mb', 'peak_chrome_rss_sum_mb', 'wall_s', 'driver_done', 'chromium', 'run_name', 'notes']
with open(out, 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=cols, extrasaction='ignore'); w.writeheader(); [w.writerow(r) for r in rows]
# medians per (runtime, version, test)
g = {}
for r in rows: g.setdefault((r['runtime'], r.get('language_version'), r['test']), []).append(r)
for (rt, v, t), rs in sorted(g.items(), key=str):
    k = f'{rt}|{v}|{t}'
    med = lambda f: st.median([x[f] for x in rs if x.get(f) is not None]) if any(x.get(f) is not None for x in rs) else None
    M[k] = {'n': len(rs), 'ok_all': all(x['ok'] for x in rs), 'boot_ms_median': med('boot_ms'), 'boot_ms_min_max': [min((x['boot_ms'] for x in rs if x.get('boot_ms') is not None), default=None), max((x['boot_ms'] for x in rs if x.get('boot_ms') is not None), default=None)],
            'request_ms_median': med('request_ms'), 'peak_js_heap_mb_max': max(x['peak_js_heap_mb'] for x in rs), 'peak_chrome_rss_sum_mb_max': max(x['peak_chrome_rss_sum_mb'] for x in rs)}
    for q in ['count', 'indexed_eq', 'like_scan', 'group_by', 'order_limit']:
        if any(f'q_{q}_ms' in x for x in rs): M[k][f'q_{q}_ms_median'] = med(f'q_{q}_ms')
print(json.dumps(M, indent=1))
json.dump(M, open(out.replace('.csv', '-metrics.json'), 'w'), indent=1)
