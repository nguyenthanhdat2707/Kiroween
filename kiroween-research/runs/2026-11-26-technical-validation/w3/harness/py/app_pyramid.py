# E4 minimal Pyramid + SQLAlchemy + SQLite app (W3 test instrument; NTS-like stack)
import sys, time, os, site, tarfile, io
os.environ.setdefault('PURE_PYTHON', '1')  # zope.interface: no Wasm C-ext, use its pure-Python fallback
with tarfile.open('/tmp/zi.tar.gz') as tf:  # harness workaround: no zope.interface wheel for Pyodide
    sp = site.getsitepackages()[0]
    for m in tf.getmembers():
        parts = m.name.split('/')
        if len(parts) > 3 and parts[1] == 'src' and parts[2] == 'zope' and m.isfile() and m.name.endswith('.py'):
            dst = os.path.join(sp, *parts[2:]); os.makedirs(os.path.dirname(dst), exist_ok=True)
            open(dst, 'wb').write(tf.extractfile(m).read())
from pyramid.config import Configurator
from pyramid.response import Response
from webob import Request
from sqlalchemy import create_engine, text
eng = create_engine('sqlite:////tmp/e4p.db')
with eng.begin() as c:
    c.execute(text('CREATE TABLE gene (id INTEGER PRIMARY KEY, name TEXT, cluster INTEGER, score REAL)'))
    c.execute(text('CREATE TABLE cluster (id INTEGER PRIMARY KEY, label TEXT)'))
    c.execute(text('INSERT INTO gene (name, cluster, score) VALUES (:n, :c, :s)'),
              [{'n': 'sll%04d' % i, 'c': i % 10, 's': (i % 97) / 97.0} for i in range(1, 1001)])
    c.execute(text('INSERT INTO cluster VALUES (:i, :l)'), [{'i': i, 'l': 'C%d' % i} for i in range(10)])
def gene(request):
    with eng.connect() as c:
        n = c.execute(text('SELECT COUNT(*) FROM gene')).scalar()
        top = c.execute(text('SELECT name, score FROM gene WHERE name LIKE :p ORDER BY score DESC, name LIMIT 3'), {'p': request.params['p'] + '%'}).all()
        grp = c.execute(text('SELECT c.label, COUNT(g.id) FROM cluster c JOIN gene g ON g.cluster = c.id GROUP BY c.label ORDER BY c.label LIMIT 3')).all()
    return Response('<html><body><h1>Python %s / Pyramid</h1><p>uri=%s</p><p id=q1>count=%d</p><ul id=q2>%s</ul><ul id=q3>%s</ul></body></html>'
            % (sys.version.split()[0], request.path_qs, n, ''.join('<li>%s %s</li>' % (r[0], round(r[1], 3)) for r in top),
               ''.join('<li>%s=%d</li>' % (r[0], r[1]) for r in grp)))
with Configurator() as config:
    config.add_route('gene', '/gene'); config.add_view(gene, route_name='gene')
    app = config.make_wsgi_app()
t = time.perf_counter(); resp = Request.blank('/gene?p=sll00').get_response(app); req_ms = (time.perf_counter() - t) * 1000
import importlib.metadata as md, zope.interface
RESULT = {'status': resp.status_int, 'html': resp.text, 'req_ms': round(req_ms, 1), 'sys_version': sys.version,
          'pyramid': md.version('pyramid'), 'sqlalchemy': md.version('sqlalchemy'), 'zope_interface_c': hasattr(zope.interface, '_zope_interface_coptimizations')}
