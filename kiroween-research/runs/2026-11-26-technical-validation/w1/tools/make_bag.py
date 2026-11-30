# Write BagIt 1.0 tag files for an existing <bag>/data payload (plain stdlib).
import hashlib, os, sys, datetime
bag = sys.argv[1]; data = os.path.join(bag, 'data'); lines = []; total = 0; n = 0
for root, _, files in os.walk(data):
    for f in sorted(files):
        p = os.path.join(root, f); rel = os.path.relpath(p, bag).replace(os.sep, '/')
        h = hashlib.sha256(open(p, 'rb').read()).hexdigest(); lines.append((rel, f'{h}  {rel}'))
        total += os.path.getsize(p); n += 1
open(os.path.join(bag, 'manifest-sha256.txt'), 'w').write('\n'.join(l for _, l in sorted(lines)) + '\n')
open(os.path.join(bag, 'bagit.txt'), 'w').write('BagIt-Version: 1.0\nTag-File-Character-Encoding: UTF-8\n')
open(os.path.join(bag, 'bag-info.txt'), 'w').write(
    'Source-Organization: PhET Interactive Simulations, University of Colorado Boulder (content); Ruffle project (runtime)\n'
    'External-Description: Three legacy PhET Flash simulations (equation-grapher, stern-gerlach, resonance) with pinned Ruffle 0.8.0, a minimal offline harness and oracle tasks. Start with data/RESTORE.md.\n'
    f'Bagging-Date: {datetime.date.today().isoformat()}\nPayload-Oxum: {total}.{n}\n')
tl = [f"{hashlib.sha256(open(os.path.join(bag, f), 'rb').read()).hexdigest()}  {f}" for f in ('bagit.txt', 'bag-info.txt', 'manifest-sha256.txt')]
open(os.path.join(bag, 'tagmanifest-sha256.txt'), 'w').write('\n'.join(tl) + '\n')
print('files', n, 'bytes', total)
