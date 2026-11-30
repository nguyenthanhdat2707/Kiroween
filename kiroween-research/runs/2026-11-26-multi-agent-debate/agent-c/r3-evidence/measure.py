# Agent C V2 orchestrator (own code, runs INSIDE run-isolated.sh).
# usage: measure.py oracle <variant_db...>   -> recompute locked-oracle SQL values on each DB, compare to locked files
#        measure.py browser <tag> <dbfile> <gz:0|1> <runs>  -> drive.py runs + evaluate.py + bytes.py, append to measure-log.jsonl
#        measure.py compress <dbfile...>     -> gzip -9 / brotli -q 9 sizes (gzip output kept as <db>.gz)
import subprocess, sys, json, os, time
def sh(args, **kw): return subprocess.run(args, capture_output=True, text=True, **kw)
def locked():
    O = {}
    for f in ('oracle/oracle-expected.txt', 'oracle/oracle-expected-supplementary.txt'):
        for l in open(f):
            if '=' in l: k, v = l.rstrip('\n').split('=', 1); O[k] = v
    return O
def log(rec):
    with open('measure-log.jsonl', 'a') as f: f.write(json.dumps(rec) + '\n')
    print(json.dumps(rec)[:3000])
mode = sys.argv[1]
if mode == 'oracle':
    L = locked()
    for db in sys.argv[2:]:
        got = {}
        for src in ('e5harness/oracle-expected.sh', 'e5harness/oracle-sup.sh'):
            s = open(src).read().replace('D=db/synergy.db', f'D={db}').replace('sqlite3 "$D"', 'sqlite3 -readonly "$D"')
            tmp = 'tmp-oracle.sh'; open(tmp, 'w').write(s)
            r = sh(['sh', tmp])
            for l in r.stdout.splitlines():
                if '=' in l: k, v = l.split('=', 1); got[k] = v
        diff = {k: (L.get(k), got.get(k)) for k in set(L) | set(got) if L.get(k) != got.get(k)}
        log({'mode': 'oracle', 'db': db, 'keys': len(got), 'diff_vs_locked': diff})
elif mode == 'browser':
    tag, db, gz, n = sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5])
    for i in range(1, n + 1):
        run = f'{tag}-r{i}'
        url = f'http://127.0.0.1:8765/app-v.html?run={run}&db={db}' + ('&gz=1' if gz == '1' else '')
        d = sh(['python3', '-I', 'harness/drive.py', run, url, '240'])
        lines = [json.loads(l) for l in open(f'results/{run}.json') if l.strip()]
        page = next((l for l in lines if l.get('final')), {}); drv = next((l for l in lines if l.get('driver')), {})
        ev = sh(['python3', '-I', 'e5harness/evaluate.py', 'results', run, 'oracle/oracle-expected.txt', 'oracle/oracle-expected-supplementary.txt'])
        try:
            e = json.loads(ev.stdout); score = e['score']; failed = [x['id'] for x in e['scored'] if not x['pass']]; sup = {x['id']: x['pass'] for x in e['supplementary']}
            open(f'results/{run}.oracle.json', 'w').write(ev.stdout)
        except Exception:
            score = None; failed = ['EVAL_ERROR: ' + ev.stderr[-500:]]; sup = {}
        b = json.loads(sh(['python3', '-I', 'bytes.py', f'results/{run}.srv.log']).stdout or '{}')
        log({'mode': 'browser', 'run': run, 'db': db, 'gz': gz, 'score': score, 'failed': failed, 'sup': sup,
             'error': page.get('error'), 'php_boot_ms': page.get('php_boot_ms'), 'db_fetch_decode_ms': page.get('db_fetch_decode_ms'),
             'db_mounted_ms': page.get('db_mounted_ms'), 'cold_first_page_ms': page.get('cold_first_page_ms'), 'db_bytes_in_fs': page.get('db_bytes'),
             'peak_js_heap_mb': round(page.get('peak_js_heap_bytes', 0) / 2**20, 1), 'peak_chrome_rss_mb': round(drv.get('peak_chrome_rss_sum_kb', 0) / 1024),
             'wall_s': drv.get('wall_s'), 'chromium': drv.get('chromium'), 'bytes_loaded': b.get('total_bytes'), 'bytes_by_cat': b.get('by_category'),
             'req_ms': {q['id']: q['ms'] for q in page.get('reqs', [])}})
elif mode == 'compress':
    for db in sys.argv[2:]:
        t = time.time(); r = sh(['sh', '-c', f'gzip -9 -c {db} > {db}.gz']); tg = round(time.time() - t, 1)
        t = time.time(); r2 = sh(['sh', '-c', f'brotli -q 9 -c {db} > {db}.br']); tb = round(time.time() - t, 1)
        log({'mode': 'compress', 'db': db, 'raw': os.path.getsize(db), 'gzip9': os.path.getsize(f'{db}.gz'), 'gzip_s': tg,
             'brotli9': os.path.getsize(f'{db}.br') if os.path.exists(f'{db}.br') else None, 'brotli_s': tb, 'brotli_err': r2.stderr[-300:]})
