# Pure-stdlib PNG decoder + pixel stats (8-bit RGB/RGBA, non-interlaced; Chromium screenshots).
import zlib, struct, sys, json
def decode(path):
    b = open(path, 'rb').read(); assert b[:8] == b'\x89PNG\r\n\x1a\n'
    p = 8; idat = b''; w = h = ct = None
    while p < len(b):
        ln = struct.unpack('>I', b[p:p+4])[0]; t = b[p+4:p+8]; d = b[p+8:p+8+ln]; p += 12 + ln
        if t == b'IHDR': w, h, bd, ct, _, _, il = struct.unpack('>IIBBBBB', d); assert bd == 8 and il == 0
        elif t == b'IDAT': idat += d
        elif t == b'IEND': break
    bpp = {2: 3, 6: 4}[ct]; raw = zlib.decompress(idat); stride = w * bpp
    rows = []; prev = bytearray(stride); i = 0
    for y in range(h):
        f = raw[i]; line = bytearray(raw[i+1:i+1+stride]); i += 1 + stride
        for x in range(stride):
            a = line[x-bpp] if x >= bpp else 0; up = prev[x]; c = prev[x-bpp] if x >= bpp else 0
            if f == 1: line[x] = (line[x] + a) & 255
            elif f == 2: line[x] = (line[x] + up) & 255
            elif f == 3: line[x] = (line[x] + ((a + up) >> 1)) & 255
            elif f == 4:
                pa, pb, pc = abs(up - c), abs(a - c), abs(a + up - 2*c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else (up if pb <= pc else c))) & 255
        rows.append(bytes(line)); prev = line
    return w, h, bpp, rows
def stats(path, bg, tol=24):
    w, h, bpp, rows = decode(path); br, bgc, bb = int(bg[1:3], 16), int(bg[3:5], 16), int(bg[5:7], 16)
    non = 0; cols = set(); n = 0
    for r in rows[::2]:
        for x in range(0, w * bpp, bpp * 2):
            R, G, B = r[x], r[x+1], r[x+2]; n += 1
            if max(abs(R-br), abs(G-bgc), abs(B-bb)) > tol: non += 1
            cols.add((R >> 4, G >> 4, B >> 4))
    return {'nonbg_frac': round(non / n, 4), 'colors16': len(cols)}
def diff(p1, p2, tol=24):
    _, _, bpp, a = decode(p1); w, _, _, b = decode(p2); d = 0; n = 0
    for ra, rb in zip(a[::2], b[::2]):
        for x in range(0, len(ra), bpp * 2):
            n += 1
            if max(abs(ra[x]-rb[x]), abs(ra[x+1]-rb[x+1]), abs(ra[x+2]-rb[x+2])) > tol: d += 1
    return round(d / n, 4)
if __name__ == '__main__':
    if sys.argv[1] == 'diff': print(json.dumps({'diff_frac': diff(sys.argv[2], sys.argv[3])}))
    else: print(json.dumps(stats(sys.argv[1], sys.argv[2])))
