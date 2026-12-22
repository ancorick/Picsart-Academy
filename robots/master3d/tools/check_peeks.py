"""Does the robot come through a thing anywhere? Of every frame rendered (layers.py passes): the pixels of the robot closed in
by the thing on all sides and lying as near as the thing itself does there (a hand before it lies nearer, and is right).
And is a thing cut off anywhere by the edge of what was rendered (box.json)?
python tools/check_peeks.py <id ...>"""
import json, os, sys
import numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from things_to_site import W, FRAMES, spread
half = lambda p: (lambda a: a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, 4).mean((1, 3)))(np.asarray(Image.open(p).convert('RGBA')).astype(np.float32) / 255)


def grow(m, n, f):
    for _ in range(n): m = f([m, np.roll(m, 1, 0), np.roll(m, -1, 0), np.roll(m, 1, 1), np.roll(m, -1, 1)], 0)
    return m


def one(a):
    i, d, k = a; p = os.path.join(W, i, f'{d}_{k}.z.png')
    if not os.path.exists(p): return None
    z, r = half(p), half(os.path.join(W, '_robot', f'{d}_{k}.png')); m = z[..., 3] > .5; shut = grow(grow(m, 4, np.max), 4, np.min) & (z[..., 3] < .3) & (r[..., 3] > .9)
    if not shut.any(): return i, f'{d}_{k}', 0, None
    t = spread(z[..., :1], m)[..., 0]; bad = shut & (np.abs(r[..., 0] - t) < .035 / 2.6); n = int(bad.sum()); y, x = np.argwhere(bad)[0] if n else (0, 0); return i, f'{d}_{k}', n, (int(x), int(y))


def cut(a):
    i, d, k = a; p = os.path.join(W, i, f'{d}_{k}.z.png')
    if not os.path.exists(p): return None
    A = np.asarray(Image.open(p).convert('RGBA'))[..., 3]; h, w = A.shape; x0, y0, x1, y1 = json.load(open(os.path.join(W, i, 'box.json')))[f'{d}_{k}']
    n = 0
    for v, a0, a1 in ((A.max(0), x0 * w, x1 * w), (A.max(1)[::-1], y0 * h, y1 * h)):
        on = np.where(v > 40)[0]
        if len(on): n += int(a0 > 0 and on[0] < a0 + 2.5) + int(a1 < len(v) and on[-1] > a1 - 3.5)
    return (i, f'{d}_{k}') if n else None


if __name__ == '__main__':
    with ProcessPoolExecutor(5) as ex:
        C = [r for r in ex.map(cut, [(i, d, k) for i in sys.argv[1:] for d, k in FRAMES], chunksize=8) if r]
        R = [r for r in ex.map(one, [(i, d, k) for i in sys.argv[1:] for d, k in FRAMES], chunksize=8) if r]
    for i in sys.argv[1:]:
        q = [r for r in R if r[0] == i]; print(i, 'frames', len(q), 'with holes', sum(r[2] > 3 for r in q), sorted([r[1:] for r in q if r[2] > 3], key=lambda r: -r[1])[:12])
    print('CUT OFF:', C or 'none')
