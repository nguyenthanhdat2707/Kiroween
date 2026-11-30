# Agent C V2 (own code, runs inside run-isolated.sh): sum on-disk sizes of every "GET <path> ... 200" in a srv.log.
# Same method as E5 download-bytes.json. usage: bytes.py results/<run>.srv.log
import re, sys, os, json, urllib.parse
tot = 0; n = 0; cat = {}
for l in open(sys.argv[1], errors='replace'):
    m = re.search(r'"GET (\S+) HTTP/[\d.]+" 200', l)
    if not m: continue
    p = urllib.parse.urlsplit(m.group(1)).path.lstrip('/')
    p = urllib.parse.unquote(p)
    if not os.path.isfile(p): continue
    s = os.path.getsize(p); tot += s; n += 1
    k = 'db' if p.startswith('db/') else 'wasm' if p.endswith('.wasm') else 'www' if p.startswith('www/') else 'js_other'
    cat[k] = cat.get(k, 0) + s
print(json.dumps({'log': sys.argv[1], 'http_get_200': n, 'total_bytes': tot, 'by_category': cat}))
