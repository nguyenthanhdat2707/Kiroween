# Build results.csv + copy small evidence. Run from RUN root: python3 -I w1/tools/build_results.py
import csv, json, os, shutil
S = 'scratch/w1'; E = 'w1/evidence'
meta = json.load(open(f'{S}/quarantine/inv/meta-flash.json')); html = json.load(open(f'{S}/quarantine/inv/meta-html.json'))
hn = {s['name'] for p in html['projects'] for s in p['simulations']}
swf = json.load(open(f'{S}/quarantine/swfinfo.json')); tri = json.load(open(f'{S}/work/triage.json'))
succ = json.load(open('w1/tools/successors.json'))
# Step 2 verdicts (visual review of before/after screenshots; see report.md). run = run dir holding the verdict screenshot.
func = {
 'equation-grapher': [('EG1', 'pass', 'out-func'), ('EG2', 'pass', 'out-func'), ('EG3', 'pass', 'out-func')],
 'estimation': [('ES1', 'pass', 'out-func'), ('ES2', 'pass', 'out-func3'), ('ES3', 'pass', 'out-func4')],
 'lunar-lander': [('LL1', 'pass', 'out-func'), ('LL2', 'pass', 'out-func'), ('LL3', 'pass', 'out-func')],
 'mass-spring-lab': [('MS1', 'pass', 'out-func'), ('MS2', 'pass', 'out-func'), ('MS3', 'pass', 'out-func')],
 'normal-modes': [('NM1', 'pass', 'out-func'), ('NM2', 'pass', 'out-func'), ('NM3', 'pass', 'out-func2')],
 'radiating-charge': [('RC1', 'pass', 'out-func'), ('RC2', 'pass', 'out-func'), ('RC3', 'pass', 'out-func2')],
 'resonance': [('RS1', 'pass', 'out-func'), ('RS2', 'pass', 'out-func'), ('RS3', 'pass', 'out-func')],
 'stern-gerlach': [('SG1', 'pass', 'out-func'), ('SG2', 'pass', 'out-func'), ('SG3', 'pass', 'out-func')]}
harness_retries = {'estimation': 'ES2,ES3 harness-fail in out-func; re-run out-func3/out-func4 (Deviation 1-3)',
                   'normal-modes': 'NM3 harness-fail in out-func; re-run out-func2 (Deviation 1)',
                   'radiating-charge': 'RC3 harness-fail in out-func; re-run out-func2 (Deviation 1)'}
curator_min = {'equation-grapher': 2.5, 'lunar-lander': 2.5, 'mass-spring-lab': 2.5, 'resonance': 2.5, 'stern-gerlach': 2.5,
               'normal-modes': 3.5, 'radiating-charge': 3.5, 'estimation': 7}
os.makedirs(f'{E}/triage-t20', exist_ok=True); os.makedirs(f'{E}/func', exist_ok=True); os.makedirs(f'{E}/phet-ref', exist_ok=True)
rows = []
for p in meta['projects']:
    for s in p['simulations']:
        n = s['name']; en = s['localizedSimulations']['en']; i = swf[n]; t = tri[n]
        if n in succ: st, url, note = succ[n]
        else: st, url, note = ('yes', f'https://phet.colorado.edu/en/simulations/{n}', 'same name in PhET HTML5 metadata') if n in hn else ('no', '', '')
        f = func.get(n)
        rows.append({'sim': n, 'project': p['name'], 'title': en['title'], 'legacy_type': 'flash-swf',
            'swf_url': f"https://phet.colorado.edu/sims/{p['name']}/{n}.swf", 'wrapper_url': f"https://phet.colorado.edu/sims/{p['name']}/{n}_en.html",
            'phet_screenshot_url': f"https://phet.colorado.edu/sims/{p['name']}/{n}-600.png",
            'html5_successor': st, 'html5_url': url, 'successor_note': note,
            'owner_served_working': 'yes-html5' if st == 'yes' else ('partial-html5' if st == 'partial' else 'no'),
            'wrapper_has_ruffle': i['wrapper_mentions_ruffle'], 'isCheerpj': en.get('isCheerpj'),
            'license_urls': ' '.join(s['licenseUrls']),
            'swf_bytes': i['bytes'], 'swf_version': i['swf_version'], 'as_version': i['as_version'], 'stage': f"{int(i['stage'][0])}x{int(i['stage'][1])}",
            'flashvars_bytes': i['flashvars_bytes'],
            'load_ok': t['load_ok'], 'load_ms': t['load_ms'], 'ruffle_meta_swfVersion': t['meta_swfVersion'], 'ruffle_meta_as3': t['meta_as3'],
            'console_errors': t['console_errors'], 'js_exceptions': t['exceptions'], 'ruffle_warn_total': t['warn_total'], 'ruffle_warn_distinct': t['warn_distinct'],
            'ruffle_stub_distinct': t['stub_distinct'], 'stack_underflow_warns': next((int(x.split('x ')[0]) for x in t['warn_texts'] if 'Stack underflow' in x), 0),
            'nonbg_frac_t15': t['nonbg_t15'], 'nonbg_frac_t20': t['nonbg_t20'], 'nonblank_t15': (t['nonbg_t15'] or 0) > 0.03,
            'first_nonblank_ms': t['first_nonblank_ms'], 'offhost_requests': t['offhost_n'],
            'func_tested': bool(f), 'func_tasks_pass': (sum(v == 'pass' for _, v, _ in f) if f else ''), 'func_tasks_total': (len(f) if f else ''),
            'func_all_pass': (all(v == 'pass' for _, v, _ in f) if f else ''), 'func_harness_retries': harness_retries.get(n, ''),
            'curator_minutes_est': curator_min.get(n, ''),
            'residue_A_no_successor_not_served': st == 'no', 'residue_A_incl_partial': st in ('no', 'partial'),
            'residue_B_fails_core_task_in_ruffle': (not all(v == 'pass' for _, v, _ in f)) if f else 'untested'})
        shutil.copy(f'{S}/work/out-triage/{n}/t20.png', f'{E}/triage-t20/{n}-t20.png')
        shutil.copy(f'{S}/quarantine/swf/{n}/{n}-600.png', f'{E}/phet-ref/{n}-600.png')
        if f:
            for tid, _, run in f:
                for ba in ('before', 'after'):
                    shutil.copy(f'{S}/work/{run}/{n}/{tid}-{ba}.png', f'{E}/func/{n}-{tid}-{ba}.png')
with open('w1/results.csv', 'w', newline='') as fh:
    w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
for src, dst in [(f'{S}/work/triage.json', 'triage.json'), (f'{S}/quarantine/swfinfo.json', 'swfinfo.json'), (f'{S}/quarantine/fetch.log', 'fetch.log'),
                 (f'{S}/quarantine/SHA256SUMS-swf', 'SHA256SUMS-swf'), (f'{S}/quarantine/inv/java-inventory.csv', 'java-inventory.csv'),
                 (f'{S}/quarantine/inv/flash-list.txt', 'flash-list.txt'), (f'{S}/work/out-pilot/equation-grapher/run.json', 'pilot-equation-grapher-run.json'),
                 (f'{S}/work/player.html', 'harness-player.html'), (f'{S}/work/triage.mjs', 'harness-triage.mjs'), (f'{S}/work/func.mjs', 'harness-func.mjs'),
                 (f'{S}/work/cdp.mjs', 'harness-cdp.mjs'), (f'{S}/work/run-triage.sh', 'harness-run-triage.sh'),
                 (f'{S}/work/func-spec.json', 'func-spec.json'), (f'{S}/work/func-spec2.json', 'func-spec2.json'), (f'{S}/work/func-spec3.json', 'func-spec3.json'), (f'{S}/work/func-spec4.json', 'func-spec4.json'),
                 ('scratch/quarantine/gate/gate.png', 'gate-virtual-time.png'), (f'{S}/work/out-pilot/equation-grapher/t20.png', 'pilot-realtime-t20.png')]:
    shutil.copy(src, f'{E}/{dst}')
print(len(rows), 'rows')
