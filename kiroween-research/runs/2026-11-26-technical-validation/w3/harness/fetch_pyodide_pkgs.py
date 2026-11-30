# W3 fetch helper (own code, host, network): download Pyodide lock packages (+deps closure) from jsDelivr into quarantine, 1 req/s, verify sha256 from lock.
import json, sys, os, hashlib, time, urllib.request
lock_path, outdir, names = sys.argv[1], sys.argv[2], sys.argv[3:]
lock = json.load(open(lock_path)); P = lock['packages']
base = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/'
todo, seen = list(names), set()
while todo:
    n = todo.pop()
    if n in seen: continue
    seen.add(n); e = P[n]; todo += e['depends']
    fn = os.path.join(outdir, e['file_name'])
    if not os.path.exists(fn):
        urllib.request.urlretrieve(base + e['file_name'], fn); time.sleep(1)
    h = hashlib.sha256(open(fn,'rb').read()).hexdigest()
    print(n, e['version'], e['file_name'], 'sha_ok' if h == e['sha256'] else 'SHA_MISMATCH '+h)
