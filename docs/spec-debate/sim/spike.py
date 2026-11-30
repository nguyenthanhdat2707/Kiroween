import json, sys, time, wave, glob, os, resource
from vosk import Model, KaldiRecognizer, SetLogLevel
SetLogLevel(-1)
S = os.path.dirname(os.path.abspath(__file__))
model_dir = sys.argv[1]
phr = {}
for i, line in enumerate(open(os.path.join(S, 'phrases.txt')), 1):
    k, t = line.strip().split('|'); phr[i] = (k, t)
vocab = json.load(open(os.path.join(S, 'vocab.json')))
t0 = time.perf_counter(); model = Model(model_dir); load_s = time.perf_counter() - t0
rss0 = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
grammar = json.dumps(vocab + ['[unk]'], ensure_ascii=False)
for mode in ['grammar', 'free']:
    rows = []
    for f in sorted(glob.glob(os.path.join(S, 'wav', '*.wav'))):
        idx = int(os.path.basename(f)[:2]); kind, truth = phr[idx]
        w = wave.open(f, 'rb'); pcm = w.readframes(w.getnframes()); dur = w.getnframes() / 16000
        rec = KaldiRecognizer(model, 16000, grammar) if mode == 'grammar' else KaldiRecognizer(model, 16000)
        rec.SetWords(True)
        # stream in 100 ms chunks then 300 ms of silence, like a live mic
        step = 3200
        tproc = 0.0
        for o in range(0, len(pcm), step):
            a = time.perf_counter(); rec.AcceptWaveform(pcm[o:o+step]); tproc += time.perf_counter() - a
        a = time.perf_counter(); rec.AcceptWaveform(b'\0' * 9600); tproc += time.perf_counter() - a
        a = time.perf_counter(); res = json.loads(rec.FinalResult()); tfinal = time.perf_counter() - a
        rows.append((os.path.basename(f), kind, truth, res.get('text', ''), dur, tproc, tfinal))
    print(f'== {mode}  model load {load_s:.2f}s')
    rtf = sum(r[5] for r in rows) / sum(r[4] for r in rows)
    exact = sum(1 for r in rows if r[1] == 'cmd' and r[3] == r[2]); ncmd = sum(1 for r in rows if r[1] == 'cmd')
    print(f'RTF {rtf:.3f}  final-call latency p50 {sorted(r[6] for r in rows)[len(rows)//2]*1000:.1f} ms  exact cmd {exact}/{ncmd}')
    for r in rows: print(f'  {r[0]:28s} {"OK " if r[3]==r[2] else "   "} heard="{r[3]}"' + (f'  want="{r[2]}"' if r[3]!=r[2] else ''))
print('maxrss MB', resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024)
