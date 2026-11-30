# E4 minimal Flask + SQLAlchemy + SQLite app (W3 test instrument)
import sys, time
from flask import Flask, request
from sqlalchemy import create_engine, text
eng = create_engine('sqlite:////tmp/e4.db')
with eng.begin() as c:
    c.execute(text('CREATE TABLE gene (id INTEGER PRIMARY KEY, name TEXT, cluster INTEGER, score REAL)'))
    c.execute(text('CREATE TABLE cluster (id INTEGER PRIMARY KEY, label TEXT)'))
    c.execute(text('INSERT INTO gene (name, cluster, score) VALUES (:n, :c, :s)'),
              [{'n': 'sll%04d' % i, 'c': i % 10, 's': (i % 97) / 97.0} for i in range(1, 1001)])
    c.execute(text('INSERT INTO cluster VALUES (:i, :l)'), [{'i': i, 'l': 'C%d' % i} for i in range(10)])
app = Flask(__name__)
@app.route('/gene')
def gene():
    with eng.connect() as c:
        n = c.execute(text('SELECT COUNT(*) FROM gene')).scalar()
        top = c.execute(text('SELECT name, score FROM gene WHERE name LIKE :p ORDER BY score DESC, name LIMIT 3'), {'p': request.args['p'] + '%'}).all()
        grp = c.execute(text('SELECT c.label, COUNT(g.id) FROM cluster c JOIN gene g ON g.cluster = c.id GROUP BY c.label ORDER BY c.label LIMIT 3')).all()
        sv = c.execute(text('SELECT sqlite_version()')).scalar()
    return ('<html><body><h1>Python %s / SQLite %s</h1><p>uri=%s</p><p id=q1>count=%d</p><ul id=q2>%s</ul><ul id=q3>%s</ul></body></html>'
            % (sys.version.split()[0], sv, request.full_path, n, ''.join('<li>%s %s</li>' % (r[0], round(r[1], 3)) for r in top),
               ''.join('<li>%s=%d</li>' % (r[0], r[1]) for r in grp)))
t = time.perf_counter(); resp = app.test_client().get('/gene?p=sll00'); req_ms = (time.perf_counter() - t) * 1000
import flask, sqlalchemy, werkzeug
RESULT = {'status': resp.status_code, 'html': resp.get_data(as_text=True), 'req_ms': round(req_ms, 1), 'sys_version': sys.version,
          'flask': flask.__version__ if hasattr(flask, '__version__') else None, 'sqlalchemy': sqlalchemy.__version__, 'werkzeug': werkzeug.__version__ if hasattr(werkzeug,'__version__') else None}
