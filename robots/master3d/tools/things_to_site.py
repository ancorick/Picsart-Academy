"""The renders of the things (layers.py passes, renders/wear2/<id>) -> the site's sheets, frontend/public/piecesV2/wear:
  <id>.json          where each frame's pieces lie in the sheets, and where they go on the robot's picture
  <id>-s.webp        every frame at half the size: what the map shows
  <id>-stand.webp    standing, the eight sides at the whole size: the wardrobe
  <id>-<side>.webp   that side's other frames at the whole size: someone looked at closely
A thing has no colour of its own in them. For every pixel of a frame there is
  its shine: how it looks painted black (its lights stay), what is not painted as it is, its soft shadow on the robot, all
             with its share of the pixel as alpha, worked out so that laid over the robot's picture in sRGB it gives the render;
  its paint: how much light a paint of 1 adds there, in linear light: from the grey render less the black one;
  its second paint, where it has one (a deer, a number, a lit sole: wear.ts, second), the same for that colour;
  its depth: how near it is, the robot's own where there is only its shadow: what lies over what, whatever the side.
The site (v2/dress.js) and `dressed` here put them together: shine + colour x paint + second colour x second paint.
Run: python tools/things_to_site.py [id ...]"""
import json, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wear import things, LIST
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = os.path.join(os.path.dirname(os.path.dirname(R)), 'frontend')
W, S, OUT = os.path.join(R, 'renders', 'wear2'), os.path.join(R, 'renders', 'walk', 'frames'), os.path.join(F, 'public', 'piecesV2', 'wear')
SIDES = ['front', 'front-right', 'right', 'back-right', 'back', 'back-left', 'left', 'front-left']; DIAG = SIDES[1::2]
FRAMES = [(d, k) for d in SIDES for k in ('stand', *map(str, range(8)), 'coffee', *(('sit', 'sofa') if d in DIAG else ()))]
NEUTRAL = .5
dec = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
enc = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.maximum(l, 1e-9) ** (1 / 2.4) - .055)
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
name = lambda d, k: f'{d}-' + ('walk' + k if k.isdigit() else k)
BOX = json.load(open(os.path.join(R, 'renders', 'wear', 'box.json')))       # where the robot's own pictures were cut
origin = lambda d, k: BOX[d if k == 'stand' or k.isdigit() else f'{d} {k}']


def load(p, n, o, straight=False):
    """a render at the site's size (n 2) or half of it (n 4), its pixels counted from the robot's picture's corner o;
    returns it premultiplied, and the pixel its first one is"""
    a = np.asarray(Image.open(p).convert('RGBA')).astype(np.float32) / 255
    a = a.copy(); a[..., :3] *= a[..., 3:]
    x, y = (2 * o[0]) % n, (2 * o[1]) % n; a = a[y:, x:]; h, w = a.shape[0] // n, a.shape[1] // n
    return a[:h * n, :w * n].reshape(h, n, w, n, 4).mean((1, 3)), ((x - 2 * o[0]) // n, (y - 2 * o[1]) // n)


def spread(v, on):
    """v outside `on` filled smoothly from what is round it: halved and halved again, and back (nothing for the sheet to keep)"""
    on = on.astype(np.float32); v = v * on[..., None]
    if max(on.shape) < 3 or on.min() >= 1: return v / np.maximum(on, 1e-6)[..., None]
    h, w = on.shape; H_, W_ = (h + 1) // 2, (w + 1) // 2; q = lambda t: np.pad(t, [(0, H_ * 2 - h), (0, W_ * 2 - w)] + [(0, 0)] * (t.ndim - 2)).reshape(H_, 2, W_, 2, *t.shape[2:]).sum((1, 3))
    d, n = q(on), q(v); low = spread(n / np.maximum(d, 1e-6)[..., None], np.minimum(d, 1.))
    y, x = (np.arange(h) - .5) / 2, (np.arange(w) - .5) / 2; y0, x0 = np.clip(np.floor(y).astype(int), 0, H_ - 1), np.clip(np.floor(x).astype(int), 0, W_ - 1); y1, x1 = np.minimum(y0 + 1, H_ - 1), np.minimum(x0 + 1, W_ - 1); fy, fx = np.clip(y - y0, 0, 1)[:, None, None], np.clip(x - x0, 0, 1)[None, :, None]
    up = (low[y0][:, x0] * (1 - fx) + low[y0][:, x1] * fx) * (1 - fy) + (low[y1][:, x0] * (1 - fx) + low[y1][:, x1] * fx) * fy
    return (v + up * (1 - on)[..., None]).astype(np.float32)


def split(d, k, i, n):
    """a, shine, paint, depth, where the paint is sure, second paint of the thing i in a frame"""
    o, f = origin(d, k), f'{d}_{k}'; at = lambda p: load(p, n, o)
    B, c = at(os.path.join(S, f + '.png')); N, K, z = (at(os.path.join(W, i, f + e + '.png'))[0] for e in ('', '.k', '.z')); zb = at(os.path.join(W, '_robot', f + '.png'))[0]
    g = os.path.join(W, i, f + '.m.png'); m = at(g)[0][..., 3] if os.path.exists(g) else z[..., 3]
    g = os.path.join(W, i, f + '.g.png'); G = at(g)[0] if os.path.exists(g) else None
    # (outside what was rendered nothing changes)
    bx = json.load(open(os.path.join(W, i, 'box.json')))[f]; h, w = m.shape; q = 2 / n; ox, oy = (c[0] * n + 2 * o[0]) / n, (c[1] * n + 2 * o[1]) / n; H_, W_ = 560 * q, 400 * q
    t0, t1, l0, l1 = int(np.ceil((1 - bx[3]) * H_ - oy)) + 1, int((1 - bx[1]) * H_ - oy) - 1, int(np.ceil(max(bx[0] * W_ - ox, 0))) + 1, int(bx[2] * W_ - ox) - 1; keep = np.zeros((h, w), bool); keep[t0:t1, l0:l1] = 1
    # (a soft shadow is not cut off at the edge of what was rendered: it goes out before it)
    Y, X = np.mgrid[:h, :w]; soft = 40 * q; far_ = lambda v, end: np.where(end, 1., np.clip(v / soft, 0, 1)); out = np.minimum(np.minimum(far_(Y - t0, bx[3] >= 1), far_(t1 - Y, bx[1] <= 0)), np.minimum(far_(X - l0, bx[0] <= 0), far_(l1 - X, bx[2] >= 1))); out = out * out * (3 - 2 * out)
    if bx[3] >= 1: keep[:2] = keep[2:3]
    N, K, G = (v if v is None else np.where(keep[..., None], v, B) for v in (N, K, G)); m = m * keep
    b, ba, on, nn, kk = B[..., :3], B[..., 3], m > .004, N[..., :3], K[..., :3]; need = [m]
    for v in (nn, kk) if G is None else (nn, kk, G[..., :3]): need += [(1 - v / np.maximum(b, 1e-4)).max(-1).clip(0, 1), ((v - b) / np.maximum(1 - b, 1e-3)).max(-1).clip(0, 1)]
    if not os.path.exists(g):      # (lighter than the robot under it: only the thing itself; at its edges the robot's own grain)
        for j in range(2, len(need), 2): need[j] = need[j] * step(m, .5, .9)
    edge = np.where(ba < .995, (N[..., 3] - ba) / np.maximum(1 - ba, .005), 0).clip(0, 1) * ((.98 - ba) / .2).clip(0, 1)      # (where the robot's own outline is all but whole it is not taken along)
    # (the shadow: what is under two of 255 darker is the render's grain, not a shadow)
    shade = need[1] * step((b - nn).max(-1), .010, .028) * ba * out
    a = np.where(on, np.maximum.reduce(need + [edge]), shade)
    a = np.minimum(a, np.maximum(m, edge + .12 / np.maximum(1 - ba, .04)))
    under = (1 - a)[..., None] * b; s = np.clip(np.where(on[..., None], kk, nn) - under, 0, a[..., None]); t = np.clip(nn - under, 0, a[..., None]); q = np.maximum(a, 1e-5)[..., None]
    light = lambda t: ((dec(t / q) - dec(s / q)) / NEUTRAL).mean(-1).clip(0, 2) * on
    e = light(t); e[e < .004] = 0; e2 = None if G is None else light(np.clip(G[..., :3] - under, 0, a[..., None])); e2 = e2 if e2 is None else np.where(e2 < .004, 0, e2)
    a = np.where(a < np.where(on, 1.5, 4.) / 255, 0, a); zt = z[..., :1] / np.maximum(z[..., 3:], 1e-5); zr = zb[..., :1] / np.maximum(zb[..., 3:], 1e-5)
    hard = z[..., 3] > .35; body = ~hard & (zb[..., 3] > .35); depth = spread(np.where(hard[..., None], zt, zr), hard | body)[..., 0]
    # (where the paint is known: on the thing itself; and in its shadow, a pixel from it on, where there is none)
    near = np.max([np.roll(on, d, x) for d, x in ((0, 0), (1, 0), (-1, 0), (1, 1), (-1, 1))], 0); far = (a > 0) & ~near
    return a, s / q, np.where(far, 0, e), depth, c, np.where(far, 1, np.clip(m / .5, 0, 1) ** 2), e2 if e2 is None else np.where(far, 0, e2)


def pack(fr, width):
    """pieces -> a sheet: rows, the tallest first"""
    B = sorted(((im.shape[0], im.shape[1], key, j, im) for key, ims in fr.items() for j, im in enumerate(ims) if im is not None), key=lambda t: (-t[0], -t[1])); x = y = row = 0; at = {}
    for h, w, key, j, im in B:
        if x + w > width: x, y, row = 0, y + row, 0
        at[key, j] = (x, y); row = max(row, (h + 3) // 2 * 2); x += (w + 3) // 2 * 2
    A = np.zeros((y + row, width, 4), np.uint8)
    for h, w, key, j, im in B: X, Y = at[key, j]; A[Y:Y + h, X:X + w] = im
    return A[:, :max(at[key, j][0] + w for h, w, key, j, im in B)], at


u8 = lambda v: (v * 255 + .5).clip(0, 255).astype(np.uint8)
grey = lambda v: np.dstack([u8(v)] * 3 + [np.full(v.shape, 255, np.uint8)])


def pieces(d, k, i, n):
    a, s, e, z, c, sure, e2 = split(d, k, i, n); ys, xs = np.where(a > 0)
    if len(ys) < 4 or a.max() < .03: return None
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1; x1 += (x1 - x0) % 2; y1 += (y1 - y0) % 2; pad = lambda v: np.pad(v, [(0, max(0, y1 - v.shape[0])), (0, max(0, x1 - v.shape[1]))] + [(0, 0)] * (v.ndim - 2))[y0:y1, x0:x1]
    a, s, e, z, sure = map(pad, (a, s, e, z, sure)); e2 = e2 if e2 is None else pad(e2); s = spread(s, a > .04); h, w = a.shape
    P_ = lambda e: None if e is None or e.max() < .01 else grey(np.sqrt(spread(e[..., None], sure)[..., 0] / 2)); Z = grey(z.reshape(h // 2, 2, w // 2, 2).mean((1, 3)))
    return [np.dstack([u8(s), u8(a)]), P_(e), Z] + ([] if e2 is None else [P_(e2)]), [int(x0 + c[0]), int(y0 + c[1]), int(w), int(h)]


def thing(i):
    os.makedirs(OUT, exist_ok=True); J, size = {}, {}
    def sheet(file, frames, n, key, width, q, aq=92):
        fr, box = {}, {}
        for d, k in frames:
            if (r := pieces(d, k, i, n)): fr[name(d, k)], box[name(d, k)] = r
        if not fr: return
        A, at = pack(fr, width); p = os.path.join(OUT, f'{i}-{file}.webp'); Image.fromarray(A, 'RGBA').save(p, quality=q, alpha_quality=aq, method=6); size[file] = os.path.getsize(p)
        for f, b in box.items(): J.setdefault(key, {})[f] = b + [v for j in range(len(fr[f])) for v in at.get((f, j), (-1, -1))]
    have = [t for t in FRAMES if os.path.exists(os.path.join(W, i, f'{t[0]}_{t[1]}.z.png'))]
    sheet('s', have, 4, 's', 1536, 74, 73);      # (what a phone loads: a quarter lighter so, within 4 of 255)
    sheet('stand', [t for t in have if t[1] == 'stand'], 2, 'f', 1536, 90)
    for d in SIDES: sheet(d, [t for t in have if t[0] == d and t[1] != 'stand'], 2, 'f', 1536, 84)
    open(os.path.join(OUT, f'{i}.json'), 'w', encoding='utf8').write(json.dumps(J, separators=(',', ':'))); size['json'] = os.path.getsize(os.path.join(OUT, f'{i}.json')); return i, size


# ---------- the same as the site does with them (v2/dress.js), to check it ----------
SHEETS = {}
def sheet_of(i, file):
    if (i, file) not in SHEETS: SHEETS[i, file] = np.asarray(Image.open(os.path.join(OUT, f'{i}-{file}.webp')).convert('RGBA')).astype(np.float32) / 255 if file != 'json' else json.load(open(os.path.join(OUT, f'{i}.json')))
    return SHEETS[i, file]


ON = {t['id']: t['on'] for t in things()}
FLAG = lambda w: {t['id'] for t in things() if re.search(r'id: "%s".*%s: true' % (t['id'], w), open(LIST, encoding='utf8').read())}
HOODS, HAIR = FLAG('hood'), FLAG('hair')
LEGS = {t['id'] for t in things() if t['on'] == 'bottom' or re.search(r'id: "%s".*also: \["bottom"' % t['id'], open(LIST, encoding='utf8').read())}
SOFT = .03
def keep_of(t, u, behind):
    """dress.js's keepOf: what is under t shows when it is nearer than it by so much (h)"""
    a, b = ON.get(t), ON.get(u); head = ('eyes', 'head', 'earrings')
    if a == 'ears': return .12 if b != 'head' else 0. if u in HAIR else -.1
    if a in head and b in head: return 9.
    if t in LEGS and b == 'feet': return .12
    if a == 'bottom' and b == 'top': return .16
    if a == 'necklace' and u in HOODS: return -.08 if behind else .045
    if b == 'top' and (a == 'necklace' or a == 'back' and u not in HOODS): return .08
    if t == 'scarf' and u in HOODS: return .2
    if t == 'tie' and u == 'shirt': return 0.
    return .045


def dressed(d, k, wear, small=False):
    """wear: [(id, (r, g, b))] in the list's order (r, g, b, r, g, b: its second colour too) -> (picture premultiplied, its corner on the robot's picture)"""
    n = name(d, k); b = np.asarray(Image.open(os.path.join(F, 'public', 'piecesV2', f'master3d-{n}.webp')).convert('RGBA')).astype(np.float32) / 255; b = b.copy(); b[..., :3] *= b[..., 3:]
    if small: b = np.pad(b, ((0, b.shape[0] % 2), (0, b.shape[1] % 2), (0, 0))); b = b.reshape(b.shape[0] // 2, 2, b.shape[1] // 2, 2, 4).mean((1, 3))
    L = [(i, c, r) for i, c in wear if (r := sheet_of(i, 'json')['s' if small else 'f'].get(n))]
    x0, y0 = min([0] + [r[0] for *_, r in L]), min([0] + [r[1] for *_, r in L]); x1, y1 = max([b.shape[1]] + [r[0] + r[2] for *_, r in L]), max([b.shape[0]] + [r[1] + r[3] for *_, r in L])
    o = np.zeros((y1 - y0, x1 - x0, 4)); o[-y0:b.shape[0] - y0, -x0:b.shape[1] - x0] = b; Z = np.full(o.shape[:2], -9.); who = np.zeros(o.shape[:2], int)
    for n_, (i, c, (x, y, w, h, kx, ky, ex, ey, zx, zy, *two)) in enumerate(L):
        A = sheet_of(i, 's' if small else 'stand' if k == 'stand' else d); s = A[ky:ky + h, kx:kx + w]; a = s[..., 3]; col = s[..., :3]
        for (px, py), cc in (((ex, ey), c[:3]), ((two or (-1, -1)), c[3:] or (0, 0, 0))):
            if px >= 0: col = enc(np.clip(dec(col) + 2 * A[py:py + h, px:px + w, :1] ** 2 * dec(np.array(cc) / 255), 0, 1))
        z = np.asarray(Image.fromarray(A[zy:zy + h // 2, zx:zx + w // 2, 0]).resize((w, h), Image.BILINEAR)) * 2.6; q = np.s_[y - y0:y - y0 + h, x - x0:x - x0 + w]; zz = Z[q]
        keep = np.array([keep_of(i, u, d.startswith('back')) for u, *_ in L])[who[q]]; v = np.where(zz < -5, 1, np.clip((z - zz + keep + SOFT) / SOFT, 0, 1)); a = a * v
        o[q] = np.dstack([col * a[..., None], a]) + (1 - a[..., None]) * o[q]; Z[q] = np.where(a > .5, np.maximum(zz, z), zz); who[q] = np.where(a > .5, n_, who[q])
    return o, (x0, y0)


if __name__ == '__main__':
    ids = sys.argv[1:] or [t['id'] for t in things()]
    with ProcessPoolExecutor(min(6, len(ids))) as ex:
        for i, s in ex.map(thing, ids): print(f'{i:12s}', 'map', s.get('s', 0) // 1024, 'KB  stand', s.get('stand', 0) // 1024, 'KB  close', sum(v for k, v in s.items() if k in SIDES) // 1024, 'KB  json', s['json'] // 1024, 'KB')
