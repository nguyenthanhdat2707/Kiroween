import json, os, re, sys
from collections import Counter
sys.path.insert(0, os.path.dirname(__file__)); from pngstat import stats, diff
out, info = sys.argv[1], json.load(open(sys.argv[2])); res = {}
def norm(t):
    t = re.sub(r'%c', '', t); t = re.sub(r'\s*(color|background|font-style|font-weight):[^ ]*.*$', '', t)
    t = re.sub(r'0x[0-9a-f]+', '0x?', t); return t.strip()[:160]
for sim, inf in info.items():
    r = json.load(open(f'{out}/{sim}/run.json')); bg = inf['bgcolor_tag']
    ev = {m.split(' ')[0]: (t, m) for t, m in r['harness']}
    meta = json.loads(ev['META'][1][5:]) if 'META' in ev else {}
    warns = Counter(); errs = Counter(); stubs = Counter(); other_err = Counter()
    for c in r['console']:
        tx = norm(c['text'])
        if 'WARN' in c['text'][:12]: warns[tx] += 1
        if 'stub' in tx.lower(): stubs[tx] += 1
        if 'ERROR' in c['text'][:12] or c['type'] in ('error', 'log.error'):
            (other_err if ('GL Driver' in tx or 'favicon' in tx or 'AudioContext' in tx) else errs)[tx] += 1
    shots = {s['k']: s for s in r['shots'] if 'f' in s}; st = {}
    for k in sorted(shots):
        st[k] = stats(f"{out}/{sim}/t{k:02d}.png", bg)
    first = next((shots[k]['ts'] for k in sorted(st) if st[k]['nonbg_frac'] > 0.03 and not (st[k]['nonbg_frac'] == 1.0 and st[k]['colors16'] == 1)), None)
    anim = diff(f"{out}/{sim}/t15.png", f"{out}/{sim}/t20.png") if 15 in shots and 20 in shots else None
    offhost = [n for n in r['network'] if 'url' in n and not n['url'].startswith(('http://127.0.0.1', 'data:', 'blob:', 'about:'))]
    res[sim] = dict(load_ok='LOAD_OK' in ev, load_ms=ev.get('LOAD_OK', [None])[0], meta_swfVersion=meta.get('swfVersion'), meta_as3=meta.get('isActionScript3'),
        exceptions=len(r['exceptions']), console_errors=sum(errs.values()), console_error_texts=list(errs)[:8], warn_total=sum(warns.values()), warn_distinct=len(warns),
        warn_texts=[f'{n}x {t}' for t, n in warns.most_common(12)], stub_distinct=len(stubs), stub_texts=list(stubs),
        nonbg_t15=st.get(15, {}).get('nonbg_frac'), nonbg_t20=st.get(20, {}).get('nonbg_frac'), colors_t20=st.get(20, {}).get('colors16'),
        first_nonblank_ms=first, change_t15_t20=anim, offhost_requests=offhost[:10], offhost_n=len(offhost),
        net_related_warns=[t for t in warns if re.search(r'network|navigat|url|fetch|loadvars|xml|socket|sendAndLoad|getURL', t, re.I)])
json.dump(res, sys.stdout, indent=1)
