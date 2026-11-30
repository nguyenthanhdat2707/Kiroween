# W3 driver (own code, runs INSIDE run-isolated.sh): start server, open URL in headless chromium,
# wait for results/<name>.json to contain a line with "final":true, sample chromium RSS/VmHWM.
import subprocess, sys, time, os, json, glob
name, url, timeout = sys.argv[1], sys.argv[2], float(sys.argv[3])
res = f'results/{name}.json'
if os.path.exists(res): os.remove(res)
srv = subprocess.Popen(['python3','-I','harness/srv.py','8765'], stdout=open(f'results/{name}.srv.log','w'), stderr=subprocess.STDOUT)
time.sleep(0.8)
t0 = time.time()
ch = subprocess.Popen(['chromium','--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage',
   '--user-data-dir=/tmp/h/chrome','--no-first-run','--enable-precise-memory-info','--js-flags=--expose-gc',
   '--enable-logging=stderr','--v=0', url], stdout=subprocess.DEVNULL, stderr=open(f'results/{name}.chrome.log','w'))
peak_rss = 0; peak_hwm_sum = 0; done = False
def chrome_pids():
    out=[]
    for p in glob.glob('/proc/[0-9]*/cmdline'):
        try:
            c=open(p,'rb').read()
            if b'chromium' in c or b'chrome' in c.split(b'\0')[0]: out.append(p.split('/')[2])
        except Exception: pass
    return out
while time.time()-t0 < timeout:
    rss=0; hwm=0
    for pid in chrome_pids():
        try:
            for l in open(f'/proc/{pid}/status'):
                if l.startswith('VmRSS:'): rss+=int(l.split()[1])
                if l.startswith('VmHWM:'): hwm+=int(l.split()[1])
        except Exception: pass
    peak_rss=max(peak_rss,rss); peak_hwm_sum=max(peak_hwm_sum,hwm)
    if os.path.exists(res) and b'"final":true' in open(res,'rb').read(): done=True; break
    time.sleep(0.5)
wall=time.time()-t0
ch.terminate(); 
try: ch.wait(5)
except Exception: ch.kill()
srv.terminate()
ver = subprocess.run(['chromium','--version'],capture_output=True,text=True).stdout.strip()
with open(res,'a') as f: f.write(json.dumps({'driver':True,'done':done,'wall_s':round(wall,2),'peak_chrome_rss_sum_kb':peak_rss,'peak_chrome_vmhwm_sum_kb':peak_hwm_sum,'chromium':ver})+'\n')
print(open(res).read())
