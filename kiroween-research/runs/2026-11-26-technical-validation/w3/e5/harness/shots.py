# E5 (W3 own code, runs INSIDE run-isolated.sh): write each response body of a run to shots/<id>.html|.json,
# serve e5run over 127.0.0.1:8765 (assets resolve via base_url http://127.0.0.1:8765/www/), screenshot each with Chromium.
import json, os, subprocess, sys, time, glob
run = sys.argv[1]
os.makedirs('shots', exist_ok=True)
ids = []
for p in sorted(glob.glob(f'results/{run}-req-*.json')):
    d = json.loads(open(p).readline()); i = d['id']
    body = d['body'] or ''
    ext = 'json' if body.lstrip().startswith(('{', '[')) or body.strip().isdigit() or body == '' else 'html'
    if ext == 'json':
        body = '<!doctype html><meta charset=utf-8><pre style="white-space:pre-wrap;font:11px monospace">' + body.replace('&', '&amp;').replace('<', '&lt;')[:20000] + '</pre>'
        open(f'shots/{i}.raw.json', 'w').write(d['body'] or '')
    open(f'shots/{i}.html', 'w').write(body)
    ids.append(i)
srv = subprocess.Popen(['python3', '-I', 'harness/srv.py', '8765'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
for i in ids:
    subprocess.run(['timeout', '40', 'chromium', '--headless=new', '--no-sandbox', '--disable-gpu', '--user-data-dir=/tmp/h/chrome', '--no-first-run',
                    '--window-size=1100,900', '--virtual-time-budget=4000', f'--screenshot=shots/{i}.png', f'http://127.0.0.1:8765/shots/{i}.html'],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(i, os.path.getsize(f'shots/{i}.png') if os.path.exists(f'shots/{i}.png') else 'NO_PNG')
srv.terminate()
