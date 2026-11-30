"""Spike VJ offline pipeline: 4-class vowel frame classification on Hillenbrand 1995 (men+women).

Features: MFCC c1..c12 (25 ms Hamming frame, 10 ms hop, 16 kHz) -- c0 dropped so class is loudness-invariant.
Optional: LPC formants F1/F2 (order 14, root finding).
Classifiers: diagonal Gaussian (nearest class mean, Mahalanobis-diag) and kNN.
Protocols (see REPORT.md):
  P1 per-speaker calibration: calibrate on first half of each vowel nucleus, test on second half (same token -> optimistic on speaker, but crosses into /d/ coarticulation).
  P2 speaker-independent leave-one-speaker-out (no calibration) -> pessimistic bound.
  P3 LOSO model + per-speaker cepstral mean/var normalisation estimated from the speaker's calibration half.
  P4 pooled: other speakers + this speaker's calibration frames (calib frames weighted x20).
Usage: .venv/bin/python offline.py [--vowels iy,ae,ah,uw] [--feat mfcc|formant|both]
"""
import sys, os, json, wave, argparse, time
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
SR = 16000; FL = 400; HOP = 160; NFFT = 512; NMEL = 26; NCEP = 13

def read_wav(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
    return x

def mel_fb():
    def hz2mel(h): return 2595 * np.log10(1 + h / 700.0)
    def mel2hz(m): return 700 * (10 ** (m / 2595.0) - 1)
    m = np.linspace(hz2mel(0), hz2mel(SR / 2), NMEL + 2); hz = mel2hz(m)
    bins = np.floor((NFFT + 1) * hz / SR).astype(int)
    fb = np.zeros((NMEL, NFFT // 2 + 1))
    for i in range(1, NMEL + 1):
        l, c, r = bins[i - 1], bins[i], bins[i + 1]
        for k in range(l, c): fb[i - 1, k] = (k - l) / max(c - l, 1)
        for k in range(c, r): fb[i - 1, k] = (r - k) / max(r - c, 1)
    return fb
FB = mel_fb()
N = np.arange(NCEP)[:, None]; K = np.arange(NMEL)[None, :]
DCT = np.cos(np.pi * N * (2 * K + 1) / (2 * NMEL))  # unnormalised DCT-II, same in JS
WIN = np.hamming(FL)

def frames(x):
    x = np.append(x[0], x[1:] - 0.97 * x[:-1])
    n = 1 + (len(x) - FL) // HOP
    idx = np.arange(FL)[None, :] + HOP * np.arange(n)[:, None]
    return x[idx] * WIN

def mfcc(fr):
    p = np.abs(np.fft.rfft(fr, NFFT)) ** 2
    e = np.log(p @ FB.T + 1e-10)
    return e @ DCT.T  # (n,13)

def lpc_formants(fr, order=14):
    out = []
    for f in fr:
        r = np.correlate(f, f, 'full')[FL - 1:FL + order]
        if r[0] <= 0: out.append([np.nan, np.nan]); continue
        # Levinson-Durbin
        a = np.zeros(order + 1); a[0] = 1; e = r[0]
        for i in range(1, order + 1):
            k = -(r[i] + np.dot(a[1:i], r[i - 1:0:-1])) / e
            an = a.copy(); an[i] = k
            for j in range(1, i): an[j] = a[j] + k * a[i - j]
            a = an; e *= (1 - k * k)
        rts = np.roots(a); rts = rts[np.imag(rts) > 0.01]
        fr_hz = np.angle(rts) * SR / (2 * np.pi); bw = -0.5 * SR / np.pi * np.log(np.abs(rts))
        ff = sorted(fh for fh, b in zip(fr_hz, bw) if 150 < fh < 4000 and b < 500)
        out.append((ff + [np.nan, np.nan])[:2])
    return np.array(out)

def load(vowels, feat):
    times = {}
    for line in open(os.path.join(DATA, "timedata.dat")):
        s = line.split()
        if len(s) == 5 and s[0][0] in "mw" and s[0][1:3].isdigit():
            times[s[0]] = (float(s[1]), float(s[2]))
    D = {}  # speaker -> vowel -> dict(feats, raw)
    for g in ("men", "women"):
        for fn in sorted(os.listdir(os.path.join(DATA, g))):
            key = fn[:5]; spk = key[:3]; v = key[3:5]
            if v not in vowels or key not in times: continue
            x = read_wav(os.path.join(DATA, g, fn))
            D.setdefault(spk, {})[v] = (x, times[key])
    # keep only speakers with all vowels
    return {s: d for s, d in D.items() if all(v in d for v in vowels)}

def featurize(x, t, feat, noise=None, snr=None, rng=None):
    if noise is not None:
        sig = x[int(t[0] * SR / 1000):int(t[1] * SR / 1000)]
        ps = np.mean(sig ** 2); nz = noise(len(x), rng); pn = np.mean(nz ** 2)
        x = x + nz * np.sqrt(ps / (pn * 10 ** (snr / 10)))
    fr = frames(x)
    centers_ms = (np.arange(len(fr)) * HOP + FL / 2) / SR * 1000
    m = (centers_ms >= t[0]) & (centers_ms <= t[1])
    fr = fr[m]
    parts = []
    if feat in ("mfcc", "both"): parts.append(mfcc(fr)[:, 1:])  # drop c0
    if feat in ("formant", "both"):
        F = lpc_formants(fr); F = np.where(np.isnan(F), np.nanmean(F, axis=0), F)
        parts.append(np.log(F) * 10)
    return np.hstack(parts)

class Gauss:
    def fit(self, X, y, w=None):
        self.c = np.unique(y); self.mu = np.array([X[y == c].mean(0) for c in self.c])
        pooled = np.mean([X[y == c].var(0) for c in self.c], axis=0) + 1e-3
        self.var = pooled; return self
    def predict(self, X):
        d = (((X[:, None, :] - self.mu[None]) ** 2) / self.var).sum(-1)
        return self.c[d.argmin(1)]

class KNN:
    def __init__(self, k=5): self.k = k
    def fit(self, X, y, w=None):
        self.s = X.std(0) + 1e-6; self.X = X / self.s; self.y = y; return self
    def predict(self, X):
        X = X / self.s; out = []
        for i in range(0, len(X), 256):
            d = ((X[i:i + 256, None] - self.X[None]) ** 2).sum(-1)
            nn = np.argsort(d, 1)[:, :self.k]; lab = self.y[nn]
            out += [np.bincount(r).argmax() for r in lab]
        return np.array(out)

def white(n, rng): return rng.standard_normal(n)

def make_babble(D, rng, nvoices=6):
    pool = [x for d in D.values() for (x, t) in d.values()]
    def babble(n, r):
        acc = np.zeros(n)
        for _ in range(nvoices):
            s = pool[r.integers(len(pool))]; s = s / (np.sqrt(np.mean(s ** 2)) + 1e-9)
            off = r.integers(0, max(1, len(s) // 3)); seg = np.resize(np.roll(s, -off), n); acc += seg
        return acc
    return babble

def run(vowels, feat, noise_name=None, snr=10, clf_name="gauss", seed=0):
    rng = np.random.default_rng(seed)
    D = load(vowels, feat)
    noise = {None: None, "white": white, "babble": make_babble(D, rng)}[noise_name]
    vi = {v: i for i, v in enumerate(vowels)}
    F = {}  # spk -> (Xcal, ycal, Xtest, ytest, Xall, yall)
    for s, d in D.items():
        Xc, yc, Xt, yt = [], [], [], []
        for v, (x, t) in d.items():
            f = featurize(x, t, feat, noise, snr, rng)
            h = len(f) // 2
            Xc.append(f[:h]); yc += [vi[v]] * h; Xt.append(f[h:]); yt += [vi[v]] * (len(f) - h)
        F[s] = (np.vstack(Xc), np.array(yc), np.vstack(Xt), np.array(yt))
    mk = (lambda: Gauss()) if clf_name == "gauss" else (lambda: KNN(5))
    res = {"P1": {}, "P2": {}, "P3": {}, "P4": {}}
    nV = len(vowels); conf = {p: np.zeros((nV, nV), int) for p in res}
    calib_s = {}
    for s, (Xc, yc, Xt, yt) in F.items():
        calib_s[s] = len(yc) * HOP / SR
        others = [o for o in F if o != s]
        XoA = np.vstack([np.vstack([F[o][0], F[o][2]]) for o in others]); yoA = np.concatenate([np.concatenate([F[o][1], F[o][3]]) for o in others])
        preds = {}
        preds["P1"] = mk().fit(Xc, yc).predict(Xt)
        preds["P2"] = mk().fit(XoA, yoA).predict(Xt)
        # P3: per-speaker mean/var normalisation
        def norm_o(o):
            Xa = np.vstack([F[o][0], F[o][2]]); mu, sd = F[o][0].mean(0), F[o][0].std(0) + 1e-6
            return (Xa - mu) / sd
        Xn = np.vstack([norm_o(o) for o in others])
        mu, sd = Xc.mean(0), Xc.std(0) + 1e-6
        preds["P3"] = mk().fit(Xn, yoA).predict((Xt - mu) / sd)
        Xp = np.vstack([XoA] + [Xc] * 20); yp = np.concatenate([yoA] + [yc] * 20)
        preds["P4"] = mk().fit(Xp, yp).predict(Xt)
        for p, pr in preds.items():
            res[p][s] = float(np.mean(pr == yt))
            for a, b in zip(yt, pr): conf[p][a, b] += 1
    out = {"vowels": vowels, "feat": feat, "noise": noise_name, "snr": snr if noise_name else None, "clf": clf_name,
           "n_speakers": len(F), "n_test_frames": int(sum(len(F[s][3]) for s in F)),
           "calib_seconds_mean": float(np.mean(list(calib_s.values()))), "protocols": {}}
    for p in res:
        a = res[p]; worst = min(a, key=a.get)
        out["protocols"][p] = {"mean": float(np.mean(list(a.values()))), "median": float(np.median(list(a.values()))),
                               "worst": [worst, a[worst]], "pct_speakers_ge85": float(np.mean([v >= .85 for v in a.values()])),
                               "frame_pooled": float(np.trace(conf[p]) / conf[p].sum()), "confusion": conf[p].tolist()}
    return out

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--vowels", default="iy,ae,ah,uw"); ap.add_argument("--feat", default="mfcc")
    ap.add_argument("--noise", default=None); ap.add_argument("--snr", type=float, default=10); ap.add_argument("--clf", default="gauss")
    ap.add_argument("--out", default=None)
    a = ap.parse_args(); t0 = time.time()
    r = run(a.vowels.split(","), a.feat, a.noise, a.snr, a.clf); r["runtime_s"] = round(time.time() - t0, 1)
    js = json.dumps(r, indent=1)
    if a.out: open(a.out, "w").write(js)
    print(json.dumps({k: v for k, v in r.items() if k != "protocols"}))
    for p, d in r["protocols"].items(): print(p, {k: (round(v, 3) if isinstance(v, float) else v) for k, v in d.items() if k != "confusion"}, d["confusion"])
