"""Extract bci-av symbol registry (per-symbol TS files) into data/bciav.json. Reads as data only."""
import json, re, pathlib, sys
src = pathlib.Path(__file__).parent / "data/bci-av/packages/@bci-av/core/src/symbols"
out = []
for f in sorted(src.glob("*.ts")):
    t = f.read_text()
    m = re.search(r"export const blissSymbol: BlissSymbol = (\{.*?\n\});", t, re.S)
    body = m.group(1)
    # object literal with unquoted keys -> JSON
    body = re.sub(r'^(\s+)(\w+):', r'\1"\2":', body, flags=re.M)
    body = re.sub(r',\s*\n\}$', '\n}', body)
    d = json.loads(body)
    out.append(d)
# preserve registry order from symbols.generated.ts
gen = (src.parent / "symbols.generated.ts").read_text()
order = re.findall(r'bciAv: "(\d+)"', gen)
pos = {b: i for i, b in enumerate(order)}
out.sort(key=lambda d: pos.get(d["bciAv"], 1e9))
json.dump(out, open(pathlib.Path(__file__).parent / "data/bciav.json", "w"), ensure_ascii=False)
print(len(out), "symbols; order matched", sum(d["bciAv"] in pos for d in out))
