"""Stage 3 concept scoring and sensitivity. Coordinator-only scores (single scorer, not independent).
Method mirrors Phase 2 aggregate.py: total = sum(w*s)/sum(w) * 100/5; Dirichlet(alpha=40*w) weight
resampling, seeded, N=20000; one-at-a-time weight swings; score perturbation +/-1 on low-confidence scores."""
import json, random, itertools
K = ["demand","international","innovation","theme","ai","feasibility","demo","sustainability"]
W = dict(demand=20, international=15, innovation=15, theme=15, ai=10, feasibility=10, demo=10, sustainability=5)
# score, confidence
S = {
 "K1": dict(demand=(2,"M"), international=(3,"L"), innovation=(2,"M"), theme=(5,"M"), ai=(2,"M"), feasibility=(4,"M"), demo=(5,"M"), sustainability=(2,"M")),
 "K2": dict(demand=(2,"M"), international=(3,"L"), innovation=(2,"M"), theme=(3,"L"), ai=(2,"M"), feasibility=(3,"L"), demo=(4,"M"), sustainability=(2,"M")),
 "K3": dict(demand=(3,"M"), international=(3,"M"), innovation=(3,"L"), theme=(3,"M"), ai=(3,"L"), feasibility=(3,"L"), demo=(3,"M"), sustainability=(3,"M")),
}
def tot(s, w): return sum(w[k]*s[k] for k in K)/sum(w.values())*100/5
base = {c: {k: v[0] for k, v in S[c].items()} for c in S}
out = {"base_totals": {c: round(tot(base[c], W), 1) for c in S}, "gate_theme_ge_3": {c: base[c]["theme"] >= 3 for c in S}}
# OAT: each weight x0.5 and x1.5
oat = {}
for k in K:
    for f in (0.5, 1.5):
        w = dict(W); w[k] = W[k]*f
        r = sorted(S, key=lambda c: -tot(base[c], w))
        oat[f"{k}x{f}"] = {"order": r, "totals": {c: round(tot(base[c], w), 1) for c in S}}
out["oat"] = oat
out["oat_order_changes"] = sorted({tuple(v["order"]) for v in oat.values()})
# Dirichlet weights
rng = random.Random(20261126); N = 20000; wins = {c: 0 for c in S}
for _ in range(N):
    g = {k: rng.gammavariate(40*W[k]/100, 1) for k in K}; s = sum(g.values()); w = {k: g[k]/s for k in K}
    wins[max(S, key=lambda c: tot(base[c], w))] += 1
out["dirichlet_top1_share"] = {c: round(wins[c]/N, 3) for c in S}
# score perturbation: every L-confidence score independently -1/0/+1 (clipped), base weights
rng2 = random.Random(7); wins2 = {c: 0 for c in S}; M = 20000
for _ in range(M):
    t = {}
    for c in S:
        s = {k: (min(5, max(0, v + rng2.choice((-1, 0, 1)))) if S[c][k][1] == "L" else v) for k, (v, _) in S[c].items()}
        t[c] = tot(s, W)
    wins2[max(t, key=t.get)] += 1
out["low_conf_perturbation_top1_share"] = {c: round(wins2[c]/M, 3) for c in S}
print(json.dumps(out, indent=1, ensure_ascii=False))
json.dump(out, open("coordinator/analysis/concept-scores.json", "w"), indent=1, ensure_ascii=False)
