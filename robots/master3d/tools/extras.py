"""The wardrobe's accessories: see wardrobe.py"""
import numpy as np
from geo import P, A, nrm, smin, smax, lathe, fillet, dens, frame, slope, closed_strip, vnormals, grad, ell, tube, rcone, leg_f, hand_f
from wardrobe import *
from wardrobe import T, H, sm, bump


# ---------- 21. the round glasses ----------
def specs(r=.158, wire=.0125, z=1.484, x=.243, off=.036):
    """Two round rims before the eyes, the bridge and the arms to the ears. Returns (metal mesh, lenses mesh)"""
    d = H.dir_at(A(x), A(z)); c = H.surf(d, A(off))[0]; n = nrm(H.surf(d, A(off + .01))[0] - c); n = nrm(n + A(0, -.55, 0)); tx = nrm(np.cross(A(0, 0, 1), n)); tz = np.cross(n, tx); tx = -tx if tx[0] < 0 else tx
    t = np.linspace(0, 2 * np.pi, 97)[:-1]; q = c + r * (np.cos(t)[:, None] * tx + np.sin(t)[:, None] * tz)
    # (on the visor's curve, not nearer to it than `off` less a little)
    dd = nrm(q - A(0, 0, P['helmet_z'])); s = H.surf(dd, np.full(len(q), off * .80)); g = ((q - s) * nrm(H.surf(dd, np.full(len(q), off)) - s)).sum(-1); q = q + n * np.maximum(-g, 0)[:, None]
    metal = [along(q, n, wire, wire, 18, closed=True)]
    i0 = np.argmin(q[:, 0] - .25 * q[:, 2]); a = q[i0]      # the bridge, from the inner side of the rim, up over the middle
    br = np.stack([a, A(a[0] * .45, a[1] - .012, a[2] + .022), A(0, a[1] - .016, a[2] + .028)]); br = curve(np.vstack([br, br[1::-1] * A(-1, 1, 1)]), 12); bridge = along(br, A(0, -1, .2), wire * .85, wire * .85, 14)
    i1 = np.argmax(q[:, 0] + .35 * q[:, 2]); a = q[i1]       # the arm, over the helmet's side to the ear
    dirs = nrm(np.stack([A(0, 0, P['helmet_z']) * 0 + nrm(a - A(0, 0, P['helmet_z'])) * (1 - k) + nrm(A(.62, -.10, .06)) * k for k in np.linspace(0, 1, 40)]))
    h_ = np.linspace(0, 1, 40); arm = H.surf(dirs, .020 + .010 * bump(h_ - .08, .10)); arm = np.vstack([a[None], arm[3:]]); nn = nrm(arm - A(0, 0, P['helmet_z']))
    metal.append(along(spread(arm, .012), nrm(spread(arm, .012) - A(0, 0, P['helmet_z'])), wire * .95, wire * .75, 14))
    # the lens: a thin round glass, a little domed
    rows = [c * 0 + (q * k + q.mean(0) * (1 - k)) + n * .010 * (1 - k * k) for k in (.02, .3, .6, .85, .97)]; S = np.stack(rows, 1)
    lens = closed_strip(np.concatenate([S, (S - n * .004)[:, ::-1]], 1), S[:, 0].mean(0), S[:, 0].mean(0) - n * .004)
    mir = lambda m: dict(v=m['v'] * A(-1, 1, 1), n=m['n'] * A(-1, 1, 1), f=m['f'][:, ::-1])
    M = join(metal); return join([M, mir(M), bridge]), join([lens, mir(lens)])


def glasses():
    m, l = specs(); return {'Rims': (m, None, 'metal', 0), 'Lenses': (l, None, 'glass', 0)}


# ---------- 22. the sunglasses ----------
def sunglasses():
    """thin metal rims in the form of a drop, a second bar over the bridge, dark lenses the eyes shine through"""
    z, x, off = 1.482, .246, .034; d = H.dir_at(A(x), A(z)); c = H.surf(d, A(off))[0]; n = nrm(H.surf(d, A(off + .01))[0] - c); n = nrm(n + A(0, -.55, 0)); tx = nrm(np.cross(A(0, 0, 1), n)); tz = np.cross(n, tx); tx = -tx if tx[0] < 0 else tx
    t = np.linspace(0, 2 * np.pi, 97)[:-1]; co, s = np.cos(t), np.sin(t); e = 2.5; r = (np.abs(co) ** e + np.abs(s) ** e) ** (-1 / e); px, pz = .178 * r * co, .150 * r * s
    px = px * (1 - .20 * sm(-pz / .150)) + .016 * sm(-pz / .15); pz = np.where(pz > 0, pz * .80, pz * 1.02) - .10 * (px - .0) * (pz > 0) * .35
    q = c + px[:, None] * tx + pz[:, None] * tz; dd = nrm(q - A(0, 0, P['helmet_z'])); s_ = H.surf(dd, np.full(len(q), off * .80)); g = ((q - s_) * nrm(H.surf(dd, np.full(len(q), off)) - s_)).sum(-1); q = q + n * np.maximum(-g, 0)[:, None]
    metal = [along(q, n, .0140, .0130, 18, closed=True)]; bars = []
    for k, dz in ((.30, .016), (.78, .004)):      # two bars from rim to rim
        i = np.argmin(np.abs(pz - .150 * k) + 9 * (px > 0)); a = q[i]; br = np.stack([a, A(a[0] * .5, a[1] - .010, a[2] + dz), A(0, a[1] - .014, a[2] + dz * 1.3)]); br = curve(np.vstack([br, br[1::-1] * A(-1, 1, 1)]), 12); bars.append(along(br, A(0, -1, .2), .0115, .0110, 14))
    a = q[np.argmax(q[:, 0] + .35 * q[:, 2])]; k = np.linspace(0, 1, 40); dirs = nrm(nrm(a - A(0, 0, P['helmet_z']))[None] * (1 - k)[:, None] + nrm(A(.62, -.10, .06))[None] * k[:, None]); arm = H.surf(dirs, .020 + .010 * bump(k - .08, .10)); arm = spread(np.vstack([a[None], arm[3:]]), .012); metal.append(along(arm, nrm(arm - A(0, 0, P['helmet_z'])), .0110, .0085, 14))
    S = np.stack([q * j + q.mean(0) * (1 - j) + n * .012 * (1 - j * j) for j in (.02, .3, .6, .85, .97)], 1); lens = closed_strip(np.concatenate([S, (S - n * .004)[:, ::-1]], 1), S[:, 0].mean(0), S[:, 0].mean(0) - n * .004)
    M = join(metal); return {'Rims': (join([M, mirror(M), *bars]), None, 'metal', 0), 'Lenses': (join([lens, mirror(lens)]), None, 'shade', 0)}


# ---------- 23. the rucksack ----------
def lay(pts, off, step=.012, f=T.f):
    """a line through points, laid on the body `off` from it; and its normals"""
    p, n = lie(f, spread(curve(pts, 14), step), off); return p, n


def box(p, c, half, r):
    q = np.abs(p - A(*c)) - A(*half) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def backpack():
    o = {}; y0 = .465

    def pack(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; w = 1 + .10 * sm((.86 - z) / .3); q = np.stack([x / w, y + .10 * np.maximum(z - .80, 0), z], -1); d = box(q, (0, y0, .770), (.262, .125, .262), .092)
        seam = .0050 * bump(np.abs(y - y0 - .030) , .0045); return np.maximum(d + seam, -(T.f(p) - .034))
    o['Pack'] = (mesh(pack, (-.34, .24, .47), (.34, .64, 1.07), .0044), None, 'twill', 0)

    def pocket(p):
        d = box(p, (0, y0 + .118, .655), (.195, .066, .118), .048); return np.maximum(d, .002 - pack(p))
    m = mesh(pocket, (-.24, .47, .50), (.24, .69, .80), .0038); o['Pocket'] = (dye(m, .72, .010 * np.ones(3)), None, 'twill', 0)

    def zips(p):      # over the pocket, and round the top
        f = pack(p); x, y, z = p[..., 0], p[..., 1], p[..., 2]; g = np.maximum(np.abs(z - .832) - .0080, np.abs(x) - .185); return np.maximum(smax(f - .0060, g, .003), np.maximum(-f - .004, .50 - y))
    o['Zip'] = (mesh(zips, (-.21, .48, .81), (.21, .64, .86), .0028), None, 'black', 0); p, n = lie(pack, [(.150, .63, .832)], .010); d = A(0, 0, -1)
    o['Pull'] = (along(np.linspace(p[0], p[0] + d * .045 + n[0] * .004, 8), n[0], .0085, .0045, 12, m=3.), None, 'steel', 0)
    g = plan('PA', .074); lb = lambda p: np.maximum(smax(pocket(p) - .0055, np.maximum(np.abs(p[..., 0]) - .074, np.abs(p[..., 2] - .660) - .055), .004), np.maximum(-pocket(p) - .004, .52 - p[..., 1])); m = mesh(lb, (-.09, .54, .59), (.09, .69, .74), .0024, relax=4); ink = sm(.5 - g(-m['v'][:, 0], m['v'][:, 2] - .660) / .0024)[:, None]; o['Label'] = (dye(m, 0., dec((240, 240, 243)) * (1 - ink) + dec((34, 36, 58)) * ink), None, 'cotton', 0)
    o['Handle'] = (along(curve([(-.060, .42, 1.000), (-.055, .42, 1.062), (0, .42, 1.080), (.055, .42, 1.062), (.060, .42, 1.000)], 10), A(0, 1, 0), .0110, .0170, 14, m=3.), None, 'twill', 0)
    st, bk = [], []
    for q in (1, -1):
        p, n = lay([(.120 * q, .37, .90), (.150 * q, .33, .965), (.205 * q, .16, 1.075), (.215 * q, -.06, 1.095), (.205 * q, -.26, 1.030), (.215 * q, -.36, .92), (.255 * q, -.35, .80), (.330 * q, -.24, .69), (.385 * q, -.03, .625), (.350 * q, .18, .600), (.24 * q, .31, .590), (.13 * q, .36, .580)], .046); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))] / 1.; w = .0460 - .0220 * sm((s - s[-1] * .52) / .06); st.append(along(p, n, w, .0130 - .006 * sm((s - s[-1] * .52) / .06), 20, m=3.4))
        i = np.argmin(np.abs(s - s[-1] * .55)); t = nrm(p[i + 1] - p[i - 1]); u = np.cross(n[i], t); bk.append(along(np.linspace(p[i] - u * .030 + n[i] * .006, p[i] + u * .030 + n[i] * .006, 8), n[i], .0120, .0100, 12, m=3.))
    o['Straps'] = (join(st), None, 'twill', 0); o['Buckles'] = (join(bk), None, 'black', 0)
    return o


# ---------- 24. the bag over the shoulder ----------
def bag():
    o = {}; c = (.205, .580); k = .10      # its middle on the front of the hip, a little turned

    def uv(p): x, z = p[..., 0] - c[0], p[..., 2] - c[1]; return x * np.cos(k) + z * np.sin(k), -x * np.sin(k) + z * np.cos(k)

    def body(p, g=0., top=9.):
        u, v = uv(p); h_ = T.f(p) - .096; q = np.stack([np.abs(u) - .160, np.abs(v) - .108, np.abs(h_) - .046], -1) + .030 - g; d = np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - .030; return np.maximum(d, p[..., 1])
    o['Bag'] = (mesh(body, (.0, -.64, .42), (.42, -.10, .74), .0038), None, 'leather', 0)

    def flap(p):
        u, v = uv(p); d = body(p, .0085); cut = np.maximum(-.022 + .16 * np.abs(u) ** 1.0 - v, .045 - T.f(p)); return np.maximum(smax(d + .0035 * bump(cut + .012, .0028), cut, .008), -d - .017)
    o['Flap'] = (mesh(flap, (.0, -.64, .48), (.42, -.10, .75), .0036), None, 'leather', 0)
    p, n = lie(lambda p: flap(p), [(c[0] + .002, -.60, c[1] - .010)], .004); x, y, _ = frame(n[0]); t = np.linspace(0, 2 * np.pi, 41)[:-1]; e = 4.; g = (np.abs(np.cos(t)) ** e + np.abs(np.sin(t)) ** e) ** (-1 / e); w = [along(p[0] + .0215 * (g * np.cos(t))[:, None] * x + .0255 * (g * np.sin(t))[:, None] * y, n[0], .0050, .0050, 10, closed=True), along(np.linspace(p[0] - y * .024, p[0] + y * .012, 6), n[0], .0040, .0040, 8)]
    P0, P1 = A(c[0] + .140, -.36, c[1] + .092), A(c[0] - .128, -.42, c[1] + .118)
    q, m = lay([P1, (-.02, -.41, .800), (-.115, -.37, .915), (-.190, -.25, 1.025), (-.222, -.06, 1.090), (-.200, .12, 1.070), (-.10, .27, .975), (.05, .33, .860), (.20, .30, .755), (.325, .16, .680), (.385, -.03, .645), (.360, -.20, .645), P0], .048); o['Strap'] = (along(q, m, .0200, .0065, 18, m=3.6), None, 'leather', 0)
    for a, b in ((q[0], m[0]), (q[-1], m[-1])): x, y, _ = frame(b); w.append(along(a + .0240 * (np.cos(t)[:, None] * x + np.sin(t)[:, None] * y), b, .0050, .0050, 10, closed=True))
    o['Rings'] = (join(w), None, 'brass', 0); u = np.linspace(-.142, .142, 28); rows = [stitch(lambda p: flap(p), [(c[0] + a * np.cos(k), -.60 + .4 * max(a, 0), c[1] - .022 + .16 * abs(a) + .015 + a * np.sin(k)) for a in u], .0010, .0030, .012, .008)]; o['Thread'] = (join(rows), None, 'cream', 0)
    return o


# ---------- 25. the scarf ----------
def scarf():
    o = {}; a = np.linspace(0, 2 * np.pi, 73)[:-1]; c, s = np.cos(a), np.sin(a); fr = sm((c + .2) / 1.2)

    def ring(r, z, dz): q = np.stack([s * r * (1 - .06 * fr), np.where(c > 0, -(r + .020) * c, -(r - .025) * c), z - dz * fr], -1); return np.vstack([q, q[:1]])
    R1, R2 = ring(.300, 1.088, .050), ring(.318, 1.040, .062); rr1, rr2 = np.full(74, .053), np.full(74, .056)

    def wrap(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; b = np.arctan2(x, -y); d = np.minimum(tube(p, R1, rr1), tube(p, R2, rr2)); fold = .0050 * np.sin(b * 3 + z * 52) + .0024 * np.cos(z * 330 + b * 2); return np.maximum(smax(d - fold, z - 1.142, .02), -(T.f(p) + .006))
    m = mesh(wrap, (-.42, -.44, .90), (.42, .40, 1.17), .0040, relax=4); o['Wrap'] = (m, None, 'knit', 0); Z = {}

    def tail(x0, x1, low, up, side):      # an end hanging in front, a little turned
        mid = lambda z: x0 + (x1 - x0) * sm((1.0 - z) / .35)
        def f(p):
            x, z = p[..., 0] - mid(p[..., 2]), p[..., 2]; g = T.f(p); w = .060 + .012 * sm((.95 - z) / .2); fold = .0060 * np.cos(x / w * 2.2 + side) + .0022 * np.cos(x * 330)
            return np.maximum(smax(np.abs(g - up - fold) - .0145, np.maximum(np.abs(x) - w, np.maximum(low - z, z - 1.02)), .012), p[..., 1] + .05)
        def fr_(p0=low):
            o_ = []
            for i in range(9): x = mid(low) + (i - 4) * .0158; q, n = lie(T.f, [(x, -.44, low + .010), (x + .002 * (i % 3 - 1), -.44, low - .020), (x + .005 * (i % 3 - 1), -.44, low - .048)], up); o_.append(along(curve(q, 5), n[0], .0066, .0066, 8))
            return o_
        return f, fr_
    f1, g1 = tail(.060, .115, .640, .050, 0.); f2, g2 = tail(.035, -.030, .705, .077, 1.)
    for n_, f, low in (('End', f1, .640), ('Over', f2, .705)):
        m = mesh(f, (-.14, -.56, low - .02), (.24, -.20, 1.04), .0036, relax=4); z = m['v'][:, 2]; q = np.maximum(sm((.014 - np.abs(z - low - .050)) / .003), sm((.014 - np.abs(z - low - .098)) / .003)); o[n_] = (dye(m, 1 - .55 * q, .050 * q[:, None] * np.ones(3)), None, 'knit', 0)
    o['Fringe'] = (join(g1() + g2()), None, 'knit', 0)
    knot = lambda p: ell(p, (.045, -.372, .985), (.072, .062, .062)) + .0050 * np.sin(p[..., 0] * 90 + p[..., 2] * 40); o['Knot'] = (mesh(knot, (-.05, -.46, .90), (.14, -.28, 1.07), .0036, relax=4), None, 'knit', 0)
    return o


# ---------- 26. the tie ----------
def tie():
    o = {}; off = .050; W = lambda z: np.interp(z, [.560, .640, .800, .960], [.0, .0780, .0560, .0330])
    lean = lambda x, z: (dye_k := sm((.5 - np.abs(((x * .72 + z * .70) / .074) % 1 - .5) - .30) / .03))

    def blade(p):
        x, z = p[..., 0], p[..., 2]; d = np.maximum((np.abs(x) - W(np.maximum(z, .640))) * .98, (np.abs(x) - (z - .565) * 1.05) * .70); g = T.f(p) - off + .010 * sm((.95 - z) / .3) * 0; return np.maximum(smax(np.abs(g - .0045 * (1 - (x / .078) ** 2)) - .0090, np.maximum(d, z - .985), .006), p[..., 1])
    m = mesh(blade, (-.095, -.50, .54), (.095, -.28, 1.0), .0030); v = m['v']; k = lean(v[:, 0], v[:, 2]); o['Blade'] = (dye(m, 1 - .45 * k, .050 * k[:, None] * np.ones(3)), None, 'silk', 0)

    def knot(p):
        x, z = np.abs(p[..., 0]), p[..., 2] - .990; w = .0480 + .32 * z; g = T.f(p) - off - .004; return smax(smax(x - w, np.abs(z) - .040, .012), np.abs(g) - .0230 * (1 - .4 * (x / .05) ** 2), .012) if False else np.maximum(smax(smax(x - w, np.abs(z) - .040, .012), np.abs(g) - .0215, .014), p[..., 1])
    m = mesh(knot, (-.09, -.50, .93), (.09, -.22, 1.05), .0028); v = m['v']; k = lean(-v[:, 0] + .02, v[:, 2]); o['Knot'] = (dye(m, 1 - .45 * k, .050 * k[:, None] * np.ones(3)), None, 'silk', 0)
    a = np.linspace(0, 2 * np.pi, 121)[:-1]; c, s = np.cos(a), np.sin(a); f = sm((c + .2) / 1.2); q = np.stack([.222 * s, np.where(c > 0, -.27, .20) * np.abs(c), 1.080 - .075 * f], -1); q, n = lie(T.f, q, .012); o['Band'] = (along(q, n, .0150, .0060, 14, closed=True, m=3.4), None, 'silk', 0)
    return o


# ---------- the hands ----------
def wrist():
    """the hand's own form, the way down it (0 at the elbow's ring), and the frame there"""
    w, fi, tip, palm = hand_f(); e, tp, ax, L = arm_axis(); x, y, _ = frame(ax); s = np.tan(np.radians(P['ring']['back'])); return (w, fi, tip), (lambda p: (p - e) @ ax - s * ((p - e) @ y)), e, ax, x, y


LOH, HIH = (.40, -.32, .24), (.82, .18, .74)


# ---------- 27. the watch ----------
def watch():
    (w, _, _), down, e, ax, x, y = wrist(); o = {}; D0 = .083
    band = lambda p: np.maximum(smax(w(p) - .0125, np.abs(down(p) - D0) - .0290, .006), -w(p) - .008)
    o['Band'] = (mesh(band, LOH, HIH, .0034), 'Forearm', 'leather', 3)
    d = A(.42, -.90, .05); d = nrm(d - ax * (d @ ax)); c = e + ax * D0; lo, hi = .06, .30      # out of the hand, a little to the front
    for _ in range(40): m = (lo + hi) / 2; lo, hi = (m, hi) if w((c + d * m)[None])[0] < 0 else (lo, m)
    c = c + d * lo; n = nrm(grad(w, c[None]))[0]; u = nrm(ax - n * (ax @ n)); v = np.cross(n, u); q = lambda p: np.stack([(p - c) @ v, (p - c) @ u, (p - c) @ n], -1)

    def slab_(a, b, h0, h1, r, k=.012):
        def f(p): t = q(p); g = np.abs(t[..., :2]) - A(a, b) + r; o_ = np.linalg.norm(np.maximum(g, 0), axis=-1) + np.minimum(g.max(-1), 0) - r; return smax(o_, np.abs(t[..., 2] - (h0 + h1) / 2) - (h1 - h0) / 2, k)
        return f
    lo, hi = c - .125, c + .125; o['Case'] = (mesh(slab_(.070, .078, -.014, .036, .028, .014), lo, hi, .0030), 'Forearm', 'metal', 3); o['Glass'] = (mesh(slab_(.060, .068, .024, .0390, .021, .005), lo, hi, .0026), 'Forearm', 'screen', 3)
    g = plan('10:10', .036, wide=.92); lit = lambda p: smax(np.minimum(g(q(p)[..., 0], q(p)[..., 1] * -1 - .014), np.maximum(np.abs(np.hypot(q(p)[..., 0], q(p)[..., 1] - .030) - .0170) - .0042, -9)), np.abs(q(p)[..., 2] - .0390) - .0022, .001); o['Face'] = (mesh(lit, lo, hi, .0020, relax=2), 'Forearm', 'face', 3)
    o['Crown'] = (lathe(fillet([(.001, 0), (.0115, 0), (.0115, .014), (.001, .014)], [0, .001, .003, 0], 5), c + v * .069 + n * .012, v, nu=24), 'Forearm', 'steel', 3)
    return o


# ---------- 29. the gloves ----------
def gloves():
    (w, fi, tip), down, e, ax, x, y = wrist(); hand = lambda p: smin(smin(w(p), fi(p), .014), tip(p), .012)

    def glove(p):
        d = down(p); return np.maximum(smax(hand(p) - .0125, .052 - d, .008), -hand(p) - .008)
    m = mesh(glove, LOH, HIH, .0036)

    def cuff(p):
        d = down(p); a = np.arctan2((p - e) @ y, (p - e) @ x); return np.maximum(smax(w(p) - .0220 - .0026 * np.cos(34 * a) - .006 * bump(d - .066, .014), np.abs(d - .064) - .0230, .010), -w(p) - .006)

    def lines(p):      # three seams on the back of the hand
        q = p - A(.623, -.056, .535); g = np.min([np.abs(q[..., 1] - .012 - y0 * (1 + .9 * (p[..., 2] - .5))) for y0 in (-.052, .0, .052)], 0); return np.maximum(smax(hand(p) - .0165, np.maximum(g - .0050, np.maximum(p[..., 2] - .585, .455 - p[..., 2])), .004), np.maximum(-hand(p), .66 - p[..., 0]))
    return {'Glove': (m, 'Forearm', 'leather', 1), 'Cuff': (mesh(cuff, LOH, HIH, .0034), 'Forearm', 'rib', 1), 'Seams': (mesh(lines, (.64, -.20, .43), (.80, .10, .61), .0030, relax=4), 'Forearm', 'leather', 1)}


# ---------- 30. the wings ----------
def wings():
    """feathers in three rows on an arm that goes up from the back and out"""
    arm = curve([(.055, .375, .800), (.150, .425, .960), (.300, .470, 1.090), (.470, .505, 1.170), (.640, .520, 1.200)], 16); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(arm, axis=0), axis=1))]; at = lambda k: np.array([np.interp(k * s[-1], s, arm[:, j]) for j in range(3)]); out = []

    def feather(a, d, L, w, bow, lift):
        d = nrm(d); t = np.linspace(0, 1, 26); side = nrm(np.cross(d, A(0, 1, 0))); p = a + d * (t * L)[:, None] + side * (bow * L * t ** 2)[:, None] + A(0, 1, 0) * (lift + .030 * np.sin(np.pi * t) * L)[:, None] if np.ndim(lift) else a + d * (t * L)[:, None] + side * (bow * L * t ** 2)[:, None] + A(0, 1, 0) * (lift + .06 * L * np.sin(np.pi * t))[:, None]
        ra = w * np.interp(t, [0, .12, .45, .80, .94, 1], [.35, .70, 1., .92, .55, .10]); m = along(p, A(0, 1, 0), ra, .0105, 18, m=2.2); out.append(m); q = along(p[1:-2] + A(0, .0085, 0), A(0, 1, 0), .0042, .0052, 8); out.append(q)
    N = 12
    for i in range(N): k = i / (N - 1); g = np.radians(np.interp(k, [0, .5, 1], [-100, -68, 4])); feather(at(.10 + .90 * k), A(np.cos(g), .05, np.sin(g)), np.interp(k, [0, .35, .8, 1], [.24, .40, .42, .32]), .046, -.10 * (1 - k), .0)
    N = 11
    for i in range(N): k = i / (N - 1); g = np.radians(np.interp(k, [0, .5, 1], [-104, -74, -6])); feather(at(.08 + .88 * k), A(np.cos(g), .05, np.sin(g)), np.interp(k, [0, .4, 1], [.16, .25, .22]), .043, -.08, .024)
    N = 10
    for i in range(N): k = i / (N - 1); g = np.radians(np.interp(k, [0, .5, 1], [-108, -80, -14])); feather(at(.06 + .86 * k), A(np.cos(g), .05, np.sin(g)), np.interp(k, [0, .4, 1], [.10, .145, .13]), .040, -.05, .044)
    out.append(along(arm + A(0, .030, 0), A(0, 1, 0), np.interp(np.linspace(0, 1, len(arm)), [0, .5, 1], [.034, .036, .022]), .030, 18)); W = join(out)
    return {'Wings': (join([W, mirror(W)]), None, 'feather', 0)}
