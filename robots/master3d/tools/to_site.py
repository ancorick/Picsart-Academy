"""The renders (twice the site's size) -> the site's pictures, frontend/piecesV2:
  renders/walk/frames            -> master3d-<direction>-<stand|walk0..7>.webp and their lines of house-pieces.js
  renders/wear/<id>, <id>.mask   -> master3d-<direction>-<frame>.<id>.webp, a layer for each thing of the list (v2/wear.js)
All the pictures of a direction, the layers too, are cut by one box (each of the poses by its own), so they are of one size and one anchor (the robot's
point on the floor) is right for all of them; a thing that reaches out makes the box of them all bigger.
A layer is worked out so that, laid over the robot's picture as a browser lays it (in sRGB, premultiplied), it gives the
render of the robot in the thing: L = F - (1 - a) B, F the robot in it, B the robot alone. a is the thing's own share of
the pixel (the mask pass: the robot cuts out what it hides), on the robot round it how much darker the thing's shadow
makes it, and at the robot's edge against the thing what the edge needs to have no light or dark line.
Run: python to_site.py
NOT AS IT STANDS (2026-12-22): it asks for renders/wear/<id> of every thing in v2/wear.js, and the things have been made
otherwise since (layers.py, things_to_site.py): only the first tuxedo and headphones are there. Before the robot's own
pictures are made anew: no ids, and each direction's box taken from renders/wear/box.json and house-pieces.js as they are,
not worked out: another box would shift every thing on the robot."""
import json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear import things
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = os.path.join(R, 'renders', 'walk', 'frames'); W = os.path.join(R, 'renders', 'wear')
F = os.path.join(os.path.dirname(os.path.dirname(R)), 'frontend'); KS = ['stand', *map(str, range(8))]
POSES = {'coffee': None, 'sit': ('front-left', 'front-right', 'back-left', 'back-right'), 'sofa': ('front-left', 'front-right', 'back-left', 'back-right')}   # (None: every side)


def half(p):
    """at the site's size, premultiplied"""
    a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float64) / 255
    a[..., :3] *= a[..., 3:]; h, w = a.shape[:2]
    return a.reshape(h // 2, 2, w // 2, 2, 4).mean((1, 3))


def picture(a):
    a = a.copy(); a[..., :3] /= np.maximum(a[..., 3:], 1e-6); a[a[..., 3] < 1.5 / 255] = 0
    return Image.fromarray((a * 255 + .5).clip(0, 255).astype(np.uint8), 'RGBA')


step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def layer(B, G, m):
    """B: the robot, G: in the thing (premultiplied), m: the thing's share of each pixel"""
    b, g, ba, ga = B[..., :3], G[..., :3], B[..., 3], G[..., 3]
    dark = (1 - g / np.maximum(b, 1e-4)).max(-1).clip(0, 1); light = ((g - b) / np.maximum(1 - b, 1e-3)).max(-1).clip(0, 1)
    on = m > .004
    edge = np.where(ba < .995, (ga - ba) / np.maximum(1 - ba, .005), 0).clip(0, 1)
    # (the shadow: what is under two of 255 darker is the render's grain, not a shadow)
    shade = dark * step((b - g).max(-1), .007, .018) * ba
    a = np.where(on, np.maximum.reduce([m, dark, light, edge]), shade)
    # (where the robot itself covers only a part of the pixel, the layer covers no more than the render does, 12% over it at
    # most: a shadow there worked out from next to nothing would be a black dot beside the robot)
    a = np.minimum(a, np.maximum(m, edge + .12 / np.maximum(1 - ba, .04)))
    c = np.minimum(np.maximum(g - (1 - a)[..., None] * b, 0), a[..., None])
    return np.concatenate([c, a[..., None]], -1)


def over(L, B): return L + (1 - L[..., 3:]) * B


def direction(a):
    d, at, ids, KS = a; f = lambda p, k: half(os.path.join(p, f'{d}_{k}.png')); im = {}
    for k in KS:
        im[k, None] = B = f(S, k)
        for i in ids: im[k, i] = layer(B, f(os.path.join(W, i), k), f(os.path.join(W, i + '.mask'), k)[..., 3])
    b = np.array([picture(q).getchannel('A').getbbox() for q in im.values()])
    assert b[:, 0].min() > 0 and b[:, 1].min() > 0 and b[:, 2].max() < 400 and b[:, 3].max() < 560, d
    x0, y0, x1, y1 = b[:, 0].min() - 1, b[:, 1].min() - 1, b[:, 2].max() + 1, b[:, 3].max() + 1; lines, size = [], {}
    for (k, i), q in im.items():
        n = f'master3d-{d}-' + ('walk' + k if k.isdigit() else k); p = os.path.join(F, 'piecesV2', n + (f'.{i}' if i else '') + '.webp')
        picture(q).crop((x0, y0, x1, y1)).save(p, quality=92 if i else 90, alpha_quality=100 if i else 95, method=6); size[i] = size.get(i, 0) + os.path.getsize(p)
        # (sitting, the point it is put by is under its feet, wherever they are: its seat is lifted from the floor on the map)
        if not i: lines.append(re.sub(r'(\d)\.0\b', r'\1', f'  "{n}": {{ anchor: [{at[0] - x0:.1f}, {y1 - y0 - 1 if k in ('sit', 'sofa') else at[1] - y0:.1f}], file: "{n}.webp", h: {y1 - y0}, w: {x1 - x0} }},\n'))
    return d + ('' if len(KS) > 1 else ' ' + KS[0]), (int(x1 - x0), int(y1 - y0)), lines, size, [int(x0), int(y0)]


if __name__ == '__main__':
    at = json.load(open(os.path.join(S, 'at.json'))); ids = [t['id'] for t in things()]; lines, total, box = [], {}, {}
    with ProcessPoolExecutor(6) as ex:
        for d, wh, l, size, o in ex.map(direction, [(d, at[d], ids, ks) for d in at for ks in (KS, *([p] for p, ways in POSES.items() if not ways or d in ways))]):
            print(d, wh); lines += l; box[d] = o
            for i, n in size.items(): total[i] = total.get(i, 0) + n
    json.dump(box, open(os.path.join(W, 'box.json'), 'w'))   # where each direction's box begins (check_layers.py)
    p = os.path.join(F, 'house-pieces.js'); s = re.sub(r'  "master3d-[^\n]*\n', '', open(p, encoding='utf8', newline='').read()); i = s.index('  "meeting-table"')
    open(p, 'w', encoding='utf8', newline='').write(s[:i] + ''.join(sorted(lines)) + s[i:])
    print({(i or 'robot'): f'{n // 1024} KB' for i, n in total.items()})
