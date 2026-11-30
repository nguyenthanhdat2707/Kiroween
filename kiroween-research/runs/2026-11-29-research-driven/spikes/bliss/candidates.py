"""Candidate generator: lemma -> bci-av entries (registry order). Rules documented in REPORT.md."""
import json, re, pathlib
H = pathlib.Path(__file__).parent
S = json.load(open(H/"data/bciav.json"))
def base(syn):
    x = syn.lower()
    x = re.sub(r"-\(to\)$", "", x)          # verb marker
    x = re.sub(r"-\(a\)$", "", x)
    x = re.sub(r"_?\([^)]*\)", "", x)        # qualifiers: _(sport), (s), (1)
    return x.strip("_- ")
def excluded(s):
    return any(re.search(r"\((old|ckb|bci)\)", syn.lower()) for syn in s["synonyms"])
def candidates(lemma):
    lemma = lemma.lower()
    return [s for s in S if not excluded(s) and any(base(y) == lemma for y in s["synonyms"])]
def exact_gloss(lemma):   # mirrors @bci-av/core getSymbolsByGloss (exact synonym, case-insensitive)
    return [s for s in S if any(y.lower() == lemma.lower() for y in s["synonyms"])]
if __name__ == "__main__":
    import sys
    for w in sys.argv[1:]:
        c = candidates(w)
        print(w, len(c), [(s["bciAv"], ",".join(s["synonyms"])[:40]) for s in c])
