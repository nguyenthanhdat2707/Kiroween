import json, sys, wave, glob, os
from vosk import Model, KaldiRecognizer, SetLogLevel
SetLogLevel(-1)
S = os.path.dirname(os.path.abspath(__file__))
skip = {'px','cm','mm','pixel','milimet','centimet','xentimet','x'}
g = [w for w in json.load(open(os.path.join(S, 'vocab.json'))) if w not in skip] + ['[unk]']
model = Model(sys.argv[1]); out = []
for f in sorted(glob.glob(os.path.join(S, sys.argv[2]))):
    w = wave.open(f, 'rb'); pcm = w.readframes(w.getnframes())
    rec = KaldiRecognizer(model, 16000, json.dumps(g, ensure_ascii=False)); rec.SetWords(True)
    rec.AcceptWaveform(pcm); rec.AcceptWaveform(b'\0' * 9600)
    out.append({'file': os.path.basename(f), 'text': json.loads(rec.FinalResult()).get('text', '')})
print(json.dumps(out, ensure_ascii=False))
