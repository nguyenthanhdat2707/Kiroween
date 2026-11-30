# E5 evaluator (W3 own code, host). Parses app responses and oracle KEY=VALUE files as DATA only
# (json + regex). No eval/exec/import of fetched content.  usage: evaluate.py <results_dir> <run> <oracle.txt> <oracle-sup.txt>
import json, re, sys, html
R, run, ofile, sfile = sys.argv[1:5]
O = {}
for f in (ofile, sfile):
    for l in open(f):
        if '=' in l: k, v = l.rstrip('\n').split('=', 1); O[k] = v
def req(i):
    return json.loads(open(f'{R}/{run}-req-{i}.json').readline())
def js(i):
    return json.loads(req(i)['body'])
out = []
def check(i, ok, observed, expected):
    out.append({'id': i, 'pass': bool(ok), 'observed': observed, 'expected': expected})
r = req('1'); b = r['body']
check('1', r['status'] == 200 and '<title>' in b and 'Synergy</title>' in b and 'Welcome to <span class="italic">Syn</span>ergy' in b,
      {'status': r['status'], 'title': re.search(r'<title>(.*?)</title>', b, re.S).group(1).strip() if '<title>' in b else None}, 'status 200, title ...Synergy, home_view heading')
r = req('2'); b = r['body']
n2 = len(re.findall(r'<a href="[^"]*/motif/details/', b))
check('2', r['status'] == 200 and f'<td>{O["G1_ORF"]}</td>' in b and O['PROM40'] in b and n2 == int(O['N2']),
      {'status': r['status'], 'orf_cell': f'<td>{O["G1_ORF"]}</td>' in b, 'prom40': O['PROM40'] in b, 'motif_rows': n2,
       'refseq_cell_empty': '<td></td>' in b}, {'orf': O['G1_ORF'], 'motif_rows': int(O['N2']), 'refseq/definition': 'empty in DB'})
r = req('3'); b = r['body']
check('3', r['status'] == 200 and f'Details for {O["G2_REFSEQ"]}' in b and f'<td>{O["G2_ORF"]}</td>' in b,
      {'status': r['status'], 'details_for': f'Details for {O["G2_REFSEQ"]}' in b, 'orf_cell': f'<td>{O["G2_ORF"]}</td>' in b}, {'refseq': O['G2_REFSEQ'], 'orf': O['G2_ORF']})
r = req('4'); b = r['body']
n4 = len(re.findall(r'<input type="hidden" value=', b)); u4 = re.search(r'(\d+) unique genes found', b)
check('4', r['status'] == 200 and n4 == int(O['N4']) and u4 and int(u4.group(1)) == int(O['U4']),
      {'status': r['status'], 'rows': n4, 'unique': int(u4.group(1)) if u4 else None}, {'rows': int(O['N4']), 'unique': int(O['U4'])})
d = js('5')
check('5', d['iTotalRecords'] == int(O['T5']) and int(d['iTotalDisplayRecords']) == int(O['F5']) and len(d['aaData']) == min(10, int(O['F5'])),
      {'iTotalRecords': d['iTotalRecords'], 'iTotalDisplayRecords': d['iTotalDisplayRecords'], 'rows': len(d['aaData'])}, {'T5': int(O['T5']), 'F5': int(O['F5']), 'rows': min(10, int(O['F5']))})
r = req('6'); b = r['body']
orfs = re.findall(r'gene/details/([^"]+)">', b)
check('6', r['status'] == 200 and sorted(orfs) == sorted([O['G1_ORF'], O['G2_ORF']]), {'status': r['status'], 'basket_orfs': orfs}, sorted([O['G1_ORF'], O['G2_ORF']]))
k7 = req('7a')['body'].strip(); r = req('7'); b = r['body']
m = re.search(r'var network_data = (\{.*?\});\s*\n', b, re.S); net = json.loads(m.group(1)) if m else {'nodes': [], 'edges': []}
check('7', r['status'] == 200 and k7 == O['K7'] and len(net['nodes']) == int(O['NODES7']) and len(net['edges']) == int(O['E7']),
      {'load_list': k7, 'nodes': len(net['nodes']), 'edges': len(net['edges'])}, {'K7': O['K7'], 'nodes': int(O['NODES7']), 'edges': int(O['E7'])})
d = js('8'); check('8', len(d['nodes']) == int(O['N8']), {'nodes': len(d['nodes'])}, {'N8': int(O['N8'])})
d = js('9'); t9 = int(O['T9'])
check('9', int(d['iTotalRecords']) == t9 and int(d['iTotalDisplayRecords']) == t9 and len(d['aaData']) == min(10, t9),
      {'iTotalRecords': d['iTotalRecords'], 'iTotalDisplayRecords': d['iTotalDisplayRecords'], 'rows': len(d['aaData'])}, {'T9': t9})
d = js('10'); s10 = int(O['S10'])
obs10 = {'annot': len(d['annot']), 'series': len(d['data']), 'points': len(d['data'][0]['data']) if d['data'] else 0, 'label': d['data'][0]['label'] if d['data'] else None}
ok10 = len(d['annot']) == int(O['A10']) and (obs10['points'] == s10) and (s10 == 0 or obs10['label'] == O['G1_ORF'])
check('10', ok10, obs10, {'A10': int(O['A10']), 'S10': s10, 'label': O['G1_ORF'] if s10 else '(no series expected)'})
sup = []
d = js('8b'); sup.append({'id': '8b', 'pass': len(d['nodes']) == int(O['N8b']), 'observed': len(d['nodes']), 'expected': int(O['N8b'])})
d = js('10b'); p = d['data'][0]['data'] if d['data'] else []
first = p[0][1] if p else None
sup.append({'id': '10b', 'pass': len(p) == int(O['S10b']) and d['data'][0]['label'] == O['G3_ORF'] and first is not None and abs(first - float(O['EXP10b_FIRST'])) < 1e-6,
            'observed': {'points': len(p), 'label': d['data'][0]['label'] if d['data'] else None, 'first_exp': first}, 'expected': {'S10b': int(O['S10b']), 'label': O['G3_ORF'], 'first_exp': float(O['EXP10b_FIRST'])}})
print(json.dumps({'run': run, 'score': sum(x['pass'] for x in out), 'of': len(out), 'scored': out, 'supplementary': sup}, indent=1))
