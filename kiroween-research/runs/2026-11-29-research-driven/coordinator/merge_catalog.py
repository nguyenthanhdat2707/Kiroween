#!/usr/bin/env python3
"""Merge P1b catalogs (d1-d4, k3) into one table, de-duplicate, and print coverage stats.

Usage: python3 -I merge_catalog.py <RUN dir>
Writes RUN/catalog/research-catalog.md and RUN/catalog/stats.md.
"""
import re, sys, os, difflib, collections

RUN = sys.argv[1]
SOURCES = ["d1", "d2", "d3", "d4", "k3", "e1", "e2", "e3", "e4"]
FIELDS = ["Medicine", "Nursing", "Health Professions", "Dentistry", "Veterinary",
          "Agricultural and Biological Sciences", "Biochemistry, Genetics and Molecular Biology",
          "Immunology and Microbiology", "Neuroscience", "Pharmacology, Toxicology and Pharmaceutics",
          "Chemical Engineering", "Chemistry", "Computer Science", "Earth and Planetary Sciences",
          "Energy", "Engineering", "Environmental Science", "Materials Science", "Mathematics",
          "Physics and Astronomy", "Arts and Humanities", "Business, Management and Accounting",
          "Decision Sciences", "Economics, Econometrics and Finance", "Psychology", "Social Sciences"]
CODES = ["NR", "SE", "AB", "INF", "UX", "DATA", "IP", "INST", "BIZ", "EXP", "UNK"]


def norm_field(f):
    f = f.strip()
    for F in FIELDS:
        if f.lower() == F.lower():
            return F
    for F in FIELDS:  # loose: first word match
        if f and F.lower().split(",")[0].split(" and ")[0] in f.lower():
            return F
    return f or "UNK"


def rows(src):
    p = os.path.join(RUN, src, "catalog.md")
    if not os.path.exists(p):
        return []
    out = []
    for line in open(p, encoding="utf-8"):
        if not re.match(r"^\|\s*[A-Za-z]\d+-\d+", line):
            continue
        c = [x.strip() for x in line.strip().strip("|").split("|")]
        if len(c) < 13:
            c += [""] * (13 - len(c))
        out.append(dict(src=src, id=c[0], work=c[1], venue=c[2], field=norm_field(c[3]), channel=c[4],
                        problem=c[5], result=c[6], rm=c[7], pm=c[8], gap=c[9], now=c[10], res=c[11],
                        label=c[12].upper()[:3]))
    return out


def key_title(w):
    t = re.split(r"[;,]\s*[A-Z][a-zA-Z'\-]+(?: et al\.?)?[;,]?\s*\(?\d{4}", w)[0]
    t = re.sub(r"\(.*?\)", " ", t).lower()
    return re.sub(r"[^a-z0-9 ]", " ", t).split()


def doi(s):
    m = re.search(r"10\.\d{4,9}/[^\s)\]|]+", s)
    return m.group(0).lower().rstrip(".") if m else None


def same(a, b):
    if a["doi"] and a["doi"] == b["doi"]:
        return True
    ta, tb = " ".join(a["kt"]), " ".join(b["kt"])
    if not ta or not tb:
        return False
    return difflib.SequenceMatcher(None, ta, tb).ratio() >= 0.85


def pm_level(s):
    m = re.search(r"M(\d)", s)
    return int(m.group(1)) if m else None


def main():
    allr = []
    for s in SOURCES:
        allr += rows(s)
    for r in allr:
        r["doi"] = doi(r["venue"]) or doi(r["work"])
        r["kt"] = key_title(r["work"])
    # cluster duplicates
    clusters = []
    for r in allr:
        for c in clusters:
            if same(c[0], r):
                c.append(r)
                break
        else:
            clusters.append([r])
    os.makedirs(os.path.join(RUN, "catalog"), exist_ok=True)
    # combined table
    hdr = "| CID | Work | Field | Gap | Res. M | Practice M | Resurrection angle | Now-feasible | Label | Sources |\n|---|---|---|---|---|---|---|---|---|---|\n"
    lines = []
    for i, c in enumerate(clusters, 1):
        r = c[0]
        lines.append(f"| C{i:03d} | {r['work']} | {r['field']} | {r['gap']} | {r['rm']} | {r['pm']} | {r['res']} | {r['now']} | {r['label']} | {', '.join(x['id'] for x in c)} |")
    open(os.path.join(RUN, "catalog", "research-catalog.md"), "w", encoding="utf-8").write(
        "# Research Catalog P1b (auto-merged; see source catalogs for full rows)\n\n" + hdr + "\n".join(lines) + "\n")
    # stats
    S = []
    S.append(f"Raw rows: {len(allr)}; unique works after de-dup: {len(clusters)}")
    by_src = collections.Counter(r["src"] for r in allr)
    S.append("Rows per source: " + ", ".join(f"{k} {v}" for k, v in sorted(by_src.items())))
    xm = sum(1 for r in allr if r["label"].startswith("XM"))
    S.append(f"XM share: {xm}/{len(allr)} = {xm/len(allr):.0%}" if allr else "XM share: n/a")
    low = [r for r in allr if (pm_level(r["pm"]) is not None and pm_level(r["pm"]) <= 3)]
    S.append(f"Practice <= M3: {len(low)}/{len(allr)} = {len(low)/max(1,len(allr)):.0%}")
    fc = collections.Counter(c[0]["field"] for c in clusters)
    S.append("\n| Field | Unique works | >=5 |\n|---|---:|---|")
    met = 0
    for F in FIELDS:
        n = fc.get(F, 0)
        met += n >= 5
        S.append(f"| {F} | {n} | {'yes' if n >= 5 else 'NO'} |")
    other = {k: v for k, v in fc.items() if k not in FIELDS}
    if other:
        S.append(f"| (unmapped) {other} | | |")
    S.append(f"\nFields with >=5 unique works: {met}/26")
    gc = collections.Counter()
    for r in allr:
        for g in re.split(r"[+/ ,]+", r["gap"].upper()):
            if g in CODES:
                gc[g] += 1
    S.append("Gap codes (raw rows): " + ", ".join(f"{k} {v}" for k, v in gc.most_common()))
    # capture-recapture style overlap: k3 vs field agents
    k3c = [c for c in clusters if any(x["src"] == "k3" for x in c)]
    both = [c for c in k3c if any(x["src"] != "k3" for x in c)]
    S.append(f"\nK3 unique works: {len(k3c)}; also found by a field agent: {len(both)} ({len(both)/max(1,len(k3c)):.0%})")
    S.append("Overlapping works: " + "; ".join(c[0]["work"][:60] for c in both))
    dup = [c for c in clusters if len(c) > 1]
    S.append(f"\nDuplicate clusters (any sources): {len(dup)}")
    for c in dup:
        S.append("- " + " = ".join(f"{x['id']}" for x in c) + f" :: {c[0]['work'][:70]}")
    open(os.path.join(RUN, "catalog", "stats.md"), "w", encoding="utf-8").write("# P1b catalog stats (auto)\n\n" + "\n".join(S) + "\n")
    print("\n".join(S))


if __name__ == "__main__":
    main()
