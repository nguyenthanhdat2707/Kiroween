"""Build browser test inputs from Hillenbrand: per speaker a calibration WAV (first-half nuclei) and a fake-mic WAV
(second-half nuclei separated by 300 ms silence, cycle repeated), plus a JS-vs-Python parity reference.
Usage: .venv/bin/python make_testkit.py m01 w16 ...
"""
import sys, os, json, wave
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import offline as O
VOW = ["iy", "ah", "uw", "er"]
OUT = os.path.join(O.HERE, "testkit"); os.makedirs(OUT, exist_ok=True)

def wr(p, x):
    w = wave.open(p, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(O.SR)
    w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()

D = O.load(VOW, "mfcc")
for spk in sys.argv[1:]:
    d = D[spk]; cal, seg_cal, test, seg_test = [], [], [], []
    gap = np.zeros(int(0.3 * O.SR)); lead = np.zeros(int(1.0 * O.SR)); pos_c = 0; pos_t = len(lead); test.append(lead)  # v2: 1 s lead silence makes cycle alignment unique
    for vi, v in enumerate(VOW):
        x, (t0, t1) = d[v]; a, b = int(t0 * O.SR / 1000), int(t1 * O.SR / 1000); m = (a + b) // 2
        c = np.concatenate([gap, x[a:m]]); cal.append(c); seg_cal.append([vi, (pos_c + len(gap)) / O.SR * 1000, (pos_c + len(c)) / O.SR * 1000]); pos_c += len(c)
        tt = np.concatenate([gap, x[m:b]]); test.append(tt); seg_test.append([vi, (pos_t + len(gap)) / O.SR * 1000, (pos_t + len(tt)) / O.SR * 1000]); pos_t += len(tt)
    cyc = np.concatenate(test)
    wr(os.path.join(OUT, f"{spk}_cal.wav"), np.concatenate(cal))
    wr(os.path.join(OUT, f"{spk}_mic.wav"), np.tile(cyc, 6))
    json.dump({"spk": spk, "vowels": VOW, "cal_segments": seg_cal, "test_segments": seg_test, "cycle_ms": len(cyc) / O.SR * 1000},
              open(os.path.join(OUT, f"{spk}.json"), "w"))
# parity reference: python MFCC of one cal file
x = O.read_wav(os.path.join(OUT, f"{sys.argv[1]}_cal.wav"))
json.dump(O.mfcc(O.frames(x)).tolist(), open(os.path.join(OUT, "parity_ref.json"), "w"))
print("ok", sys.argv[1:])
