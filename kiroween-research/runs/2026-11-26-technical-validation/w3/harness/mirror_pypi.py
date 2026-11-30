# W3 fetch helper (own code, host, network): build an offline PyPI-JSON mirror for micropip.
# For each requirement: fetch pypi.org/pypi/<name>/json (1 req/s), pick the newest version (pre-releases allowed if PRE=1)
# that satisfies the specifiers and has a py3-none-any wheel; download wheel, check sha256; recurse into requires_dist
# (crude marker eval for CPython 3.14 / emscripten). Names in pyodide-lock are fetched from jsDelivr instead (lock closure).
import json, sys, os, re, time, hashlib, urllib.request
lock_path, out, base_url, pre = sys.argv[1], sys.argv[2], sys.argv[3], os.environ.get('PRE') == '1'
reqs = sys.argv[4:]
LOCK = {re.sub(r'[-_.]+', '-', k).lower(): v for k, v in json.load(open(lock_path))['packages'].items()}
CDN = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/'
os.makedirs(f'{out}/wheels', exist_ok=True); os.makedirs(f'{out}/pyodide', exist_ok=True)
norm = lambda n: re.sub(r'[-_.]+', '-', n).lower()
def get(url):
    time.sleep(1); return urllib.request.urlopen(url, timeout=60).read()
def vkey(v):
    m = re.match(r'(\d+(?:\.\d+)*)(?:(a|b|rc)(\d+))?', v); rel = tuple(int(x) for x in m.group(1).split('.'))
    rel = rel + (0,) * (6 - len(rel)); pr = {'a': 0, 'b': 1, 'rc': 2}.get(m.group(2), 3)
    return rel + (pr, int(m.group(3) or 0))
def ok(v, spec):
    for s in [x.strip() for x in spec.split(',') if x.strip()]:
        m = re.match(r'(~=|==|!=|>=|<=|<|>)\s*([\w.*+!-]+)', s)
        if not m: continue
        op, w = m.groups()
        if w.endswith('.*'):
            same = v.startswith(w[:-2]); 
            if (op == '==' and not same) or (op == '!=' and same): return False
            continue
        a, b = vkey(v), vkey(w)
        if op == '==' and a != b: return False
        if op == '!=' and a == b: return False
        if op == '>=' and a < b: return False
        if op == '<=' and a > b: return False
        if op == '<' and a >= b: return False
        if op == '>' and a <= b: return False
        if op == '~=':
            p = w.split('.')[:-1]
            if a < b or not v.startswith('.'.join(p)): return False
    return True
def marker_ok(mk):
    if not mk: return True
    if 'extra' in mk: return False
    env = {'python_version': '3.14', 'python_full_version': '3.14.2', 'sys_platform': 'emscripten', 'platform_system': 'Emscripten',
           'implementation_name': 'cpython', 'platform_python_implementation': 'CPython', 'os_name': 'posix', 'platform_machine': 'wasm32'}
    expr = mk
    for k, val in env.items(): expr = re.sub(r'\b' + k + r'\b', repr(val), expr)
    expr = re.sub(r"'(\d+(?:\.\d+)*)'\s*(<=|>=|<|>|==|!=)\s*'(\d+(?:\.\d+)*)'", lambda m: str(eval(f'{vkey(m.group(1))!r} {m.group(2)} {vkey(m.group(3))!r}')), expr)
    expr = expr.replace('"', "'")
    expr = re.sub(r"'(\d+(?:\.\d+)*)'\s*(<=|>=|<|>|==|!=)\s*'(\d+(?:\.\d+)*)'", lambda m: str(eval(f'{vkey(m.group(1))!r} {m.group(2)} {vkey(m.group(3))!r}')), expr)
    try: return bool(eval(expr, {}))
    except Exception: print('  marker?', mk); return False
done, lockdone, log = {}, set(), []
def lock_fetch(n):
    n = norm(n)
    if n in lockdone: return
    lockdone.add(n); e = LOCK[n]
    fn = f'{out}/pyodide/{e["file_name"]}'
    if not os.path.exists(fn): open(fn, 'wb').write(get(CDN + e['file_name']))
    assert hashlib.sha256(open(fn, 'rb').read()).hexdigest() == e['sha256']
    log.append(('lock', n, e['version'], e['file_name'], e['sha256']))
    for d in e['depends']: lock_fetch(d)
def resolve(req):
    m = re.match(r'\s*([A-Za-z0-9_.-]+)\s*(\[[^\]]*\])?\s*\(?([^;)]*)\)?\s*(?:;\s*(.*))?$', req)
    name, spec, mk = norm(m.group(1)), m.group(3).strip(), m.group(4)
    if not marker_ok(mk): return
    if name in LOCK and ok(LOCK[name]['version'], spec): lock_fetch(name); return
    if name in done: 
        if not ok(done[name], spec): print('  CONFLICT', name, done[name], spec)
        return
    d = json.loads(get(f'https://pypi.org/pypi/{name}/json'))
    cands = []
    for v, files in d['releases'].items():
        if not re.match(r'^\d+(\.\d+)*((a|b|rc)\d+)?$', v): continue
        if not pre and re.search(r'(a|b|rc)\d+$', v): continue
        w = [f for f in files if f['filename'].endswith('-none-any.whl') and 'py3' in f['filename'] and not f.get('yanked')]
        if w and ok(v, spec): cands.append((vkey(v), v, w[0]))
    if not cands: print('  NO WHEEL', name, spec); log.append(('missing', name, spec)); return
    _, v, f = max(cands); done[name] = v
    fn = f'{out}/wheels/{f["filename"]}'
    if not os.path.exists(fn): open(fn, 'wb').write(get(f['url']))
    assert hashlib.sha256(open(fn, 'rb').read()).hexdigest() == f['digests']['sha256']
    vd = json.loads(get(f'https://pypi.org/pypi/{name}/{v}/json'))
    rd = vd['info'].get('requires_dist') or []
    idx = {'info': {'name': name, 'version': v, 'requires_dist': rd}, 'releases': {v: [{'filename': f['filename'], 'url': base_url + '/wheels/' + f['filename'],
           'digests': {'sha256': f['digests']['sha256']}, 'packagetype': 'bdist_wheel', 'requires_python': f.get('requires_python'), 'yanked': False}]}}
    os.makedirs(f'{out}/pypi/{name}', exist_ok=True); json.dump(idx, open(f'{out}/pypi/{name}/index.json', 'w'))
    log.append(('pypi', name, v, f['filename'], f['digests']['sha256'])); print('pypi', name, v)
    for r in rd: resolve(r)
for r in reqs: resolve(r)
json.dump(log, open(f'{out}/mirror-log.json', 'w'), indent=0)
print('lock pkgs:', sorted(lockdone))
