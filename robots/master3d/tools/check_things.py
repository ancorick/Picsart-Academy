"""The things as the site lays and colours them, against whole renders of the same from Blender (layers.py direct):
  python tools/check_things.py list <file.json>     what to render: every trial colour, every risky set
  python tools/check_things.py <file.json> <out>    numbers, and pictures: laid by the site / Blender / the difference x5
The error is the greatest of the three colours', of 255, over what is worn; on a light and on a dark floor, the worse."""
import json, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from things_to_site import LIST, dressed, load, origin, W, F, dec, enc
SRC = open(LIST, encoding='utf8').read() + open(os.path.join(F, 'src', 'config', 'wear.ts'), encoding='utf8').read()
SHADES = {m[1]: m[2] for m in re.finditer(r'^\s*(\w+): \["[^"]+", "(#\w{6})"\]', SRC, re.M)}
# (a shade of wear.ts as r, g, b; "*1.7": lighter still, by so much in linear light: past 255 then, as things_to_site.py takes it)
rgb = lambda h: tuple(float(np.sign(v) * (255 * enc(dec(v) * float(h[8:] or 1)))) for v in (int(h[k:k + 2], 16) / 255 for k in (1, 3, 5)))
OVER = {m[1]: int(m[2]) for m in re.finditer(r'\{ id: "([\w-]+)", name: "[^"]+", on: "\w+", over: (\d+)', SRC)}


def shade(i, c):
    """the thing's colour c as r, g, b; and those of its second paint, if it has one"""
    line = next(l for l in SRC.splitlines() if f'id: "{i}"' in l); part = lambda n: dict(re.findall(r'(?:"")?(\w*)"?: "(#[^"]+)"', m[1])) if (m := re.search(n + r': \{([^}]*)\}', line)) else {}
    t, w = part('tint'), part('second'); return rgb(t.get(c) or SHADES[c]) + (rgb(w.get(c) or w.get('') or '#ececf0') if w else ())


ONE = ['jeans:blue', 'hoodie:black', 'tuxedo:burgundy', 'tee:yellow', 'shirt:red', 'deer-sweater:green', 'jersey:orange', 'lights:pink', 'rain-boots:yellow', 'sunglasses:gold', 'wings:gold', 'santa:red', 'bangs:blond', 'pearls:pink', 'crown:gold', 'halo:sky']
SETS = ['hoodie:sky backpack:violet', 'denim-jacket:blue chain:gold', 'skirt:pink bag:brown', 'beanie:yellow headphones:black', 'gloves:red bracelets:gold', 'bangs:chestnut headphones:white', 'winter-boots:brown jeans:grey', 'winter-boots:brown shorts:beige',
        'tee:white overalls:blue scarf:red', 'shirt:blue trousers:grey tie:burgundy shoes:black', 'lights:black cargo:khaki bomber:red chain:silver sunglasses:gold cap:black']
if __name__ == '__main__' and sys.argv[1] == 'list':
    parse = lambda s: {i: shade(i, c) for i, c in (w.split(':') for w in s.split())}
    json.dump([dict(tag='wear2/_one', frames=['front-left_stand', 'back-left_2'], sets={s.replace(':', '-'): parse(s) for s in ONE}),
               dict(tag='wear2/_sets', frames=['front-left_stand', 'left_3', 'back-left_5', 'front-left_sit', 'back-right_sofa', 'front_coffee'], sets={s.replace(':', '-').replace(' ', '+'): parse(s) for s in SETS})], open(sys.argv[2], 'w'))
    sys.exit()
font = ImageFont.truetype('segoeui.ttf', 15)
for job in json.load(open(sys.argv[1])) if __name__ == '__main__' else ():
    for name, what in job['sets'].items():
        tiles = []; res = []
        for f in job['frames']:
            d, k = f.rsplit('_', 1); wear = sorted(what.items(), key=lambda t: OVER[t[0]]); G, c = load(os.path.join(os.path.dirname(W), job['tag'], name, f + '.png'), 2, origin(d, k))
            L, (x0, y0) = dressed(d, k, wear); g = np.zeros_like(L); gy, gx = -c[1] + y0, -c[0] + x0; q = G[max(gy, 0):gy + L.shape[0], max(gx, 0):gx + L.shape[1]]; g[max(-gy, 0):max(-gy, 0) + q.shape[0], max(-gx, 0):max(-gx, 0) + q.shape[1]] = q
            B, _ = dressed(d, k, []); b = np.zeros_like(L); b[-y0:B.shape[0] - y0, -x0:B.shape[1] - x0] = B; on = np.abs(g - b).max(-1) > .03
            er = np.max([np.abs((L[..., :3] + (1 - L[..., 3:]) * bg) - (g[..., :3] + (1 - g[..., 3:]) * bg)).max(-1) * 255 for bg in (np.array([.93, .94, .96]), np.array([.16, .16, .18]))], 0)
            res.append((er[on].mean(), np.percentile(er[on], 95), (er > 60).sum())); bg = np.array([.59, .67, .75]); tiles.append(np.concatenate([L[..., :3] + (1 - L[..., 3:]) * bg, g[..., :3] + (1 - g[..., 3:]) * bg, np.repeat((er / 51).clip(0, 1)[..., None], 3, -1)], 0))
        print(f'{name:70s}', '  '.join(f'{a:4.1f}/{p:3.0f}/{n:4d}' for a, p, n in res), flush=True)
        H_ = max(t.shape[0] for t in tiles); I = np.concatenate([np.pad(t, ((0, H_ - t.shape[0]), (0, 6), (0, 0))) for t in tiles], 1); os.makedirs(sys.argv[2], exist_ok=True); Image.fromarray((I * 255).clip(0, 255).astype(np.uint8)).save(os.path.join(sys.argv[2], name + '.png'))
