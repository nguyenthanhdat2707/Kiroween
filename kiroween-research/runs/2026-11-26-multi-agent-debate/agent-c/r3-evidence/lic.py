# Agent C V2 licence inventory (own code; reads files as data, runs inside run-isolated.sh). Output: licences.json
import os, re, json, glob
out = {}
def scan(root):
    c = {'OSL-3.0': 0, 'AFL-3.0': 0, 'MIT': 0, 'none': 0, 'php_files': 0}
    for d, _, fs in os.walk(root):
        for f in fs:
            if not f.endswith('.php'): continue
            c['php_files'] += 1
            h = open(os.path.join(d, f), errors='replace').read(2500)
            if 'Open Software License' in h: c['OSL-3.0'] += 1
            elif 'Academic Free License' in h: c['AFL-3.0'] += 1
            elif 'MIT' in h: c['MIT'] += 1
            else: c['none'] += 1
    return c
out['www/system'] = scan('www/system')
out['www/application'] = scan('www/application')
out['www_license_files'] = [p for p in glob.glob('www/**/*', recursive=True) if re.search(r'licen[cs]e', os.path.basename(p), re.I)]
m = re.search(r"define\('CI_VERSION', '([^']+)'\)", open('www/system/core/CodeIgniter.php').read())
out['CI_VERSION'] = m.group(1) if m else None
pk = {}
for p in sorted(glob.glob('pkgs/*/package.json')):
    j = json.load(open(p))
    lic_files = [os.path.basename(x) for x in glob.glob(os.path.dirname(p) + '/*') if re.search(r'licen[cs]e|copying|notice', os.path.basename(x), re.I)]
    pk[p.split('/')[1]] = {'name': j.get('name'), 'version': j.get('version'), 'license': j.get('license'),
                          'repository': (j.get('repository') or {}).get('url') if isinstance(j.get('repository'), dict) else j.get('repository'), 'licence_files': lic_files}
out['pkgs'] = pk
json.dump(out, open('licences.json', 'w'), indent=1)
print(json.dumps(out, indent=1))
