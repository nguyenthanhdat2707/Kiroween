"""Render a >=40-word paragraph to HTML with adapt-symbol attributes + inline Bliss SVG (via <ruby>) + BCI attribution."""
import json, re, html, pathlib
H = pathlib.Path(__file__).parent
S = {d["bciAv"]: d for d in json.load(open(H/"data/bciav.json"))}
# Hand-annotated (concept IDs chosen per sense; same IDs as gold set). [word|id]
TEXT = ("In the [spring|17241] we walked along the [bank|12640] of the [river|16677] and sat under an old tree with rough [bark|22311]. "
        "A [duck|12840] swam past while my sister read a [letter|15198] from her [school|16734]. "
        "Later we took the [train|17767] [home|14885], and I lost the [key|15144] to our [house|14905], "
        "so we waited on the step until the [light|15208] went on.")
def ruby(word, bid):
    s = S[bid]
    svg = re.sub(r"^<svg ", f'<svg role="img" aria-label="{html.escape(s["gloss"])}" class="bliss" ', s["svg"])
    return (f'<ruby class="sym"><span adapt-symbol="{bid}">{html.escape(word)}</span>'
            f'<rt>{svg}</rt></ruby>')
for bid in re.findall(r"\|(\d+)\]", TEXT): assert bid in S, bid
body = re.sub(r"\[([^|\]]+)\|(\d+)\]", lambda m: ruby(m.group(1), m.group(2)), TEXT)
words = len(re.sub(r"\[([^|\]]+)\|\d+\]", r"\1", TEXT).split())
page = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Bliss adapt-symbol sample</title><style>
body{{font:20px/1.2 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#111}}
p{{line-height:3.6}} ruby.sym{{ruby-position:over}} rt{{font-size:1em;line-height:1}}
svg.bliss{{height:1.9em;width:auto;vertical-align:bottom}} [adapt-symbol]{{border-bottom:1px dotted #888}}
footer{{font-size:13px;color:#444;border-top:1px solid #ccc;margin-top:2rem;padding-top:.5rem;line-height:1.4}}
</style></head><body>
<p>{body}</p>
<footer>Blissymbols: Parts herein &copy; Blissymbolics Communication International (BCI), distributed under the
<a href="https://creativecommons.org/licenses/by/4.0/">Creative Commons BY 4.0 licence</a> (BCI-AV edition 2026-09-12; packaging:
<a href="https://github.com/karlnorling/bci-av">karlnorling/bci-av</a>, which labels the symbols CC BY-SA 4.0 — see REPORT).
Concept IDs per the W3C AAC Symbols Registry, used in the <code>adapt-symbol</code> attribute of W3C WAI-Adapt: Symbols Module (CR).</footer>
</body></html>"""
(H/"sample.html").write_text(page)
print("words:", words, "annotated:", len(re.findall(r"\|\d+\]", TEXT)))
