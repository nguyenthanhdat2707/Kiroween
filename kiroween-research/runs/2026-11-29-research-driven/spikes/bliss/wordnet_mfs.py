"""Most-frequent-sense lookup from WordNet 3.0 SemCor tag counts (index.sense). Prints top-3 senses per lemma across POS."""
import pathlib, sys
D = pathlib.Path(__file__).parent/"data/wordnet/WordNet-3.0/dict"
pos_file = {"1":"noun","2":"verb","3":"adj","4":"adv","5":"adj"}
idx = {}
for line in open(D/"index.sense"):
    key, off, sn, cnt = line.split()
    lemma = key.split("%")[0]
    idx.setdefault(lemma, []).append((int(cnt), key, off, pos_file[key.split("%")[1][0]]))
def gloss(off, pos):
    with open(D/f"data.{pos}", "rb") as f:
        f.seek(int(off)); return f.readline().decode().split("|",1)[1].strip()[:90]
for w in sys.argv[1:]:
    senses = sorted(idx.get(w, []), reverse=True)[:3]
    print(w, "total_tags=", sum(s[0] for s in idx.get(w, [])))
    for c, k, o, p in senses: print("   ", c, p, gloss(o, p))
