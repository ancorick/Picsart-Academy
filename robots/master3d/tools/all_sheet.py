"""Every thing on one sheet, by categories, from the site's own files: each in its first colour, its five colours as dots.
WEAR_LIST=tools/list.js python tools/all_sheet.py <out.png>"""
import re, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageFont
from things_to_site import dressed
from check_things import SRC, SHADES, shade
PARTS = [('Верх', 'top'), ('Низ', 'bottom'), ('Обувь', 'feet'), ('Аксессуары', 'eyes ears back bag tie wrists hands'), ('Голова', 'head'), ('Украшения', 'necklace earrings bracelets above')]
f = lambda n, b=False: ImageFont.truetype('segoeuib.ttf' if b else 'segoeui.ttf', n)
BG = np.array([168, 184, 200]) / 255; CW, CH, N, K = 400, 560, 10, .8


def cell(a):
    i, c = a; d = 'back-left' if i in ('backpack', 'wings') else 'front-left'; L, (x0, y0) = dressed(d, 'stand', [(i, shade(i, c))]); B, _ = dressed(d, 'stand', [])
    I = np.zeros((CH, CW, 3)) + BG; h, w = L.shape[:2]; x, y = (CW - B.shape[1]) // 2 + x0, CH - 26 - B.shape[0] + y0; a, b, c, e = max(0, -y), max(0, -x), min(h, CH - y), min(w, CW - x); q = L[a:c, b:e]
    I[y + a:y + c, x + b:x + e] = q[..., :3] + (1 - q[..., 3:]) * BG; I = Image.fromarray((I * 255).clip(0, 255).astype(np.uint8)); return I.resize((int(CW * K), int(CH * K)), Image.LANCZOS)


if __name__ == '__main__':
    rows = {}; G = {p: [] for p, _ in PARTS}
    for l in SRC.splitlines():
        if m := re.search(r'\{ id: "([\w-]+)", name: "([^"]+)", on: "(\w+)", over.*colors: \[([^\]]*)\]', l): rows.setdefault(m[1], (m[1], m[2], m[3], re.findall(r'"(\w+)"', m[4])))
    for r in rows.values(): G[next(p for p, on in PARTS if r[2] in on.split())].append(r)
    all_ = [r for g in G.values() for r in g]
    with ProcessPoolExecutor(4) as P: pics = dict(zip((r[0] for r in all_), P.map(cell, [(r[0], r[3][0]) for r in all_])))
    w, h = int(CW * K), int(CH * K); S = Image.new('RGB', (N * (w + 12) + 48, 40 + sum(70 + -(-len(g) // N) * (h + 92) for g in G.values())), (246, 247, 250)); D = ImageDraw.Draw(S); y = 24
    for p, g in G.items():
        D.text((30, y), f'{p}, {len(g)}', font=f(34, True), fill=(20, 24, 40)); y += 58
        for n, (i, name, on, cols) in enumerate(g):
            X, Y = 30 + n % N * (w + 12), y + n // N * (h + 92); S.paste(pics[i], (X, Y)); D.text((X + 2, Y + h + 6), name, font=f(22), fill=(40, 46, 64))
            for k, c in enumerate(cols): t = re.search(rf'id: "{i}".*', SRC)[0]; D.ellipse((X + 4 + k * 32, Y + h + 42, X + 28 + k * 32, Y + h + 66), fill=tuple(int(min(255, v)) for v in shade(i, c)[:3]), outline=(150, 158, 175))
        y += -(-len(g) // N) * (h + 92) + 12
    S.save(sys.argv[1]); print(S.size, {p: len(g) for p, g in G.items()}, len(all_))
