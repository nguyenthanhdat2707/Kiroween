import json, sys, wave, glob, os
from vosk import Model, KaldiRecognizer, SetLogLevel
SetLogLevel(-1)
S = os.path.dirname(os.path.abspath(__file__))
vocab = [w for w in json.load(open(os.path.join(S, 'vocab.json'))) if w not in ('px','cm','mm','pixel','milimet','centimet','xentimet','x')]
model = Model(sys.argv[1])
for mode in ['words', 'phrases']:
    if mode == 'words': g = vocab + ['[unk]']
    else:
        # phrase grammar: only whole command phrases + [unk]
        g = ['hình tròn','hình vuông','hình chữ nhật','đường thẳng','màu đỏ','màu xanh dương','hoàn tác','làm lại','hủy','chốt','giữ','thả','[unk]']
    print('==', mode)
    for f in sorted(glob.glob(os.path.join(S, 'wav', '*-vi.wav'))):
        w = wave.open(f, 'rb'); pcm = w.readframes(w.getnframes())
        rec = KaldiRecognizer(model, 16000, json.dumps(g, ensure_ascii=False)); rec.SetWords(True)
        rec.AcceptWaveform(pcm); rec.AcceptWaveform(b'\0' * 9600)
        r = json.loads(rec.FinalResult())
        ws = ' '.join(f"{x['word']}:{x['conf']:.2f}" for x in r.get('result', []))
        print(f"  {os.path.basename(f)[:9]:10s} {ws}")
