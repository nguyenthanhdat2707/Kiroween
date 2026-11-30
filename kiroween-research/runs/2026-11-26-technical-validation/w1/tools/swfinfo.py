# Parse SWF header + FileAttributes + SetBackgroundColor; extract FlashVars from PhET wrapper. Data parsing only.
import sys, os, zlib, lzma, json, re, html, struct
root = sys.argv[1]
out = {}
for sim in sorted(os.listdir(root)):
    d = os.path.join(root, sim); swf = open(os.path.join(d, sim + '.swf'), 'rb').read()
    sig = swf[:3].decode('latin1'); ver = swf[3]; flen = struct.unpack('<I', swf[4:8])[0]
    if sig == 'FWS': body = swf[8:]
    elif sig == 'CWS': body = zlib.decompress(swf[8:])
    elif sig == 'ZWS': body = lzma.LZMADecompressor(format=lzma.FORMAT_RAW, filters=[{'id': lzma.FILTER_LZMA1, 'dict_size': 1 << 24, 'lc': 3, 'lp': 0, 'pb': 2}]).decompress(swf[17:])
    nbits = body[0] >> 3; rb = (5 + 4 * nbits + 7) // 8
    bits = int.from_bytes(body[:rb], 'big'); tot = rb * 8
    def g(i): return (bits >> (tot - 5 - nbits * (i + 1))) & ((1 << nbits) - 1)
    def sg(v): return v - (1 << nbits) if v >> (nbits - 1) else v
    w = (sg(g(1)) - sg(g(0))) / 20; h = (sg(g(3)) - sg(g(2))) / 20
    fr = body[rb + 1] + body[rb] / 256; fc = struct.unpack('<H', body[rb + 2:rb + 4])[0]
    p = rb + 4; as3 = None; bg = None; tags = {}
    while p < len(body) - 2:
        th = struct.unpack('<H', body[p:p + 2])[0]; code = th >> 6; ln = th & 0x3f; p += 2
        if ln == 0x3f: ln = struct.unpack('<I', body[p:p + 4])[0]; p += 4
        tags[code] = tags.get(code, 0) + 1
        if code == 69: as3 = bool(body[p] & 0x08)
        if code == 9 and bg is None: bg = '#%02x%02x%02x' % tuple(body[p:p + 3])
        if code == 0: break
        p += ln
    if as3 is None: as3 = bool(tags.get(82) or tags.get(72))
    wr = open(os.path.join(d, sim + '_en.html'), encoding='utf-8', errors='replace').read()
    m = re.search(r'<embed[^>]*FlashVars\s*=\s*"([^"]*)"', wr, re.I | re.S)
    fv = html.unescape(m.group(1)) if m else ''
    open(os.path.join(d, 'flashvars.txt'), 'w').write(fv)
    out[sim] = dict(sig=sig, swf_version=ver, bytes=len(swf), stage=[w, h], fps=round(fr, 2), frames=fc,
                    as_version=3 if as3 else 2, bgcolor_tag=bg, flashvars_bytes=len(fv),
                    wrapper_mentions_ruffle=('ruffle' in wr.lower()), doabc=tags.get(82, 0) + tags.get(72, 0), doaction=tags.get(12, 0) + tags.get(59, 0))
json.dump(out, sys.stdout, indent=1)
