"""The wardrobe: geometry of the things of wear.js made after the tuxedo and the headphones (wear.py, which runs these too),
numpy only, on the forms of geo.py: what they are made with. The things are in modules by category (tops, bottoms, shoes,
extras, hats, jewels). Each function is named by its thing's id ("-" as "_") and returns {part: (mesh, on, material, side)}
as wear.py's do ('_tuck': the hem of what hides the legs, walk.py); on may also be 'Leg' (a shoe: goes with the leg's own bending, a mirrored copy on the other with side 1) and
'Pants', 'Skirt' (one mesh of both legs and the hips: walk.py bends it)."""
import os
import numpy as np
from geo import P, A, nrm, smin, smax, lathe, fillet, dens, frame, slope, closed_strip, Polar, vnormals, grad, ell, tube, rcone, leg_f, grid_faces
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
T = Polar(P['torso_front'], P['torso_side'], P['torso_z'], P['torso_y'], P['torso_n'])
H = Polar(P['helmet_front'], P['helmet_side'], P['helmet_z'], 0, P['helmet_n'], P['helmet_shear'])
bump = lambda x, w: np.exp(-(x / w) ** 2)


# ---------- helpers ----------
DRAFT = float(os.environ.get('DRAFT') or 1)      # (coarser meshes for quick looks: DRAFT=1.6 python wear.py ...)


def mesh(f, lo, hi, h, relax=12):
    """geo.py's mesh, worked out near the surface only: the space in blocks, those a surface cannot be in are not looked into"""
    import geo
    h, relax = h * DRAFT, min(relax, 6) if DRAFT == 1 else 2
    lo, hi = A(*lo), A(*hi); N = np.ceil((hi - lo) / h).astype(int) + 1; B = 10; M = -(-N // B)
    F = np.empty(N, np.float32)
    c = [lo[i] + h * (np.arange(M[i]) * B + (B - 1) / 2) for i in range(3)]; C = np.stack(np.meshgrid(*c, indexing='ij'), -1).reshape(-1, 3); r = h * B * 3 ** .5 / 2
    q = np.stack([f(C + r / 3 ** .5 * np.array(e)) for e in ((0, 0, 0), *((i, j, k) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)))]); on = (np.abs(q).min(0) < 1.25 * r) | (q.min(0) < 0) & (q.max(0) > 0)
    I = np.stack(np.meshgrid(*map(np.arange, M), indexing='ij'), -1).reshape(-1, 3)
    for i, v in zip(I[~on], q[0][~on]): a = i * B; F[a[0]:a[0] + B, a[1]:a[1] + B, a[2]:a[2] + B] = v
    o = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing='ij'), -1).reshape(-1, 3)
    for J in np.array_split(I[on], max(1, on.sum() // 400)):
        k = (J[:, None] * B + o[None]).reshape(-1, 3); ok = (k < N).all(1); k = k[ok]; F[tuple(k.T)] = f(lo + h * k)
    return geo.mesh(f, lo, hi, h, relax, F)


def join(ms):
    V, N_, F, k = [], [], [], 0
    for m in ms:
        V.append(m['v']), N_.append(m['n']), F.append(m['f'] + k)
        k += len(m['v'])
    return dict(v=np.concatenate(V), n=np.concatenate(N_), f=np.concatenate(F))


def ruffle(m, f):
    """a mesh moved along its normals by f(v): folds"""
    v = m['v'] + m['n'] * f(m['v'])[:, None]
    return dict(v=v, n=vnormals(v, m['f']), f=m['f'])


def along(path, up, ra, rb, n=20, closed=False, m=2.):
    """a cord along a path: ra across, rb towards `up` (a direction for every point)"""
    p = np.asarray(path, float); k = len(p)
    tg = nrm(np.roll(p, -1, 0) - np.roll(p, 1, 0)) if closed else nrm(np.gradient(p, axis=0))
    u = np.broadcast_to(np.asarray(up, float), p.shape); u = nrm(u - tg * (u * tg).sum(-1, keepdims=True)); w = np.cross(tg, u)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False); q = (np.abs(np.cos(a)) ** m + np.abs(np.sin(a)) ** m) ** (-1 / m)
    ra, rb = (np.broadcast_to(np.asarray(x, float), (k,)) for x in (ra, rb))
    if not closed:      # (the ends rounded off)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; e = np.minimum(s, s[-1] - s); r = np.minimum(ra, rb)
        c = np.sqrt(np.clip(1 - (1 - np.clip(e / r, 0, 1)) ** 2, .0025, 1)); ra, rb = ra * c, rb * c
    S = p[None] + (q * np.cos(a))[:, None, None] * (w * ra[:, None])[None] + (q * np.sin(a))[:, None, None] * (u * rb[:, None])[None]
    if not closed: return closed_strip(S, p[0], p[-1])
    v = S.reshape(-1, 3); i = np.arange(n); j = np.arange(k); I, J = np.meshgrid(i, j, indexing='ij'); I2, J2 = (I + 1) % n, (J + 1) % k
    f = np.stack([I * k + J, I2 * k + J, I2 * k + J2, I * k + J2], -1).reshape(-1, 4); nn = vnormals(v, f)
    if ((v - np.repeat(p[None], n, 0).reshape(-1, 3)) * nn).sum() < 0: f = f[:, ::-1]; nn = -nn
    return dict(v=v, n=nn, f=f)


def spread(p, step):
    """a polyline with its points evenly `step` apart, or so"""
    p = np.asarray(p, float); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; n = max(4, int(round(s[-1] / step)))
    u = np.linspace(0, s[-1], n + 1); return np.stack([np.interp(u, s, p[:, i]) for i in range(3)], -1)


def lie(f, p, off=0.):
    """points put on the surface f = off, and its normals there"""
    p = np.asarray(p, float).copy()
    for _ in range(12):
        g = grad(f, p); p -= ((f(p) - off) / np.maximum((g * g).sum(-1), .05))[:, None] * g
    return p, nrm(grad(f, p))


def stitch(f, path, off=0., r=.0032, dash=.016, gap=.010):
    """a row of stitches along a path laid on f"""
    p, n = lie(f, spread(path, dash + gap), off); o = []
    for a, b, u in zip(p[:-1], p[1:], n):
        d = b - a; o.append(along(np.linspace(a, a + d * dash / (dash + gap), 5), u, r * 1.1, r * .8, 8))
    return join(o)


def curve(pts, n=40):
    """a smooth line through points (Catmull-Rom)"""
    p = np.asarray(pts, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for i in range(1, len(q) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = q[i - 1:i + 3]
        o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack([*o, p[-1:]])


# ---------- letters ----------
def letters(s, h, w):
    """2D: the distance to capital letters P and A, h high, strokes w wide, their middle at 0; below 0 inside"""
    seg = lambda x, z, a, b: (lambda t: np.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[1] - (b[1] - a[1]) * t))(np.clip(((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2), 0, 1))
    e, r = h / 2 - w / 2, w / 2; W = .62 * h

    def P_(x, z):
        x0 = -W / 2 + r; R = (h - w) * .28; zc = e - R; d = seg(x, z, (x0, -e), (x0, e)); xr = W / 2 - r - R
        top = np.minimum(seg(x, z, (x0, e), (xr, e)), seg(x, z, (x0, e - 2 * R), (xr, e - 2 * R))); arc = np.where(x > xr, np.abs(np.hypot(x - xr, z - zc) - R), 9.)
        return np.minimum.reduce([d, top, arc]) - r

    def A_(x, z):
        x = np.abs(x); W2 = W * .60; return np.minimum(seg(x, z, (0, e), (W2 - r * .4, -e)), seg(x, z, (0, -e * .42), (W2 * .68, -e * .42))) - r
    f = dict(P=P_, A=A_); step = W * 1.17
    return lambda x, z: np.minimum.reduce([f[c](x - (i - (len(s) - 1) / 2) * step, z) for i, c in enumerate(s)])


# ---------- what tops are made of ----------
def arm_axis():
    U = P['arm']; e, tp = A(*U['elb']), A(*U['top']); return e, tp, nrm(e - tp), np.linalg.norm(e - tp)


def long_sleeve(g=.022, blouse=.016, cuff=.013, rib=.0022, ribs=34, over=.043, cl=.070):
    """A sleeve to the hand: loose, gathered over a knitted cuff that holds the elbow's ring and covers it. Two parts: the
    sleeve and its cuff"""
    U = P['arm']; e, tp, ax, L = arm_axis(); ka, kb = U['a'] * 1.055 + g, U['b'] * 1.055 + g; cap = U['cap'] + g
    ca, cb = U['a'] * P['ring']['k'] + cuff, U['b'] * P['ring']['k'] + cuff; t0 = L + over - cl
    pr = [(np.sin(k) ** .97, -cap * np.cos(k)) for k in np.linspace(.03, np.pi / 2, 40)]
    for t in np.linspace(0, t0 + .010, 46)[1:]:
        s = t / (t0 + .010); q = blouse / ka
        r = 1 + q * bump(s - .74, .22) + .012 * np.sin(s * 23) * sm((s - .25) / .3) * sm((1 - s) / .12)
        end = sm((s - .86) / .14); pr.append((r * (1 - end) + (ca + .001) / ka * end * .985, t))
    pr += [(.80, t0 + .012)]
    m = lathe(pr, tp, ax, ka, kb, nu=168)
    x, y, z = frame(ax)

    def folds(v):
        q = v - tp; t = q @ ax; a = np.arctan2(q @ y, q @ x); s = np.clip(t / t0, -1, 1)
        lo = sm((s - .45) / .35) * sm((1.02 - s) / .12)
        return .0050 * lo * np.sin(5 * a + 9 * s) * np.sin(17 * s + 2 * np.sin(a)) + .0030 * lo * np.cos(26 * a) * sm((s - .84) / .1)
    m = slope(ruffle(m, folds), e, ax, L * .75)
    q = np.linspace(0, np.pi / 2, 8); r0 = 1.
    pc = [(.80, t0 - .004)] + [(r0 - .05 + .05 * np.sin(k), t0 - .004 + .010 * (1 - np.cos(k))) for k in q] + [(r0, t) for t in np.linspace(t0 + .010, L + over - .012, 9)] + [(r0 - .06 * (1 - np.cos(k)), L + over - .010 + .010 * np.sin(k)) for k in q] + [(.80, L + over)]
    c = lathe(pc, tp, ax, ca, cb, nu=ribs * 10)

    def rb(v):
        w = v - tp; a = np.arctan2(w @ y / cb, w @ x / ca); out = np.hypot(w @ y / cb, w @ x / ca) > .93; return rib * np.cos(ribs * a) * out
    return m, slope(ruffle(c, rb), e, ax, L * .75)


def armhole(g=.020):
    """the cloth over the shoulder's joint"""
    q = P['shoulder']; r = q['r'] + g
    return lathe(dens(fillet([(.01, q['t0']), (r, q['t0']), (r, q['t1'] + g * .5), (.01, q['t1'] + g * .5)], [0, .02, .075, 0], 9), .012), q['c'], q['n'], nu=144)


BANDZ = (.458, .520)      # the knitted band round the hips


def knit_band(g=.031, ribs=92, rib=.0022):
    z0, z1 = BANDZ

    def f(p):
        a = np.arctan2(p[..., 0], -(p[..., 1] - P['torso_y'])); q = T.f(p)
        return np.maximum(smax(q - g - rib * np.cos(ribs * a), np.abs(p[..., 2] - (z0 + z1) / 2) - (z1 - z0) / 2, .012), -q - .015)
    return mesh(f, (-.46, -.46, z0 - .02), (.46, .42, z1 + .02), .0034, relax=4)


def dye(m, k, add=None, second=None):
    """a mesh painted by its points: k times the colour, `add` (light, r g b, or none) of its own there, and so much of the
    thing's second colour"""
    n = len(m['v']); k = np.broadcast_to(np.asarray(k, float), (n,)); a = np.zeros((n, 3)) if add is None else np.asarray(add, float)
    m['k'] = np.repeat(k[:, None], 3, 1); m['add'] = np.broadcast_to(a, (n, 3)).copy()
    if second is not None: m['k2'] = np.repeat(np.broadcast_to(np.asarray(second, float), (n,))[:, None], 3, 1).copy()
    return m


def dec(c):
    """a screen's colour (0..255) as light"""
    c = np.asarray(c, float) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


mirror = lambda m: dict(m, v=m['v'] * A(-1, 1, 1), n=m['n'] * A(-1, 1, 1), f=m['f'][:, ::-1])


def plan(text, h, font='ariblk.ttf', gap=1.12, wide=1., res=420):
    """2D: the distance to words (a line each), h the height of a capital, their middle at 0; below 0 inside. The page is seen
    from the front: x to the right"""
    from PIL import Image, ImageDraw, ImageFont
    f = ImageFont.truetype(font, 400); cap = -f.getbbox('H', anchor='ls')[1]; k = h * res / cap; f = ImageFont.truetype(font, max(8, round(400 * k))); L = text.split('\n'); step = h * gap * res * 1.45
    W, H_ = int(max(f.getlength(t) for t in L) + 40), int(step * (len(L) - 1) + h * res + 60); im = Image.new('L', (W, H_)); d = ImageDraw.Draw(im); y0 = H_ / 2 - (step * (len(L) - 1) - h * res) / 2
    for i, t in enumerate(L): d.text((W / 2, y0 + i * step), t, font=f, fill=255, anchor='ms')
    a = np.asarray(im) > 127; e = np.argwhere((a != np.roll(a, 1, 0)) | (a != np.roll(a, 1, 1))).astype(np.float32) - .5; q = np.argwhere(np.ones_like(a)).astype(np.float32); D = np.empty(len(q), np.float32)
    for i in np.array_split(np.arange(len(q)), len(q) // 1500 + 1): D[i] = np.sqrt((((q[i, None] - e[None]) ** 2).sum(-1)).min(1))
    G = np.where(a.ravel(), -D, D).reshape(a.shape) / res

    def g(x, z):
        u, v = np.clip(x / wide * res + W / 2, 0, W - 1.001), np.clip(H_ / 2 - z * res, 0, H_ - 1.001); i, j = v.astype(int), u.astype(int); fi, fj = v - i, u - j
        d = (G[i, j] * (1 - fj) + G[i, j + 1] * fj) * (1 - fi) + (G[i + 1, j] * (1 - fj) + G[i + 1, j + 1] * fj) * fi
        return d + np.hypot(np.maximum(np.abs(x / wide) * res - W / 2, 0), np.maximum(np.abs(z) * res - H_ / 2, 0)) / res
    return g


# ---------- what the tops are made of, more ----------
round_ = lambda p: np.arctan2(p[..., 0], -(p[..., 1] - P['torso_y']))      # the way round the body, 0 in front


def hanging(p, z0=.57):
    """the body's form, but straight down from z0: a hem that is not drawn in"""
    q = np.array(p, float); q[..., 2] = np.maximum(q[..., 2], z0); return T.f(q)


def body_folds(p, low=.60, k=1.):
    """soft folds: from under the arms, and at the waist"""
    z = p[..., 2]; a = round_(p); arm = np.abs(np.abs(a) - 1.35)
    f = .0045 * bump(z - low - .03 * np.sin(2 * a + .6), .020) * np.sin(3 * a + .5) + .0050 * bump(arm - .55, .5) * np.sin((z - .55 * arm) * 46) * sm((z - .66) / .06) * sm((.93 - z) / .06)
    return k * f * (.2 + .8 * sm((np.abs(a) - .42) / .30))


def crew(off, wide=.024, rib=.0024, up=.012, r0=.226):
    """a round knitted collar lying on the body round the neck"""
    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; r = np.hypot(x, (y + .012) * .97); a = np.arctan2(x, -y); g = T.f(p)
        return np.maximum(smax(g - off - up - rib * np.cos(70 * a), np.maximum(np.abs(r - r0) - wide, .90 - z), .012), .004 - g)
    return mesh(f, (-.30, -.32, .93), (.30, .30, 1.13), .0034, relax=4)


def collar(poly_, off, thick=.012, stand=.0, gap=.010):
    """a turned-down collar: its leaf in front by its outline (|x|, z), a band of it behind the neck"""
    from wear import poly

    def f(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; g = T.f(p); r = np.hypot(x, y)
        a = np.maximum(poly(x, z, poly_), y - .02); b = np.maximum(.204 - r, np.maximum(-.06 - y, np.maximum(.955 + .030 * sm(x / .16) - .02 * sm((.05 - y) / .1) - z, r - .40)))
        t = off + thick + .012 * sm((y + .05) / .1) + stand * bump(r - .215, .03); return np.maximum(smax(g - t, smin(a, b, .02), .010), off - .012 - g)
    return f


def sleeve_ways(v):
    """of points of a sleeve: along the arm (0 at its top), and round it"""
    e, tp, ax, L = arm_axis(); x, y, _ = frame(ax); q = v - tp; return q @ ax, np.arctan2(q @ y, q @ x)


def short_sleeve(g=.024, end=.122, flare=.10, hem=.020):
    """a loose sleeve that ends over the elbow, open: it stands off the arm"""
    U = P['arm']; e, tp, ax, L = arm_axis(); ka, kb = U['a'] * 1.055 + g, U['b'] * 1.055 + g; cap = U['cap'] + g; k = lambda t: 1 + flare * sm((t + .02) / (end + .02))
    pr = [(np.sin(q) ** .97, -cap * np.cos(q)) for q in np.linspace(.03, np.pi / 2, 40)] + [(k(t) - .030 * bump(t - end + hem, .0030), t) for t in np.r_[np.linspace(0, end - hem - .008, 22)[1:], np.linspace(end - hem - .007, end - hem + .007, 9), np.linspace(end - hem + .009, end - .008, 4)]]
    pr += [(k(end) - .075 * (1 - np.cos(q)) * .5, end - .006 + .006 * np.sin(q)) for q in np.linspace(0, np.pi, 9)] + [(k(end) - .078, end - .03), (.80, end - .05)]
    x, y, z = frame(ax); m = lathe(pr, tp, ax, ka, kb, nu=168)

    def folds(v):
        t, a = sleeve_ways(v); return .0042 * sm(t / .05) * np.sin(4 * a + .8) * np.sin(26 * t + a)
    return slope(ruffle(m, folds), e, ax, L * .75)
