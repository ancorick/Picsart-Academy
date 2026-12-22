"""The sheet of a batch, from the site's own files, coloured as the site colours them: each thing in its five colours and
from the eight sides. python tools/things_sheet.py <out.png> <id ...>"""
import re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from things_to_site import dressed, SIDES
from check_things import SRC, SHADES, shade
NAMES = {m[1]: m[2] for m in re.finditer(r'^\s*(\w+): \["([^"]+)", "#\w{6}"\]', SRC, re.M)}
RU = ['вперёд', 'вперёд-вправо', 'вправо', 'назад-вправо', 'назад', 'назад-влево', 'влево', 'вперёд-влево']
f = lambda n, b=False: ImageFont.truetype('segoeuib.ttf' if b else 'segoeui.ttf', n)
BG = np.array([168, 184, 200]) / 255; CW, CH = 330, 522


def cell(d, k, wear):
    L, (x0, y0) = dressed(d, k, wear); B, _ = dressed(d, k, []); I = np.zeros((CH, CW, 3)) + BG; h, w = L.shape[:2]
    x, y = (CW - B.shape[1]) // 2 + x0, CH - 26 - B.shape[0] + y0; a, b, c, e = max(0, -y), max(0, -x), min(h, CH - y), min(w, CW - x); q = L[a:c, b:e]; I[y + a:y + c, x + b:x + e] = q[..., :3] + (1 - q[..., 3:]) * BG
    return Image.fromarray((I * 255).clip(0, 255).astype(np.uint8))


out, ids = sys.argv[1], sys.argv[2:]; CW = 430 if 'wings' in ids else CW; CH += 24 * ('star' in ids); W, RH = 8 * CW + 40, 2 * (CH + 34) + 62; S = Image.new('RGB', (W, RH * len(ids) + 20), (246, 247, 250)); D = ImageDraw.Draw(S)
for n, i in enumerate(ids):
    line = next(l for l in SRC.splitlines() if f'id: "{i}"' in l); title = re.search(r'name: "([^"]+)"', line)[1]; cols = re.findall(r'"(\w+)"', re.search(r'colors: \[([^\]]*)\]', line)[1]); y = 16 + n * RH
    D.text((20, y), title, font=f(34, True), fill=(20, 24, 40)); y += 54
    for k, c in enumerate(cols): S.paste(cell('front-left', 'stand', [(i, shade(i, c))]), (20 + k * CW, y)); D.text((30 + k * CW, y + CH + 2), NAMES[c], font=f(20), fill=(60, 66, 84))
    for k, (d, fr, t) in enumerate((('left', '3', 'на шаге'), ('front-left', 'sit', 'за столом'), ('front-right', 'sofa', 'на диване'))): S.paste(cell(d, fr, [(i, shade(i, cols[0]))]), (20 + (5 + k) * CW, y)); D.text((30 + (5 + k) * CW, y + CH + 2), t, font=f(20), fill=(60, 66, 84))
    y += CH + 34
    for k, d in enumerate(SIDES): S.paste(cell(d, 'stand', [(i, shade(i, cols[0]))]), (20 + k * CW, y)); D.text((30 + k * CW, y + CH + 2), RU[k], font=f(20), fill=(60, 66, 84))
S.save(out); print(S.size)
