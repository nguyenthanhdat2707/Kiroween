# E5 aggregation (W3 own code, host; parses harness JSON as data only). usage: aggregate_e5.py <results_dir> <evidence_dir> <out_csv>
import json, csv, sys, statistics as st
R, E, out = sys.argv[1:4]
runs = ['e5-final-r1', 'e5-final-r2', 'e5-final-r3']
ev = {r: {x['id']: x for x in json.load(open(f'{E}/oracle-eval-{r[-2:]}.json'))['scored'] + json.load(open(f'{E}/oracle-eval-{r[-2:]}.json'))['supplementary']} for r in runs}
rows, M = [], {}
for r in runs:
    lines = [json.loads(l) for l in open(f'{R}/{r}.json') if l.strip()]
    page = next(l for l in lines if l.get('final')); drv = next(l for l in lines if l.get('driver'))
    M[r] = {k: page.get(k) for k in ['php_boot_ms', 'app_mounted_ms', 'db_mounted_ms', 'cold_first_page_ms', 'db_bytes', 'download_encoded_bytes', 'download_transfer_bytes', 'download_resources']}
    M[r].update(peak_js_heap_mb=round(page['peak_js_heap_bytes'] / 2**20, 1), peak_chrome_rss_sum_mb=round(drv['peak_chrome_rss_sum_kb'] / 1024), wall_s=drv['wall_s'], chromium=drv['chromium'])
    for q in page['reqs']:
        e = ev[r].get(q['id'])
        rows.append({'run': r, 'runtime': 'php-wasm @php-wasm/web-7-4@3.1.66 (PHP 7.4.33)', 'app': 'Synergy v1.0.0 (CodeIgniter 3.0-dev), 8 code hunks',
                     'request_id': q['id'], 'url': q['url'], 'scored': q['id'] in [str(i) for i in range(1, 11)], 'http_status': q['status'], 'ms': q['ms'], 'resp_bytes': q['bytes'],
                     'oracle_pass': e['pass'] if e else '', 'observed': json.dumps(e['observed']) if e else '', 'expected': json.dumps(e['expected']) if e else '(setup request)'})
with open(out, 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); [w.writerow(x) for x in rows]
med = lambda k: st.median(M[r][k] for r in runs)
per_req = {}
for x in rows: per_req.setdefault(x['request_id'], []).append(x['ms'])
summary = {'per_run': M, 'median': {k: med(k) for k in ['php_boot_ms', 'app_mounted_ms', 'db_mounted_ms', 'cold_first_page_ms', 'download_encoded_bytes', 'peak_js_heap_mb', 'peak_chrome_rss_sum_mb']},
           'min_max_cold_first_page_ms': [min(M[r]['cold_first_page_ms'] for r in runs), max(M[r]['cold_first_page_ms'] for r in runs)],
           'request_ms_median': {k: st.median(v) for k, v in per_req.items()}}
print(json.dumps(summary, indent=1))
