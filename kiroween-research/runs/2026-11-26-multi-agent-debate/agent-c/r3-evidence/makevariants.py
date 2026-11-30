# Agent C V2 (own code, runs inside run-isolated.sh). Builds V1-V3 from db/synergy.db (opened read-only),
# never writes synergy.db. Records sizes, integrity, row counts, dbstat per object. Output: variants.json
import sqlite3, os, json, time
SRC = 'db/synergy.db'
TABLES = ['ci_sessions','corr','experiment','experiment_sample','gene','genelist','genelist_gene','go','go_gene',
          'motif','operon','operon_gene','promoter','promoter_motif','sample','sample_gene']
R_IDX = ['idx_corr_gene1_id','idx_sample_gene_sample_id','idx_experiment_sample_sample_id',
         'idx_experiment_sample_experiment_id','idx_operon_gene_operon_id']   # pre-registered rule R-idx
def ro(p): return sqlite3.connect(f'file:{p}?mode=ro', uri=True)
def info(p):
    c = ro(p)
    r = {'bytes': os.path.getsize(p),
         'page_size': c.execute('pragma page_size').fetchone()[0],
         'page_count': c.execute('pragma page_count').fetchone()[0],
         'freelist_count': c.execute('pragma freelist_count').fetchone()[0],
         'integrity': c.execute('pragma integrity_check').fetchone()[0],
         'rows': {t: c.execute(f'select count(*) from "{t}"').fetchone()[0] for t in TABLES},
         'indexes': [x[0] for x in c.execute("select name from sqlite_master where type='index' order by name")],
         'views': [x[0] for x in c.execute("select name from sqlite_master where type='view' order by name")]}
    try:
        r['dbstat_top'] = [list(x) for x in c.execute('select name, sum(pgsize) s from dbstat group by name order by s desc limit 25')]
    except Exception as e:
        r['dbstat_top'] = 'unavailable: ' + str(e)
    c.close(); return r
out = {'V0': info(SRC)}
t = time.time(); c = ro(SRC); c.execute("vacuum into 'db/v1.db'"); c.close(); out['V1_build_s'] = round(time.time() - t, 1)
out['V1'] = info('db/v1.db')
# V2: work copy via VACUUM INTO, drop R-idx, VACUUM INTO final
c = ro(SRC); c.execute("vacuum into 'db/work-v2.db'"); c.close()
c = sqlite3.connect('db/work-v2.db')
for i in R_IDX: c.execute(f'drop index "{i}"')
c.commit(); c.execute("vacuum into 'db/v2.db'"); c.close()
out['V2'] = info('db/v2.db'); out['V2_dropped'] = R_IDX
# V3: drop every non-unique secondary index (keep sqlite_autoindex_*)
c = ro(SRC); c.execute("vacuum into 'db/work-v3.db'"); c.close()
c = sqlite3.connect('db/work-v3.db')
drop3 = [x[0] for x in c.execute("select name from sqlite_master where type='index' and name not like 'sqlite_autoindex%'")]
for i in drop3: c.execute(f'drop index "{i}"')
c.commit(); c.execute("vacuum into 'db/v3.db'"); c.close()
out['V3'] = info('db/v3.db'); out['V3_dropped'] = drop3
out['sqlite_version'] = sqlite3.sqlite_version
json.dump(out, open('variants.json', 'w'), indent=1)
print(json.dumps({k: (v['bytes'], v['integrity'], v['freelist_count']) if isinstance(v, dict) and 'bytes' in v else v for k, v in out.items() if k != 'V2_dropped' and k != 'V3_dropped'}))
