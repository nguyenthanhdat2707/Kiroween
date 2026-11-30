"""Supplementary: on the sample paragraph, how many tokens have 0 / 1 / >=2 bci-av candidates (surface form only, no lemmatiser)."""
import re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent)); from candidates import candidates
T = ("In the spring we walked along the bank of the river and sat under an old tree with rough bark. A duck swam past while my sister "
     "read a letter from her school. Later we took the train home, and I lost the key to our house, so we waited on the step until the light went on.")
toks = re.findall(r"[a-z']+", T.lower())
c = [len(candidates(t)) for t in toks]
print("tokens", len(toks), "zero", c.count(0), "one", c.count(1), "two_plus", sum(x >= 2 for x in c))
print("ambiguous:", sorted({t for t, n in zip(toks, c) if n >= 2}))
print("no candidate:", sorted({t for t, n in zip(toks, c) if n == 0}))
