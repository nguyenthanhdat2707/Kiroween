"""Score baselines and (optionally) LLM output against gold.jsonl.
Usage: python3 -I score.py [llm_output.jsonl]
llm_output.jsonl lines: {"id": "q01", "choice": "<bci_av>"}  (extra keys ignored)."""
import json, sys, pathlib
H = pathlib.Path(__file__).parent
gold = {r["id"]: r for r in map(json.loads, open(H/"gold.jsonl"))}
inp = {r["id"]: r for r in map(json.loads, open(H/"llm_input.jsonl"))}
def acc(pred, name):
    ok = sum(pred.get(i) in g["gold_accept"] for i, g in gold.items())
    missing = sum(i not in pred for i in gold)
    invalid = sum(1 for i, p in pred.items() if i in inp and p not in [c["bci_av"] for c in inp[i]["candidates"]])
    by_word = {}
    for i, g in gold.items(): by_word.setdefault(g["lemma"], []).append(pred.get(i) in g["gold_accept"])
    both = sum(all(v) for v in by_word.values())
    print(f"{name:<28} {ok:>2}/{len(gold)} = {100*ok/len(gold):5.1f}%   words with both senses right: {both}/{len(by_word)}   missing={missing} invalid={invalid}")
    return ok/len(gold)
print(f"n_items={len(gold)}  n_words={len({g['lemma'] for g in gold.values()})}")
b1 = acc({i: g["first_match"] for i, g in gold.items()}, "B1 dictionary first-match")
b2 = acc({i: g["mfs"] for i, g in gold.items()}, "B2 most-frequent-sense (WN)")
# B3: mirror of @bci-av/core getSymbolsByGloss(target)[0], fallback to first-match when exact gloss misses
sys.path.insert(0, str(H)); from candidates import exact_gloss
b3p = {}
for i, r in inp.items():
    ex = [s["bciAv"] for s in exact_gloss(r["target"])]
    b3p[i] = ex[0] if ex else gold[i]["first_match"]
b3 = acc(b3p, "B3 bci-av getSymbolsByGloss")
# B4 (supplementary, not pre-registered): simplified Lesk = word overlap of sentence with candidate glosses+derivation; ties -> first
import re
STOP = set("a an the of to in on and or for with is are was be by at it as from that this so do not my our your his her their we i he she you they has have had very".split())
toks = lambda t: {w for w in re.findall(r"[a-z]+", t.lower()) if w not in STOP}
b4p = {}
for i, r in inp.items():
    ctx = toks(r["sentence"]) - {r["target"]}
    scores = [len(ctx & (toks(c["glosses"].replace("_"," ")) | toks(c["derivation"])) - {r["target"]}) for c in r["candidates"]]
    b4p[i] = r["candidates"][scores.index(max(scores))]["bci_av"]
b4 = acc(b4p, "B4 simplified Lesk (suppl.)")
rand = sum(len(set(g["gold_accept"]) & {c["bci_av"] for c in inp[i]["candidates"]}) / len(inp[i]["candidates"]) for i, g in gold.items()) / len(gold)
print(f"{'B0 random (expected)':<28} {100*rand:5.1f}%")
if len(sys.argv) > 1:
    pred = {}
    for line in open(sys.argv[1]):
        line = line.strip()
        if not line: continue
        r = json.loads(line); pred[r["id"]] = str(r.get("choice", r.get("bci_av", ""))).strip()
    llm = acc(pred, "LLM")
    best = max(b1, b2, b3, b4)
    d1 = 100*(llm-b1)
    verdict = "PASS" if (d1 >= 15 and llm >= 0.80) else "FAIL"
    print(f"\nPre-registered threshold (vs B1 first-match): delta={d1:+.1f} pp (need >= +15), LLM={100*llm:.1f}% (need >= 80%)  => {verdict}")
    print(f"Supplementary: delta vs strongest baseline ({100*best:.1f}%) = {100*(llm-best):+.1f} pp")
    wrong = [(i, gold[i]["lemma"], pred.get(i), gold[i]["gold"], inp[i]["sentence"]) for i in gold if pred.get(i) not in gold[i]["gold_accept"]]
    for w in wrong: print("  WRONG", *w)
