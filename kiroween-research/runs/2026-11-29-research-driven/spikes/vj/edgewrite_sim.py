"""Q2: Vocal-Joystick-driven EdgeWrite simulation.
Alphabet: UW EdgeWrite DLL v4.0.1 Charset.xml (depts.washington.edu/ewrite/dev.html), mode Alphanumeric, a-z (all variants).
Corners: 1=TL 2=TR 4=BR 8=BL. 4 vowel directions give only EDGE moves; diagonals (1-4, 2-8) are not expressible.
Design simulated ("VJ-Edge"): start corner = 2 bursts from centre (vertical then horizontal), then 1 burst per edge move,
silence ends the letter. A burst = n frames; each frame's class drawn i.i.d. from a measured confusion-matrix row
(OPTIMISTIC: real frame errors are correlated within a speaker/burst). Decoding constrained to the 2 legal moves at each corner.
Usage: .venv/bin/python edgewrite_sim.py
"""
import json, os, itertools
import numpy as np
import xml.etree.ElementTree as E
HERE = os.path.dirname(os.path.abspath(__file__))
UP, DOWN, LEFT, RIGHT = 0, 1, 2, 3          # = class index of iy, ah, uw, er (vj.html mapping)
MOVE = {(1, 2): RIGHT, (2, 1): LEFT, (8, 4): RIGHT, (4, 8): LEFT, (1, 8): DOWN, (8, 1): UP, (2, 4): DOWN, (4, 2): UP}
DEST = {c: {d: b for (a, b), d in MOVE.items() if a == c} for c in (1, 2, 4, 8)}
START = {(UP, LEFT): 1, (UP, RIGHT): 2, (DOWN, RIGHT): 4, (DOWN, LEFT): 8}

def alphabet():
    r = E.parse(os.path.join(HERE, "data/ewdll/Charset.xml")).getroot(); A = {}
    for m in r:
        if m.get("name") != "Alphanumeric": continue
        for e in m:
            c = e.get("char") or ""
            if len(c) == 1 and "a" <= c <= "z": A.setdefault(c, []).append([int(ch) for ch in e.get("sequence")])
    return A

def edge_only(seq): return all((a, b) in MOVE for a, b in zip(seq, seq[1:]))

def burst(C, true, n, rng, legal=None):
    votes = np.bincount(rng.choice(4, size=n, p=C[true]), minlength=4).astype(float)
    if legal is not None:
        mask = np.full(4, -1.0); mask[legal] = 0; votes = votes + mask * 1e9
    return int(np.argmax(votes + rng.random(4) * 1e-3))

def enter(seq, C, n, rng):
    # start corner via (vertical, horizontal)
    v = UP if seq[0] in (1, 2) else DOWN; h = LEFT if seq[0] in (1, 8) else RIGHT
    cv = burst(C, v, n, rng, [UP, DOWN]); ch = burst(C, h, n, rng, [LEFT, RIGHT]); cur = START[(cv, ch)]; out = [cur]
    for a, b in zip(seq, seq[1:]):
        legal = list(DEST[cur].keys()); d = burst(C, MOVE[(a, b)], n, rng, legal); cur = DEST[cur][d]; out.append(cur)
    return out

def main():
    A = alphabet(); lut = {tuple(s): c for c, v in A.items() for s in v}
    reach = {c: min((s for s in v if edge_only(s)), key=len, default=None) for c, v in A.items()}
    unreachable = sorted(c for c, s in reach.items() if s is None)
    primary_diag = sorted(c for c, v in A.items() if not edge_only(v[0]))
    # English letter frequencies (approx., Lewand 2000) for weighting
    freq = dict(zip("etaoinshrdlcumwfgypbvkjxqz", [12.7, 9.1, 8.2, 7.5, 7.0, 6.7, 6.3, 6.1, 6.0, 4.3, 4.0, 2.8, 2.8, 2.4, 2.4, 2.2, 2.0, 2.0, 1.9, 1.5, 1.0, 0.8, 0.15, 0.15, 0.1, 0.07]))
    mats = {}
    for name, f, p in [("P1 clean", "clean_set_iy_ah_uw_er.json", "P1"), ("P3 clean (LOSO+norm)", "clean_set_iy_ah_uw_er.json", "P3"),
                       ("P1 babble +10dB", "set2_babble10.json", "P1"), ("P1 white +10dB", "set2_white10.json", "P1"), ("P1 babble 0dB", "set2_babble0.json", "P1")]:
        C = np.array(json.load(open(os.path.join(HERE, "results", f)))["protocols"][p]["confusion"], float); mats[name] = C / C.sum(1, keepdims=True)
    rng = np.random.default_rng(1); rows = []
    for name, C in mats.items():
        for n in (5, 15, 30):
            ok = tot = 0
            for c, s in reach.items():
                if s is None: continue
                w = freq[c]
                for _ in range(400):
                    got = lut.get(tuple(enter(s, C, n, rng)))
                    ok += w * (got == c); tot += w
            rows.append({"matrix": name, "frames_per_burst": n, "char_acc_reachable_freq_weighted": round(ok / tot, 4)})
    fsum = sum(freq[c] for c in reach if reach[c]); bursts = sum(freq[c] * (2 + len(reach[c]) - 1) for c in reach if reach[c]) / fsum
    timing = []
    for tb, tend in [(0.15, 0.3), (0.3, 0.3), (0.4, 0.4)]:
        spc = bursts * tb + tend; timing.append({"burst_s": tb, "end_silence_s": tend, "sec_per_char": round(spc, 2), "wpm": round(60 / (spc * 5), 1)})
    out = {"n_letters": len(A), "n_variants": sum(map(len, A.values())), "unreachable_with_4_edge_directions": unreachable,
           "letters_whose_primary_form_uses_a_diagonal": primary_diag, "edge_only_form_used": {c: "".join(map(str, s)) for c, s in reach.items() if s},
           "mean_bursts_per_char_freq_weighted": round(bursts, 2), "coverage_freq_weighted": round(fsum / sum(freq.values()), 4),
           "accuracy": rows, "timing_model": timing}
    json.dump(out, open(os.path.join(HERE, "results/edgewrite_sim.json"), "w"), indent=1)
    print(json.dumps({k: v for k, v in out.items() if k != "accuracy"}, indent=0)); [print(r) for r in rows]

if __name__ == "__main__": main()
