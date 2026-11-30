"""Q3: map bci-av BCI-AV numbers & glosses to the W3C AAC Symbols Registry (DRY 2022-12-13) IDs."""
import re, json, random, pathlib
H = pathlib.Path(__file__).parent
s = (H/"data/aac-registry.html").read_text()
reg = {}
for rid, eng in re.findall(r'<tr><td><img[^>]*></td><td>(\d+)</td><td>(.*?)</td></tr>', s):
    reg[rid] = eng.strip()
S = json.load(open(H/"data/bciav.json"))
bci = {d["bciAv"]: d for d in S}
both = set(reg) & set(bci)
norm = lambda x: x.lower().replace(" ", "")
gloss_eq = sum(norm(reg[i]) == norm(d) for i in both for d in [bci[i]["names"].get("en", "")])
syn_eq = sum(norm(reg[i]) == norm(",".join(bci[i]["synonyms"])) for i in both)
first_eq = sum(norm(reg[i]).split(",")[0] == norm(bci[i]["synonyms"][0]) for i in both)
random.seed(7); sample = random.sample(sorted(set(bci)), 150)
smp_in = [i for i in sample if i in reg]
smp_first = [i for i in smp_in if norm(reg[i]).split(",")[0] == norm(bci[i]["synonyms"][0])]
res = {
  "registry_rows": len(reg), "bciav_symbols": len(bci),
  "ids_in_both": len(both), "only_registry": len(set(reg)-set(bci)), "only_bciav": len(set(bci)-set(reg)),
  "same_id_full_en_gloss_equal": gloss_eq, "same_id_synonym_list_equal": syn_eq, "same_id_first_gloss_equal": first_eq,
  "random_sample_n": len(sample), "sample_id_in_registry": len(smp_in), "sample_id_and_first_gloss_match": len(smp_first),
  "max_id_registry": max(map(int, reg)), "max_id_bciav": max(map(int, bci)),
}
diff = [(i, reg[i], ",".join(bci[i]["synonyms"])) for i in sorted(both, key=int) if norm(reg[i]).split(",")[0] != norm(bci[i]["synonyms"][0])]
res["first_gloss_mismatch_examples"] = diff[:12]
res["only_bciav_examples"] = [(i, bci[i]["gloss"]) for i in sorted(set(bci)-set(reg), key=int)[:8]]
res["only_registry_examples"] = [(i, reg[i]) for i in sorted(set(reg)-set(bci), key=int)[:8]]
json.dump(res, open(H/"registry_map.json", "w"), indent=1, ensure_ascii=False)
print(json.dumps(res, indent=1, ensure_ascii=False))
