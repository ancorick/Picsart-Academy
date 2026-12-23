"""Geometry of the things the robot wears, numpy only, made on the forms of geo.py (h, face to -Y, +X the robot's own left).
Each thing is a function named by its id in the list (frontend/src/config/wear.ts): it returns {part: (mesh, on, material, side)},
on: the robot's part it is fixed to and moves with, None: the place the list names; side 0: as it is, 1: a mirrored copy
on the other arm too, 2: a mirrored copy in the same object. Run: python wear.py [id ...] -> data/wear_<id>.npz"""
import os, sys, re, json, numpy as np
import geo
from geo import P, A, nrm, smin, smax, mesh, lathe, fillet, dens, frame, slope, closed_strip, Polar
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(os.path.dirname(HERE), 'data')
LIST = os.environ.get('WEAR_LIST') or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(HERE))), 'frontend', 'src', 'config', 'wear.ts')
LONG = (.062, .130)      # long trousers' hem: walk.py's tuck
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))


def things():
    """The list of the site (wear.ts): one thing a line, in the order they lie over each other"""
    s = open(LIST, encoding='utf8').read(); o = []
    for m in re.finditer(r'^\s*\{ id: "([\w-]+)", name: "([^"]+)", on: "(\w+)", over: (\d+)', s, re.M):
        o.append(dict(id=m[1], name=m[2], on=m[3], over=int(m[4])))
    return sorted(o, key=lambda t: t['over'])


T = Polar(P['torso_front'], P['torso_side'], P['torso_z'], P['torso_y'], P['torso_n'])
H = Polar(P['helmet_front'], P['helmet_side'], P['helmet_z'], 0, P['helmet_n'], P['helmet_shear'])


from wardrobe import mesh      # noqa: E402 (the quicker one)


def poly(x, z, v):
    """distance to a polygon in the plane, below 0 inside"""
    v = np.array(v, float); d = np.full(x.shape, 9.); s = np.ones(x.shape)
    for a, b in zip(v, np.roll(v, -1, 0)):
        e = b - a; wx, wz = x - a[0], z - a[1]; t = np.clip((wx * e[0] + wz * e[1]) / (e @ e), 0, 1)
        d = np.minimum(d, np.hypot(wx - e[0] * t, wz - e[1] * t))
        c1, c2 = z >= a[1], z < b[1]; c3 = e[0] * wz > e[1] * wx
        s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * d


# ---------- the tuxedo ----------
EDGE = [(.46, .235), (.50, .192), (.55, .160), (.62, .140), (.70, .128), (.80, .122), (.90, .118), (1.0, .112), (1.10, .104)]
edge = lambda z: np.interp(z, *zip(*EDGE))
coat = lambda z: .021 + .016 * sm((.64 - z) / .15)       # how far off the body the jacket's outside is


def tuxedo():
    o = {}; R = dict(lo=(-.45, -.45, .36), hi=(.45, .38, 1.14)); h = .0042

    def jacket(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; f = T.f(p)
        # behind: the seam down the middle, the slit it opens into with one side lying over the other, two curved side seams
        X = p[..., 0]; back = (y > 0) * sm((.985 - z) / .02); up = z - .672; slit = sm(-up / .006) * back; w = .0055 + .030 * np.clip(-up / .18, 0, 1)
        seam = .0085 * np.exp(-(X / .0052) ** 2) * back * (1 - slit) + .026 * slit * sm((w - np.abs(X - .004)) / .004) - .0065 * slit * sm((.036 - np.abs(X + .012)) / .012)
        side = .190 + .055 * sm((z - .60) / .3) - .030 * np.exp(-((z - .66) / .10) ** 2)
        seam = seam + .0060 * np.exp(-((x - side) / .0050) ** 2) * back * sm((.90 - z) / .05)
        cut = smax(np.where(y < .02, edge(z) - x, -.3), .497 - z, .07)
        cut = np.maximum(cut, np.where(z > .9, .214 - np.hypot(x, y), -.3))
        return np.maximum(smax(f - coat(z) + seam, cut, .012), -f - .02)
    o['Jacket'] = (mesh(jacket, R['lo'], R['hi'], h), None, 'cloth', 0)
    LAP = [(.100, 1.085), (.108, 1.0), (.113, .9), (.118, .80), (.126, .690), (.137, .690), (.205, .790), (.250, .865), (.281, .945), (.228, .925), (.243, .965), (.262, 1.01), (.262, 1.085)]

    def lapel(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; f = T.f(p); r = np.hypot(x, y)
        a = np.maximum(poly(x, z, LAP), y - .03); b = np.maximum(.208 - r, np.maximum(-.05 - y, np.maximum(.962 + .030 * sm(x / .16) - .02 * sm((.05 - y) / .1) - z, r - .40)))      # the collar behind, turned down
        t = coat(z) + .004 + .009 * sm((z - .685) / .09) + .011 * sm((y + .05) / .1) * (1 - .35 * sm((r - .24) / .08))
        return np.maximum(smax(f - t, smin(a, b, .02), .010), coat(z) - .012 - f)
    o['Lapels'] = (mesh(lapel, (-.40, -.42, .66), (.40, .36, 1.14), .0038), None, 'satin', 0)

    def pocket(p):
        x, z = p[..., 0], p[..., 2]; f = T.f(p); zc = .622 - .10 * (x - .24)
        d = np.maximum(np.abs(x - .262) - .043, np.abs(z - zc) - .0165)
        return np.maximum(smax(f - coat(z) - .0065, d, .007), coat(z) - .01 - f)
    o['Pockets'] = (mesh(pocket, (.20, -.42, .575), (.325, -.05, .665), .0030), None, 'cloth', 2)

    def button(p):
        f = T.f(p); return np.sqrt((np.hypot(p[..., 0] - .172, p[..., 2] - .628) / 1.) ** 2 + ((f - coat(p[..., 2])) / .5) ** 2) - .0185
    o['Button'] = (mesh(button, (.14, -.44, .60), (.205, -.28, .66), .0022), None, 'satin', 0)

    def shirt(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; f = T.f(p)
        t = .0085 + .0032 * sm((.029 - x) / .009)
        d = np.maximum(np.maximum(x - .25, y), .512 - z); return np.maximum(smax(f - t, d, .006), -f - .015)
    o['Shirt'] = (mesh(shirt, (-.28, -.44, .46), (.28, .02, 1.13), .0042), None, 'linen', 0)

    def collar(p):
        x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; r = np.hypot(x, y)
        d = np.abs(r - .2065 - .10 * np.maximum(1.08 - z, 0)) - .0075; gap = np.where(y < 0, .010 + .38 * (z - 1.05) - x, -.3)
        return smax(d, np.maximum(np.maximum(1.03 - z, z - 1.121), gap), .007)
    o['Collar'] = (mesh(collar, (-.24, -.24, 1.02), (.24, .24, 1.13), .0036), None, 'linen', 0)

    def bow(p):
        x, z = np.abs(p[..., 0]), p[..., 2] - .992; f = T.f(p) - .047
        hh = .024 + .037 * sm(x / .105); fold = .0035 * np.cos(z / .0105) * sm((.075 - x) / .05) * sm((x - .02) / .015)
        ends = smax(np.abs(z) - hh, x - .138 - .010 * np.cos(z / .02), .016)
        w = smax(np.abs(f) - .0165 * sm(-ends / .034) ** .5 - fold - .001, ends, .006)
        k = smax(smax(x - .026, np.abs(z) - .031, .014), np.abs(f - .006) - .021, .014)
        return smin(w, k, .004)
    o['Bow'] = (mesh(bow, (-.17, -.46, .90), (.17, -.18, 1.08), .0027), None, 'satin', 0)

    from bottoms import dress_trousers
    o.update(dress_trousers('cloth', band='satin')); o['_tuck'] = LONG
    # the sleeve: the arm's own form a little bigger, down to the elbow's ring and leaning with it; the shoulder's joint too
    U = P['arm']; e, tp = A(*U['elb']), A(*U['top']); ax = nrm(e - tp); L = np.linalg.norm(e - tp); rh = P['ring']['h']; g = .015
    cap, end = U['cap'] + g, L - rh / 2 + .016; ka, kb = U['a'] * 1.055 + g, U['b'] * 1.055 + g
    pr = [(np.sin(k) ** .97, -cap * np.cos(k)) for k in np.linspace(.03, np.pi / 2, 36)]
    cuff = end - .046
    pr += [(1., t) for t in np.linspace(0, cuff - .008, 14)[1:]] + [(1 - .035 * np.exp(-(t / .0028) ** 2) + .012 * sm(t / .004), cuff + t) for t in np.linspace(-.007, .009, 17)]
    pr += [(1.012, t) for t in np.linspace(cuff + .012, end - .011, 5)] + [(1.012 - .010 / .13 * (1 - np.cos(k)), end - .010 + .010 * np.sin(k)) for k in np.linspace(0, np.pi / 2, 8)] + [(.90, end), (.88, end - .012)]
    S = lathe(pr, tp, ax, ka, kb, nu=144); o['Sleeve'] = (slope(S, e, ax, L * .75), 'UpperArm', 'cloth', 1)
    q = P['shoulder']; r = q['r'] + .013
    o['Armhole'] = (lathe(dens(fillet([(.01, q['t0']), (r, q['t0']), (r, q['t1'] + .006), (.01, q['t1'] + .006)], [0, .02, .07, 0], 9), .012), q['c'], q['n'], nu=144), 'UpperArm', 'cloth', 1)
    return o


# ---------- the headphones ----------
def headphones():
    o = {}; E = P['ear']; t6 = np.radians(E['tilt']); ax = A(np.cos(t6), np.sin(t6), 0); c = A(E['x0'], E['c'][1], E['c'][2]); q = np.linspace(0, np.pi / 2, 10)
    cush = [(.10, -.13), (.262, -.13)] + [(.262 + .026 * np.sin(k), .018 - .040 * np.cos(k)) for k in q] + [(.262 + .026 * np.cos(k), .018 + .045 * np.sin(k)) for k in q[1:]] + [(.10, .064)]
    o['Cushion'] = (lathe(dens(np.array(cush), .012), c, ax, nu=160), None, 'pad', 2)
    body = fillet([(.05, .052), (.268, .052), (.268, .082), (.236, .146), (.207, .150), (.2045, .141), (.199, .141), (.196, .1505), (.02, .157)], [0, .010, .022, .012, .003, .001, .001, .006, 0], 8)
    o['Cup'] = (lathe(dens(body, .012), c, ax, nu=160), None, 'shell', 2)
    o['Plate'] = (lathe(dens(fillet([(.02, .15), (.190, .15), (.190, .1555), (.150, .1600), (.02, .1615)], [0, 0, .004, .02, 0], 6), .012), c, ax, nu=160), None, 'plate', 2)
    # the band: over the crown behind the antenna, off the helmet by a little, further at the cups
    W, TH = .058, .0135; th = np.linspace(-1, 1, 161) * np.radians(70.5); up = 1 - sm((np.abs(th) - .55) / .75)
    d = nrm(np.stack([np.sin(th), .135 + .165 * up, np.cos(th)], -1)); pt = H.surf(d, .026 + .030 * (1 - up))
    tg = nrm(np.gradient(pt, axis=0)); n = nrm(H.surf(d, np.full(len(d), .02)) - H.surf(d, np.zeros(len(d)))); wd = nrm(np.cross(tg, n)); n = np.cross(wd, tg)
    a = np.linspace(0, 2 * np.pi, 48, endpoint=False); m = 5.; k = (np.abs(np.cos(a)) ** m + np.abs(np.sin(a)) ** m) ** (-1 / m)
    S = pt[None] + (W * k * np.cos(a))[:, None, None] * wd[None] + (TH * k * np.sin(a))[:, None, None] * n[None]
    o['Band'] = (closed_strip(S, pt[0], pt[-1]), None, 'rubber', 0)
    # the yoke: from the cup's top to the band's end
    i = 160 - 9; z1 = pt[i]; z0 = c + ax * .062 + A(0, 0, .235); u = nrm(z1 - z0); v = wd[i]; v = nrm(v - u * (v @ u)); w = np.cross(u, v); mid = (z0 + z1) / 2; hl = np.linalg.norm(z1 - z0) / 2 + .016

    def yoke(p):
        r = p - mid; x, y, z = np.abs(r @ v), np.abs(r @ u), np.abs(r @ w); s = (r @ u) / hl
        b = np.stack([x - (.056 + .010 * sm((.2 - s) / .9)), y - hl, z - .031], -1) + .010
        g_ = np.linalg.norm(np.maximum(b, 0), axis=-1) + np.minimum(b.max(-1), 0) - .010
        return g_ + .004 * np.exp(-((r @ u - hl * .45) / .003) ** 2)
    lo, hi = np.minimum(z0, z1) - .09, np.maximum(z0, z1) + .09
    o['Yoke'] = (mesh(yoke, lo, hi, .0030), None, 'metal_grey', 2)
    return o


def job(name):
    """a thing made and kept; what it is made by: a function of its id here or in the modules by category"""
    import wardrobe, tops, bottoms, shoes, extras, hats, jewels
    fn = name.replace('-', '_'); parts = (globals().get(fn) or next(getattr(m, fn) for m in (tops, bottoms, shoes, extras, hats, jewels, wardrobe) if hasattr(m, fn)))()
    D, meta, say = {}, {'_tuck': parts.pop('_tuck', None)}, []
    for k, (m, on, mat, side) in parts.items():
        for q in 'vnf': D[f'{k}.{q}'] = m[q].astype(np.int32 if q == 'f' else np.float32)
        for q in ('k', 'add', 'k2'):      # (its colour at every point: dress.py)
            if q in m: D[f'{k}.{q}'] = m[q].astype(np.float32)
        meta[k] = [on, mat, side]
        say.append(f"{name:11s}{k:9s} v {len(m['v']):6d} min {m['v'].min(0).round(3)} max {m['v'].max(0).round(3)}" + (' NAN' if np.isnan(m['v']).any() else ''))
    np.savez(os.path.join(DATA, f'wear_{name}.npz'), meta=json.dumps(meta), **D); return say


if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    os.makedirs(DATA, exist_ok=True); want = sys.argv[1:] or [t['id'] for t in things()]
    with ProcessPoolExecutor(min(8, len(want))) as ex:
        for say in ex.map(job, want): print(*say, sep='\n')
